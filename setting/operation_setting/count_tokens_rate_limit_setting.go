package operation_setting

import (
	"strconv"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting/config"
)

const (
	CountTokensRateLimitOptionKey = "count_tokens_rate_limit_setting.max_requests"
	defaultCountTokensRateLimit   = 20
	maxCountTokensRateLimit       = 100000000
)

var countTokensRateLimitSetting = struct {
	MaxRequests int `json:"max_requests"`
}{MaxRequests: defaultCountTokensRateLimit}

func init() {
	config.GlobalConfig.Register("count_tokens_rate_limit_setting", &countTokensRateLimitSetting)
}

func GetCountTokensRateLimit() int {
	common.OptionMapRWMutex.RLock()
	defer common.OptionMapRWMutex.RUnlock()
	count := countTokensRateLimitSetting.MaxRequests
	if count < 1 || count > maxCountTokensRateLimit {
		return defaultCountTokensRateLimit
	}
	return count
}

func ValidateCountTokensRateLimit(value string) error {
	count, err := strconv.Atoi(value)
	if err != nil || count < 1 || count > maxCountTokensRateLimit {
		return common.NewMessage("Token count request limit must be an integer between 1 and 100000000")
	}
	return nil
}
