package model

import (
	"database/sql"
	"slices"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"gorm.io/gorm"
)

type cacheTokenCounts struct {
	read, input int64
}

func measuredCacheTokens(prompt int64, raw string) cacheTokenCounts {
	var usage struct {
		Read       *int64 `json:"cache_tokens"`
		Input      int64  `json:"input_tokens_total"`
		Write      int64  `json:"cache_write_tokens"`
		Creation   int64  `json:"cache_creation_tokens"`
		Creation5m int64  `json:"cache_creation_tokens_5m"`
		Creation1h int64  `json:"cache_creation_tokens_1h"`
		Semantic   string `json:"usage_semantic"`
		Claude     bool   `json:"claude"`
		Admin      struct {
			BillingPath string `json:"usage_billing_path"`
		} `json:"admin_info"`
		ContentParts []struct {
			Key string `json:"key"`
		} `json:"content_parts"`
	}
	if common.UnmarshalJsonStr(raw, &usage) != nil || usage.Read == nil || *usage.Read < 0 ||
		usage.Admin.BillingPath == "local" || strings.HasSuffix(usage.Admin.BillingPath, "-estimated") {
		return cacheTokenCounts{}
	}
	for _, part := range usage.ContentParts {
		if part.Key == "Upstream returned no usage" {
			return cacheTokenCounts{}
		}
	}
	input := usage.Input
	if input == 0 {
		input = prompt
		// Anthropic reports uncached input separately. OpenAI and Gemini
		// include the cache read in their prompt token count.
		if usage.Semantic == "anthropic" || (usage.Semantic == "" && usage.Claude) {
			input += *usage.Read + max(usage.Write, usage.Creation, usage.Creation5m+usage.Creation1h)
		} else if usage.Semantic == "" && (usage.Creation5m > 0 || usage.Creation1h > 0) &&
			(usage.Admin.BillingPath == "" || usage.Admin.BillingPath == "upstream") {
			// Older converted records with split writes didn't identify whether
			// their prompt count already included the cache. Exclude ambiguous input.
			return cacheTokenCounts{}
		}
	}
	if input <= 0 || *usage.Read > input {
		return cacheTokenCounts{}
	}
	return cacheTokenCounts{read: *usage.Read, input: input}
}

// GroupCacheWindow is owned by the status sampler. Only a cold start or a
// change of published groups requires reading a full day of consumption logs.
type GroupCacheWindow struct {
	end     int64
	groups  []string
	minutes map[int64]map[string]cacheTokenCounts
}

func (w *GroupCacheWindow) ReadRates(db *gorm.DB, now time.Time, groups []string) (map[string]float64, error) {
	end := now.Truncate(time.Minute).Unix()
	start := end - 24*60*60
	from := start
	if w.end > start && w.end <= end && slices.Equal(w.groups, groups) {
		// Re-read the last closed minute to include writes committed during the previous scan.
		from = max(start, w.end-60)
	}
	rows, err := db.Model(&Log{}).Select("created_at", "group", "prompt_tokens", "other").
		Where(map[string]any{"type": LogTypeConsume, "group": groups}).
		Where("created_at >= ? AND created_at < ?", from, end).Rows()
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	fresh := make(map[int64]map[string]cacheTokenCounts)
	for rows.Next() {
		var created int64
		var group string
		var prompt sql.NullInt64
		var raw sql.NullString
		if err = rows.Scan(&created, &group, &prompt, &raw); err != nil {
			return nil, err
		}
		counts := measuredCacheTokens(prompt.Int64, raw.String)
		if counts.input == 0 {
			continue
		}
		minute := created - created%60
		if fresh[minute] == nil {
			fresh[minute] = make(map[string]cacheTokenCounts)
		}
		total := fresh[minute][group]
		fresh[minute][group] = cacheTokenCounts{read: total.read + counts.read, input: total.input + counts.input}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	// Publish complete intervals only. A failed read leaves the window retryable.
	for minute, counts := range w.minutes {
		if minute >= start && minute < from {
			fresh[minute] = counts
		}
	}
	w.minutes, w.end, w.groups = fresh, end, slices.Clone(groups)
	totals := make(map[string]cacheTokenCounts)
	for _, minute := range fresh {
		for group, counts := range minute {
			total := totals[group]
			totals[group] = cacheTokenCounts{read: total.read + counts.read, input: total.input + counts.input}
		}
	}
	rates := make(map[string]float64, len(totals))
	for group, counts := range totals {
		rates[group] = float64(counts.read) / float64(counts.input)
	}
	return rates, nil
}
