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
import {
  ArrowRight01Icon,
  CpuIcon,
  Layers01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { GroupStatusBadge } from '@/features/model-status/status-badge'
import type { GroupStatusItem } from '@/features/model-status/types'
import type { PricingModel } from '@/features/pricing/types'

interface EmrailLiveCatalogProps {
  groups: GroupStatusItem[]
  featuredModels: PricingModel[]
  totalModelCount: number
  isLoadingStatus: boolean
  isLoadingPricing: boolean
}

export function EmrailLiveCatalog(props: EmrailLiveCatalogProps) {
  const { t } = useTranslation()

  let groupsContent: ReactNode
  if (props.isLoadingStatus) {
    groupsContent = (
      <>
        <Skeleton className='h-28 w-full rounded-xl' />
        <Skeleton className='h-28 w-full rounded-xl' />
      </>
    )
  } else if (props.groups.length > 0) {
    groupsContent = props.groups.map((group) => (
      <div
        key={group.group_name}
        className='border-border/80 bg-card rounded-xl border p-4'
      >
        <div className='flex items-start justify-between gap-3'>
          <div className='flex min-w-0 items-center gap-2.5'>
            <span className='bg-muted text-foreground flex size-8 shrink-0 items-center justify-center rounded-lg'>
              <HugeiconsIcon
                icon={Layers01Icon}
                className='size-4'
                strokeWidth={2}
                aria-hidden='true'
              />
            </span>
            <span className='truncate font-mono text-sm font-semibold'>
              {group.group_name}
            </span>
          </div>
          <GroupStatusBadge status={group.status} />
        </div>
        {group.description ? (
          <p className='text-muted-foreground mt-2.5 line-clamp-2 text-xs leading-relaxed'>
            {group.description}
          </p>
        ) : null}
        <div className='text-muted-foreground mt-3 flex items-center justify-between text-xs'>
          <span>
            {t('{{count}} models in this group', {
              count: group.models.length,
            })}
          </span>
          <Link to='/model-status' className='text-primary hover:underline'>
            {t('Inspect models')}
          </Link>
        </div>
      </div>
    ))
  } else {
    groupsContent = (
      <div className='border-border/80 bg-card rounded-xl border p-5 text-sm'>
        <p className='text-foreground font-medium'>
          {t('Live group status monitor')}
        </p>
        <p className='text-muted-foreground mt-1.5 text-xs leading-relaxed'>
          {t(
            'Check real-time model and route group availability on the dedicated status page.'
          )}
        </p>
      </div>
    )
  }

  let modelsContent: ReactNode
  if (props.isLoadingPricing) {
    modelsContent = (
      <div className='space-y-2 p-4'>
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className='h-10 w-full rounded-lg' />
        ))}
      </div>
    )
  } else if (props.featuredModels.length > 0) {
    modelsContent = (
      <ul className='divide-border/70 divide-y'>
        {props.featuredModels.map((item) => (
          <li
            key={item.model_name}
            className='hover:bg-muted/35 flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors'
          >
            <div className='flex min-w-0 items-center gap-2.5'>
              <HugeiconsIcon
                icon={CpuIcon}
                className='text-muted-foreground size-4 shrink-0'
                strokeWidth={1.8}
                aria-hidden='true'
              />
              <span className='text-foreground truncate font-mono text-xs font-medium sm:text-sm'>
                {item.model_name}
              </span>
            </div>
            <div className='flex flex-wrap items-center gap-1.5'>
              {item.enable_groups.slice(0, 3).map((group) => (
                <Badge
                  key={group}
                  variant='secondary'
                  className='font-mono text-[10px] font-normal'
                >
                  {group}
                </Badge>
              ))}
            </div>
          </li>
        ))}
      </ul>
    )
  } else {
    modelsContent = (
      <div className='p-6 text-center'>
        <p className='text-muted-foreground text-sm'>
          {t(
            'Explore supported models and group ratios in the pricing catalog.'
          )}
        </p>
      </div>
    )
  }

  return (
    <section className='border-border/70 bg-muted/25 border-y'>
      <div className='mx-auto max-w-6xl px-4 py-18 sm:px-6 md:py-24'>
        <div className='grid grid-cols-1 gap-8 lg:grid-cols-12'>
          {/* Left: Published Route Groups */}
          <div className='flex flex-col lg:col-span-5'>
            <div className='flex items-center justify-between gap-2'>
              <div>
                <p className='text-primary font-mono text-xs font-medium tracking-wider uppercase'>
                  {t('Live Routing')}
                </p>
                <h2 className='text-foreground mt-1 text-xl font-semibold tracking-tight'>
                  {t('Published Route Groups')}
                </h2>
              </div>
              <Button
                variant='ghost'
                size='sm'
                className='gap-1 text-xs'
                render={<Link to='/model-status' />}
              >
                <span>{t('View Status')}</span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  className='size-3.5'
                  strokeWidth={2}
                  aria-hidden='true'
                />
              </Button>
            </div>

            <div className='mt-5 flex flex-col gap-3'>{groupsContent}</div>
          </div>

          {/* Right: Live Model Catalog Spotlight */}
          <div className='flex flex-col lg:col-span-7'>
            <div className='flex items-center justify-between gap-2'>
              <div>
                <p className='text-primary font-mono text-xs font-medium tracking-wider uppercase'>
                  {t('Model Catalog')}
                </p>
                <h2 className='text-foreground mt-1 text-xl font-semibold tracking-tight'>
                  {t('Available Models')}
                </h2>
              </div>
              <Button
                variant='ghost'
                size='sm'
                className='gap-1 text-xs'
                render={<Link to='/pricing' />}
              >
                <span>{t('View Full Pricing')}</span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  className='size-3.5'
                  strokeWidth={2}
                  aria-hidden='true'
                />
              </Button>
            </div>

            <div className='border-border/80 bg-card mt-5 overflow-hidden rounded-xl border'>
              {modelsContent}

              <div className='border-border/70 bg-muted/25 flex items-center justify-between border-t px-4 py-3 text-xs'>
                <span className='text-muted-foreground'>
                  {props.totalModelCount > 0
                    ? t('Showing featured models out of {{count}} total', {
                        count: props.totalModelCount,
                      })
                    : t('Sign in or open Pricing for full model rates')}
                </span>
                <Link
                  to='/pricing'
                  className='text-primary font-medium hover:underline'
                >
                  {t('All models')} →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
