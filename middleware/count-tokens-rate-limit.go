package middleware

import (
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"github.com/gin-gonic/gin"
)

func CountTokensRateLimit() gin.HandlerFunc {
	return func(c *gin.Context) {
		userRateLimitFactory(operation_setting.GetCountTokensRateLimit(), 10*60, "COUNT_TOKENS")(c)
	}
}
