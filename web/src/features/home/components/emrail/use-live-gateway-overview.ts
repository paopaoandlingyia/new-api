/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { getPublishedGroupStatuses } from '@/features/model-status/api'
import { countGroupStatusIssues } from '@/features/model-status/lib/group-status'
import type { GroupStatusItem } from '@/features/model-status/types'
import { getPricing } from '@/features/pricing/api'
import type { PricingModel } from '@/features/pricing/types'
import { useStatus } from '@/hooks/use-status'

export type GatewayHealthTone =
  | 'operational'
  | 'maintenance'
  | 'unavailable'
  | 'unknown'

const EMPTY_GROUPS: GroupStatusItem[] = []
const EMPTY_MODELS: PricingModel[] = []

function rankModelForSpotlight(modelName: string): number {
  const lower = modelName.toLowerCase()
  if (lower.includes('claude-opus')) return 1
  if (lower.includes('claude-sonnet')) return 2
  if (lower.includes('claude-haiku')) return 3
  if (lower.includes('claude')) return 4
  if (lower.includes('gpt-5') || lower.includes('o3') || lower.includes('o4')) {
    return 5
  }
  if (lower.includes('gemini')) return 6
  return 10
}

export function useLiveGatewayOverview() {
  const { status } = useStatus()

  const statusQuery = useQuery({
    queryKey: ['model-status'],
    queryFn: getPublishedGroupStatuses,
    retry: false,
    staleTime: 60_000,
    meta: { errorToast: false },
  })

  const pricingQuery = useQuery({
    queryKey: ['pricing'],
    queryFn: getPricing,
    retry: false,
    staleTime: 60_000,
    meta: { errorToast: false },
  })

  const groups = statusQuery.data?.success
    ? (statusQuery.data.data ?? EMPTY_GROUPS)
    : EMPTY_GROUPS

  const models = pricingQuery.data?.success
    ? (pricingQuery.data.data ?? EMPTY_MODELS)
    : EMPTY_MODELS

  const health = useMemo(() => {
    if (groups.length === 0) {
      return {
        tone: 'unknown' as GatewayHealthTone,
        unavailable: 0,
        maintenance: 0,
        available: 0,
      }
    }
    const issues = countGroupStatusIssues(groups)
    let tone: GatewayHealthTone = 'operational'
    if (issues.unavailable > 0) {
      tone = 'unavailable'
    } else if (issues.maintenance > 0) {
      tone = 'maintenance'
    }
    return {
      tone,
      unavailable: issues.unavailable,
      maintenance: issues.maintenance,
      available: Math.max(
        groups.length - issues.unavailable - issues.maintenance,
        0
      ),
    }
  }, [groups])

  const featuredModels = useMemo(() => {
    if (models.length === 0) return EMPTY_MODELS
    return [...models]
      .sort((a, b) => {
        const diff =
          rankModelForSpotlight(a.model_name) -
          rankModelForSpotlight(b.model_name)
        if (diff !== 0) return diff
        return a.model_name.localeCompare(b.model_name)
      })
      .slice(0, 8)
  }, [models])

  const baseUrl = useMemo(() => {
    const rawAddress = status?.server_address
    const configured = typeof rawAddress === 'string' ? rawAddress.trim() : ''
    if (configured) {
      return configured.replace(/\/+$/, '')
    }
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin.replace(/\/+$/, '')
    }
    return 'https://emrail.cc'
  }, [status?.server_address])

  return {
    baseUrl,
    groups,
    models,
    featuredModels,
    health,
    isLoadingStatus: statusQuery.isLoading,
    isLoadingPricing: pricingQuery.isLoading,
  }
}
