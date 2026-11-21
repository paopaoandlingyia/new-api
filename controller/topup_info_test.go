package controller

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestTopUpInfoUsesConfiguredReferralDescription(t *testing.T) {
	db := setupModelListControllerTestDB(t)
	require.NoError(t, db.AutoMigrate(&model.Option{}))
	originalOptions := common.OptionMap
	common.OptionMap = make(map[string]string)
	t.Cleanup(func() { common.OptionMap = originalOptions })

	router := gin.New()
	router.PUT("/api/option/", UpdateOption)
	router.GET("/api/user/topup/info", GetTopUpInfo)

	readDescription := func() string {
		t.Helper()
		response := httptest.NewRecorder()
		router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/api/user/topup/info", nil))
		require.Equal(t, http.StatusOK, response.Code)
		var body struct {
			Success bool `json:"success"`
			Data    struct {
				Description *string `json:"referral_program_description"`
			} `json:"data"`
		}
		require.NoError(t, common.Unmarshal(response.Body.Bytes(), &body))
		require.True(t, body.Success)
		require.NotNil(t, body.Data.Description)
		return *body.Data.Description
	}

	assert.Empty(t, readDescription())

	invalidPayload, err := common.Marshal(OptionUpdateRequest{
		Key:   model.ReferralProgramDescriptionOptionKey,
		Value: true,
	})
	require.NoError(t, err)
	badResponse := httptest.NewRecorder()
	router.ServeHTTP(badResponse, httptest.NewRequest(http.MethodPut, "/api/option/", bytes.NewReader(invalidPayload)))
	assert.Equal(t, http.StatusBadRequest, badResponse.Code)

	for _, text := range []string{"好友充值享 5% 返佣。\n奖励可转入余额。", ""} {
		payload, err := common.Marshal(OptionUpdateRequest{
			Key:   model.ReferralProgramDescriptionOptionKey,
			Value: text,
		})
		require.NoError(t, err)
		response := httptest.NewRecorder()
		router.ServeHTTP(response, httptest.NewRequest(http.MethodPut, "/api/option/", bytes.NewReader(payload)))
		require.Equal(t, http.StatusOK, response.Code)
		assert.Equal(t, text, readDescription())

		var saved model.Option
		require.NoError(t, db.First(&saved, &model.Option{Key: model.ReferralProgramDescriptionOptionKey}).Error)
		assert.Equal(t, text, saved.Value)
	}
}
