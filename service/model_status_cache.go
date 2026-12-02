package service

import (
	"maps"
	"slices"
	"sync/atomic"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/setting/model_status_setting"
)

type groupCacheSnapshot struct {
	end   time.Time
	rates map[string]float64
}

var groupCacheReadRates atomic.Pointer[groupCacheSnapshot]

// UpdateGroupCacheReadRates keeps log reads off the public status request path.
func UpdateGroupCacheReadRates() {
	ticker := time.NewTicker(time.Minute)
	defer ticker.Stop()
	var window model.GroupCacheWindow
	for ; ; <-ticker.C {
		groups, err := model_status_setting.ParseGroups(model_status_setting.GetSetting().Groups)
		if err != nil || len(groups) == 0 {
			groupCacheReadRates.Store(nil)
			window = model.GroupCacheWindow{}
			continue
		}
		end := time.Now().Truncate(time.Minute)
		rates, err := window.ReadRates(model.LOG_DB, end, slices.Sorted(maps.Keys(groups)))
		if err != nil {
			common.SysError("unable to read group cache usage: " + err.Error())
			continue
		}
		groupCacheReadRates.Store(&groupCacheSnapshot{end: end, rates: rates})
	}
}
