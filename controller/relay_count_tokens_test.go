package controller

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/constant"
	"github.com/QuantumNous/new-api/i18n"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/relaykit/types"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestCountClaudeTokensReturnsInputTokensWhenRelayCountingDisabled(t *testing.T) {
	gin.SetMode(gin.TestMode)
	originalCountToken := constant.CountToken
	constant.CountToken = false
	t.Cleanup(func() {
		constant.CountToken = originalCountToken
	})

	recorder := httptest.NewRecorder()
	ctx, _ := gin.CreateTestContext(recorder)
	ctx.Request = httptest.NewRequest(
		http.MethodPost,
		"/v1/messages/count_tokens?beta=true",
		strings.NewReader(`{
			"model":"gemini-3.6-flash",
			"messages":[{"role":"user","content":"count this prompt"}],
			"tools":[{"name":"lookup","description":"Look up a value","input_schema":{"type":"object","properties":{"query":{"type":"string"}}}}]
		}`),
	)
	ctx.Request.Header.Set("Content-Type", "application/json")
	common.SetContextKey(ctx, constant.ContextKeyOriginalModel, "gemini-3.6-flash")

	CountClaudeTokens(ctx)

	require.Equal(t, http.StatusOK, recorder.Code)
	var response struct {
		InputTokens int `json:"input_tokens"`
	}
	require.NoError(t, common.Unmarshal(recorder.Body.Bytes(), &response))
	assert.Positive(t, response.InputTokens)
}

func TestCountClaudeTokensRejectsMissingMessages(t *testing.T) {
	gin.SetMode(gin.TestMode)
	recorder := httptest.NewRecorder()
	ctx, _ := gin.CreateTestContext(recorder)
	ctx.Request = httptest.NewRequest(
		http.MethodPost,
		"/v1/messages/count_tokens",
		strings.NewReader(`{"model":"gemini-3.6-flash"}`),
	)
	ctx.Request.Header.Set("Content-Type", "application/json")

	CountClaudeTokens(ctx)

	require.Equal(t, http.StatusBadRequest, recorder.Code)
	var response struct {
		Type  string `json:"type"`
		Error struct {
			Type    string `json:"type"`
			Message string `json:"message"`
		} `json:"error"`
	}
	require.NoError(t, common.Unmarshal(recorder.Body.Bytes(), &response))
	assert.Equal(t, "error", response.Type)
	assert.Equal(t, "invalid_request_error", response.Error.Type)
	assert.Contains(t, response.Error.Message, "messages")
}

func TestEnsureClaudeCountTokensFunding(t *testing.T) {
	gin.SetMode(gin.TestMode)
	require.NoError(t, i18n.Init())
	db := modelManagementDB(t, "sqlite", "")
	require.NoError(t, db.AutoMigrate(&model.UserSubscription{}))

	previousRedis := common.RedisEnabled
	common.RedisEnabled = false
	t.Cleanup(func() {
		common.RedisEnabled = previousRedis
	})

	now := common.GetTimestamp()
	require.NoError(t, db.Create(&[]model.User{
		{Id: 301, Username: "funded-user", AffCode: "ct-funded", Quota: 500, Status: common.UserStatusEnabled},
		{Id: 302, Username: "zero-user", AffCode: "ct-zero", Quota: 0, Status: common.UserStatusEnabled},
		{Id: 303, Username: "expired-sub-user", AffCode: "ct-expired", Quota: 0, Status: common.UserStatusEnabled},
		{Id: 304, Username: "active-sub-user", AffCode: "ct-active", Quota: 0, Status: common.UserStatusEnabled},
	}).Error)
	require.NoError(t, db.Create(&[]model.UserSubscription{
		{UserId: 303, PlanId: 1, Status: "active", StartTime: now - 7200, EndTime: now - 60},
		{UserId: 304, PlanId: 1, Status: "active", StartTime: now - 60, EndTime: now + 3600},
	}).Error)

	tests := []struct {
		name       string
		userID     int
		wantReject bool
	}{
		{name: "positive wallet balance allowed", userID: 301, wantReject: false},
		{name: "zero balance without subscription rejected", userID: 302, wantReject: true},
		{name: "zero balance with expired subscription rejected", userID: 303, wantReject: true},
		{name: "zero balance with active subscription allowed", userID: 304, wantReject: false},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			recorder := httptest.NewRecorder()
			ctx, _ := gin.CreateTestContext(recorder)
			ctx.Request = httptest.NewRequest(http.MethodPost, "/v1/messages/count_tokens", nil)

			apiErr := ensureClaudeCountTokensFunding(ctx, tc.userID)
			if tc.wantReject {
				require.NotNil(t, apiErr)
				assert.Equal(t, http.StatusForbidden, apiErr.StatusCode)
				assert.Equal(t, types.ErrorCodeInsufficientUserQuota, apiErr.GetErrorCode())
			} else {
				assert.Nil(t, apiErr)
			}
		})
	}
}
