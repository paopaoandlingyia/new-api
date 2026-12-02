package model

import (
	"testing"
	"time"

	"github.com/glebarez/sqlite"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

func TestGroupCacheReadRatesUseMeasuredInputAcrossProtocolsAndExpireOldMinutes(t *testing.T) {
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	require.NoError(t, err)
	require.NoError(t, db.AutoMigrate(&Log{}))
	now := time.Unix(172800, 0)
	start := now.Add(-24 * time.Hour).Unix()
	logs := []Log{
		{Group: "mixed", Type: LogTypeConsume, CreatedAt: start, PromptTokens: 100, Other: `{"cache_tokens":80}`},
		{Group: "mixed", Type: LogTypeConsume, CreatedAt: start + 60, PromptTokens: 5, Other: `{"claude":true,"cache_tokens":10,"cache_creation_tokens":5,"cache_creation_tokens_5m":3,"cache_creation_tokens_1h":2}`},
		{Group: "miss", Type: LogTypeConsume, CreatedAt: start + 60, PromptTokens: 75, Other: `{"cache_tokens":0}`},
		{Group: "normalized", Type: LogTypeConsume, CreatedAt: start + 60, PromptTokens: 2, Other: `{"cache_tokens":70,"input_tokens_total":100}`},
		{Group: "unknown", Type: LogTypeConsume, CreatedAt: start + 60, PromptTokens: 99, Other: `{}`},
		{Group: "estimated", Type: LogTypeConsume, CreatedAt: start + 60, PromptTokens: 99, Other: `{"cache_tokens":0,"admin_info":{"usage_billing_path":"local"}}`},
		{Group: "empty", Type: LogTypeConsume, CreatedAt: start + 60, Other: `{"cache_tokens":0}`},
		{Group: "mixed", Type: LogTypeError, CreatedAt: start + 60, PromptTokens: 100, Other: `{"cache_tokens":0}`},
		{Group: "expired", Type: LogTypeConsume, CreatedAt: start - 1, PromptTokens: 100, Other: `{"cache_tokens":15}`},
		{Group: "mixed", Type: LogTypeConsume, CreatedAt: now.Unix(), PromptTokens: 80, Other: `{"cache_tokens":40}`},
	}
	require.NoError(t, db.Create(&logs).Error)
	var window GroupCacheWindow
	groups := []string{"mixed", "miss", "normalized", "unknown", "estimated", "empty", "expired"}
	rates, err := window.ReadRates(db, now, groups)
	require.NoError(t, err)
	require.Equal(t, map[string]float64{"mixed": 0.75, "miss": 0, "normalized": 0.7}, rates)

	rates, err = window.ReadRates(db, now.Add(time.Minute), groups)
	require.NoError(t, err)
	require.Equal(t, 0.5, rates["mixed"])
}

func TestGroupCacheWindowRebuildsForChangedPublicationAndRetriesAfterReadFailure(t *testing.T) {
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	require.NoError(t, err)
	require.NoError(t, db.AutoMigrate(&Log{}))
	now := time.Unix(172800, 0)
	for _, group := range []string{"previous", "new"} {
		require.NoError(t, db.Create(&Log{Group: group, Type: LogTypeConsume, CreatedAt: now.Add(-6 * time.Hour).Unix(), PromptTokens: 100, Other: `{"cache_tokens":25}`}).Error)
	}
	var window GroupCacheWindow
	rates, err := window.ReadRates(db, now, []string{"previous"})
	require.NoError(t, err)
	require.Equal(t, map[string]float64{"previous": 0.25}, rates)
	failed := db.Session(&gorm.Session{})
	failed.AddError(gorm.ErrInvalidDB)
	_, err = window.ReadRates(failed, now.Add(time.Minute), []string{"new"})
	require.Error(t, err)

	rates, err = window.ReadRates(db, now.Add(time.Minute), []string{"new"})
	require.NoError(t, err)
	require.Equal(t, map[string]float64{"new": 0.25}, rates)
}

func TestMeasuredCacheTokensExcludesUnreportedAndAmbiguousInput(t *testing.T) {
	for _, other := range []string{
		`{"cache_tokens":1,"admin_info":{"usage_billing_path":"billing-usage-gemini-estimated"}}`,
		`{"cache_tokens":0,"content_parts":[{"key":"Upstream returned no usage"}]}`,
		`{"cache_tokens":7,"cache_creation_tokens_5m":2,"admin_info":{"usage_billing_path":"upstream"}}`,
		`{"cache_tokens":20}`, "malformed",
	} {
		require.Equal(t, cacheTokenCounts{}, measuredCacheTokens(10, other))
	}
	require.Equal(t, cacheTokenCounts{read: 7, input: 19}, measuredCacheTokens(10,
		`{"cache_tokens":7,"cache_creation_tokens_5m":2,"usage_semantic":"anthropic"}`))
	require.Equal(t, cacheTokenCounts{read: 7, input: 10}, measuredCacheTokens(10,
		`{"cache_tokens":7,"cache_creation_tokens_5m":2,"admin_info":{"usage_billing_path":"billing-usage-openai"}}`))
}
