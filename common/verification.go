package common

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"errors"
	"strings"
	"sync"
	"time"

	"github.com/go-redis/redis/v8"
	"github.com/google/uuid"
)

type verificationValue struct {
	codeHash string
	time     time.Time
}

const (
	EmailVerificationPurpose = "v"
	PasswordResetPurpose     = "r"

	verificationRedisKeyPrefix = "verification:"
	verificationRedisTimeout   = 5 * time.Second
)

var (
	verificationMutex         sync.Mutex
	verificationMap           map[string]verificationValue
	verificationMapMaxSize    = 10
	VerificationValidMinutes  = 10
	verificationConsumeScript = redis.NewScript(`
local current = redis.call("GET", KEYS[1])
if current == ARGV[1] then
	redis.call("DEL", KEYS[1])
	return 1
end
return 0
`)
)

func GenerateVerificationCode(length int) string {
	code := uuid.New().String()
	code = strings.Replace(code, "-", "", -1)
	if length == 0 {
		return code
	}
	return code[:length]
}

func useRedisVerification() bool {
	return RedisEnabled && RDB != nil
}

func verificationRedisKey(purpose string, key string) string {
	return verificationRedisKeyPrefix + purpose + ":" + key
}

func hashVerificationCode(purpose string, key string, code string) string {
	mac := hmac.New(sha256.New, []byte(SessionSecret))
	mac.Write([]byte(purpose))
	mac.Write([]byte{0})
	mac.Write([]byte(key))
	mac.Write([]byte{0})
	mac.Write([]byte(code))
	return hex.EncodeToString(mac.Sum(nil))
}

func RegisterVerificationCodeWithKey(key string, code string, purpose string) error {
	codeHash := hashVerificationCode(purpose, key, code)
	if useRedisVerification() {
		ctx, cancel := context.WithTimeout(context.Background(), verificationRedisTimeout)
		defer cancel()
		redisKey := verificationRedisKey(purpose, key)
		ttl := time.Duration(VerificationValidMinutes) * time.Minute
		if ttl <= 0 {
			if err := RDB.Del(ctx, redisKey).Err(); err != nil {
				SysError(LogText("failed to clear expired verification code in Redis: %s", err.Error()))
				return err
			}
			return nil
		}
		if err := RDB.Set(ctx, redisKey, codeHash, ttl).Err(); err != nil {
			SysError(LogText("failed to store verification code in Redis: %s", err.Error()))
			return err
		}
		return nil
	}

	verificationMutex.Lock()
	defer verificationMutex.Unlock()
	verificationMap[purpose+key] = verificationValue{
		codeHash: codeHash,
		time:     time.Now(),
	}
	if len(verificationMap) > verificationMapMaxSize {
		removeExpiredPairs()
	}
	return nil
}

func VerifyCodeWithKey(key string, code string, purpose string) bool {
	if code == "" || VerificationValidMinutes <= 0 {
		return false
	}
	codeHash := hashVerificationCode(purpose, key, code)
	if useRedisVerification() {
		ctx, cancel := context.WithTimeout(context.Background(), verificationRedisTimeout)
		defer cancel()
		stored, err := RDB.Get(ctx, verificationRedisKey(purpose, key)).Result()
		if err != nil {
			if !errors.Is(err, redis.Nil) {
				SysError(LogText("failed to read verification code from Redis: %s", err.Error()))
			}
			return false
		}
		return subtle.ConstantTimeCompare([]byte(stored), []byte(codeHash)) == 1
	}

	verificationMutex.Lock()
	defer verificationMutex.Unlock()
	value, okay := verificationMap[purpose+key]
	now := time.Now()
	if !okay || int(now.Sub(value.time).Seconds()) >= VerificationValidMinutes*60 {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(codeHash), []byte(value.codeHash)) == 1
}

// ConsumeCodeWithKey atomically verifies and removes a single-use code so
// concurrent requests cannot replay the same token.
func ConsumeCodeWithKey(key string, code string, purpose string) bool {
	if code == "" {
		return false
	}
	codeHash := hashVerificationCode(purpose, key, code)
	if useRedisVerification() {
		if VerificationValidMinutes <= 0 {
			return false
		}
		ctx, cancel := context.WithTimeout(context.Background(), verificationRedisTimeout)
		defer cancel()
		redisKey := verificationRedisKey(purpose, key)
		res, err := verificationConsumeScript.Run(ctx, RDB, []string{redisKey}, codeHash).Int()
		if err != nil {
			SysError(LogText("failed to consume verification code in Redis: %s", err.Error()))
			return false
		}
		return res == 1
	}

	verificationMutex.Lock()
	defer verificationMutex.Unlock()
	mapKey := purpose + key
	value, okay := verificationMap[mapKey]
	now := time.Now()
	if !okay || VerificationValidMinutes <= 0 || int(now.Sub(value.time).Seconds()) >= VerificationValidMinutes*60 {
		if okay {
			delete(verificationMap, mapKey)
		}
		return false
	}
	if subtle.ConstantTimeCompare([]byte(codeHash), []byte(value.codeHash)) != 1 {
		return false
	}
	delete(verificationMap, mapKey)
	return true
}

func DeleteKey(key string, purpose string) {
	if useRedisVerification() {
		ctx, cancel := context.WithTimeout(context.Background(), verificationRedisTimeout)
		defer cancel()
		if err := RDB.Del(ctx, verificationRedisKey(purpose, key)).Err(); err != nil {
			SysError(LogText("failed to delete verification code in Redis: %s", err.Error()))
		}
		return
	}

	verificationMutex.Lock()
	defer verificationMutex.Unlock()
	delete(verificationMap, purpose+key)
}

// no lock inside, so the caller must lock the verificationMap before calling!
func removeExpiredPairs() {
	now := time.Now()
	for key := range verificationMap {
		if int(now.Sub(verificationMap[key].time).Seconds()) >= VerificationValidMinutes*60 {
			delete(verificationMap, key)
		}
	}
}

func init() {
	verificationMutex.Lock()
	defer verificationMutex.Unlock()
	verificationMap = make(map[string]verificationValue)
}
