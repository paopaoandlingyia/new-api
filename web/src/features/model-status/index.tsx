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
  Alert02Icon,
  Cancel01Icon,
  Clock01Icon,
  Layers01Icon,
  RefreshIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { PublicLayout } from '@/components/layout'
import { Footer } from '@/components/layout/components/footer'
import { PageTransition } from '@/components/page-transition'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { getPublishedGroupStatuses } from './api'
import {
  countGroupStatusIssues,
  filterGroupStatuses,
  formatGroupStatusUpdatedAt,
} from './lib/group-status'
import { GroupStatusBadge } from './status-badge'
import type { GroupStatusItem, ManualGroupStatus } from './types'

const EMPTY_GROUPS: GroupStatusItem[] = []
type StatusFilter = 'all' | ManualGroupStatus

function getStatusAccentClasses(status: ManualGroupStatus): {
  rail: string
  dot: string
  ping: string
  banner: string
} {
  if (status === 'unavailable') {
    return {
      rail: 'bg-destructive/80',
      dot: 'bg-destructive',
      ping: 'bg-destructive/75',
      banner: 'border-destructive/30 bg-destructive/[0.04]',
    }
  }
  if (status === 'maintenance') {
    return {
      rail: 'bg-warning/85',
      dot: 'bg-warning',
      ping: 'bg-warning/75',
      banner: 'border-warning/35 bg-warning/[0.06]',
    }
  }
  return {
    rail: 'bg-success/80',
    dot: 'bg-success',
    ping: 'bg-success/75',
    banner: 'border-success/30 bg-success/[0.04]',
  }
}

export function ModelStatus() {
  const { t, i18n } = useTranslation()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const activeLanguage = i18n.resolvedLanguage || i18n.language

  const statusQuery = useQuery({
    queryKey: ['model-status'],
    queryFn: getPublishedGroupStatuses,
    refetchInterval: 60_000,
  })
  const groups = statusQuery.data?.data ?? EMPTY_GROUPS
  const issueCounts = countGroupStatusIssues(groups)
  const availableCount = Math.max(
    groups.length - issueCounts.unavailable - issueCounts.maintenance,
    0
  )

  const filteredGroups = useMemo(() => {
    const textFiltered = filterGroupStatuses(groups, search)
    if (statusFilter === 'all') return textFiltered
    return textFiltered.filter((group) => group.status === statusFilter)
  }, [groups, search, statusFilter])

  let overallStatus: ManualGroupStatus = 'available'
  let summary = t('All published groups are available')
  if (issueCounts.unavailable > 0) {
    overallStatus = 'unavailable'
    summary = t('{{count}} groups are currently unavailable', {
      count: issueCounts.unavailable,
    })
  } else if (issueCounts.maintenance > 0) {
    overallStatus = 'maintenance'
    summary = t('{{count}} groups are under maintenance', {
      count: issueCounts.maintenance,
    })
  }
  const bannerStyle = getStatusAccentClasses(overallStatus)

  const filterButtons: {
    value: StatusFilter
    label: string
    count: number
  }[] = [
    { value: 'all', label: t('All'), count: groups.length },
    { value: 'available', label: t('Available'), count: availableCount },
    {
      value: 'maintenance',
      label: t('Maintenance'),
      count: issueCounts.maintenance,
    },
    {
      value: 'unavailable',
      label: t('Unavailable'),
      count: issueCounts.unavailable,
    },
  ]

  let content: ReactNode
  if (statusQuery.isLoading) {
    content = <GroupStatusLoading />
  } else if (statusQuery.isError || !statusQuery.data?.success) {
    content = (
      <div className='border-destructive/30 bg-destructive/5 flex flex-col items-center justify-center gap-3 rounded-xl border px-6 py-12 text-center'>
        <HugeiconsIcon
          icon={Alert02Icon}
          className='text-destructive size-6'
          strokeWidth={1.8}
          aria-hidden='true'
        />
        <p className='text-destructive text-sm font-medium'>
          {statusQuery.data?.message ?? t('Unable to load group status')}
        </p>
        <Button
          variant='outline'
          size='sm'
          onClick={() => statusQuery.refetch()}
        >
          {t('Retry')}
        </Button>
      </div>
    )
  } else if (filteredGroups.length === 0) {
    const hasFilter = Boolean(search.trim()) || statusFilter !== 'all'
    content = (
      <Empty className='min-h-72 rounded-xl border'>
        <EmptyHeader>
          <EmptyMedia variant='icon'>
            <HugeiconsIcon icon={Layers01Icon} strokeWidth={2} />
          </EmptyMedia>
          <EmptyTitle>
            {hasFilter
              ? t('No groups or models match your search')
              : t('No group status has been published yet')}
          </EmptyTitle>
          <EmptyDescription>
            {t('Group availability is published by the site administrator.')}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  } else {
    content = (
      <div className='grid items-start gap-4 lg:grid-cols-2'>
        {filteredGroups.map((group) => (
          <GroupStatusCard
            key={group.group_name}
            group={group}
            locale={activeLanguage}
          />
        ))}
      </div>
    )
  }

  return (
    <PublicLayout showMainContainer={false}>
      <PageTransition className='mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-24 pb-16 sm:px-6'>
        <header className='flex flex-wrap items-end justify-between gap-4'>
          <div>
            <p className='text-primary font-mono text-xs font-medium tracking-wider uppercase'>
              {t('Live Operations')}
            </p>
            <h1 className='text-foreground mt-1 text-2xl font-semibold tracking-tight sm:text-3xl'>
              {t('Model Status')}
            </h1>
            <p className='text-muted-foreground mt-1.5 text-sm'>
              {t(
                'Current group availability published by the site administrator.'
              )}
            </p>
          </div>
          <div className='flex items-center gap-3'>
            <span className='text-muted-foreground hidden text-xs sm:inline'>
              {t('Auto-refreshes every 60s')}
            </span>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='gap-1.5'
              onClick={() => statusQuery.refetch()}
              disabled={statusQuery.isFetching}
            >
              <HugeiconsIcon
                icon={RefreshIcon}
                className={cn(
                  'size-3.5',
                  statusQuery.isFetching && 'animate-spin'
                )}
                strokeWidth={2}
                aria-hidden='true'
              />
              <span>{t('Refresh')}</span>
            </Button>
          </div>
        </header>

        {/* Overall system health banner */}
        <section
          className={cn(
            'relative overflow-hidden rounded-2xl border p-5 sm:p-6',
            bannerStyle.banner
          )}
        >
          <div
            aria-hidden='true'
            className={cn('absolute inset-x-0 top-0 h-[3px]', bannerStyle.rail)}
          />
          <div className='flex flex-col justify-between gap-5 md:flex-row md:items-center'>
            <div className='flex items-start gap-3.5'>
              <span className='relative mt-1.5 flex size-3 shrink-0'>
                <span
                  className={cn(
                    'absolute inline-flex size-full animate-ping rounded-full opacity-75',
                    bannerStyle.ping
                  )}
                />
                <span
                  className={cn(
                    'relative inline-flex size-3 rounded-full',
                    bannerStyle.dot
                  )}
                />
              </span>
              <div>
                <p className='text-foreground text-base font-semibold sm:text-lg'>
                  {summary}
                </p>
                <p className='text-muted-foreground mt-0.5 text-xs sm:text-sm'>
                  {t('{{count}} groups published', { count: groups.length })}
                </p>
              </div>
            </div>

            <div className='grid grid-cols-3 gap-2 sm:gap-3'>
              <div className='bg-background/80 border-border/70 rounded-xl border px-3.5 py-2.5 text-center'>
                <p className='text-success font-mono text-lg font-semibold tabular-nums'>
                  {availableCount}
                </p>
                <p className='text-muted-foreground text-[11px]'>
                  {t('Available')}
                </p>
              </div>
              <div className='bg-background/80 border-border/70 rounded-xl border px-3.5 py-2.5 text-center'>
                <p className='text-warning font-mono text-lg font-semibold tabular-nums'>
                  {issueCounts.maintenance}
                </p>
                <p className='text-muted-foreground text-[11px]'>
                  {t('Maintenance')}
                </p>
              </div>
              <div className='bg-background/80 border-border/70 rounded-xl border px-3.5 py-2.5 text-center'>
                <p className='text-destructive font-mono text-lg font-semibold tabular-nums'>
                  {issueCounts.unavailable}
                </p>
                <p className='text-muted-foreground text-[11px]'>
                  {t('Unavailable')}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Search & status filter toolbar */}
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div className='relative w-full sm:max-w-sm'>
            <HugeiconsIcon
              icon={Search01Icon}
              className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2'
              strokeWidth={2}
              aria-hidden='true'
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('Search groups or models')}
              aria-label={t('Search groups or models')}
              className='pr-9 pl-9'
            />
            {search ? (
              <Button
                type='button'
                variant='ghost'
                size='icon'
                onClick={() => setSearch('')}
                aria-label={t('Clear search')}
                className='text-muted-foreground hover:text-foreground absolute top-1/2 right-1 size-7 -translate-y-1/2'
              >
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  className='size-3.5'
                  strokeWidth={2}
                  aria-hidden='true'
                />
              </Button>
            ) : null}
          </div>

          <div
            role='group'
            aria-label={t('Filter by status')}
            className='flex flex-wrap items-center gap-1.5'
          >
            {filterButtons.map((item) => {
              const active = statusFilter === item.value
              return (
                <Button
                  key={item.value}
                  type='button'
                  size='sm'
                  variant={active ? 'default' : 'outline'}
                  aria-pressed={active}
                  onClick={() => setStatusFilter(item.value)}
                  className='h-8 gap-1.5 rounded-lg px-3 text-xs'
                >
                  <span>{item.label}</span>
                  <span
                    className={cn(
                      'font-mono text-[11px] tabular-nums',
                      active
                        ? 'text-primary-foreground/80'
                        : 'text-muted-foreground'
                    )}
                  >
                    {item.count}
                  </span>
                </Button>
              )
            })}
          </div>
        </div>

        {content}
      </PageTransition>
      <Footer />
    </PublicLayout>
  )
}

export function GroupStatusCard(props: {
  group: GroupStatusItem
  locale: string
}) {
  const { t } = useTranslation()
  const updatedAt = formatGroupStatusUpdatedAt(
    props.group.updated_at,
    props.locale
  )
  const accent = getStatusAccentClasses(props.group.status)

  return (
    <Card
      size='sm'
      className='border-border/80 relative overflow-hidden rounded-xl pt-1'
    >
      <div
        aria-hidden='true'
        className={cn('absolute inset-x-0 top-0 h-[2px]', accent.rail)}
      />
      <CardHeader className='pt-4'>
        <CardTitle className='flex min-w-0 items-center gap-2.5'>
          <span className='bg-muted/80 border-border/60 flex size-9 shrink-0 items-center justify-center rounded-lg border'>
            <HugeiconsIcon
              icon={Layers01Icon}
              className='size-4.5'
              strokeWidth={2}
              aria-hidden='true'
            />
          </span>
          <span className='truncate font-mono text-sm font-semibold'>
            {props.group.group_name}
          </span>
        </CardTitle>
        {props.group.description ? (
          <CardDescription className='mt-1 line-clamp-2 leading-relaxed'>
            {props.group.description}
          </CardDescription>
        ) : null}
        <CardAction>
          <GroupStatusBadge status={props.group.status} />
        </CardAction>
      </CardHeader>

      <CardContent className='flex flex-col gap-3'>
        <dl className='flex items-baseline justify-between gap-3 text-xs'>
          <dt className='text-muted-foreground'>
            {t('Cached share of input tokens (24h)')}
          </dt>
          <dd className='font-medium tabular-nums'>
            {props.group.cache_read_rate_24h == null
              ? t('No data')
              : new Intl.NumberFormat(props.locale, {
                  style: 'percent',
                  maximumFractionDigits: 1,
                }).format(props.group.cache_read_rate_24h)}
          </dd>
        </dl>
        {props.group.message ? (
          <div className='border-border/70 bg-muted/45 text-foreground/90 rounded-lg border px-3 py-2 text-xs leading-relaxed'>
            {props.group.message}
          </div>
        ) : null}

        <Accordion>
          <AccordionItem value='models' className='border-border/70 border-t'>
            <AccordionTrigger className='py-2.5 text-xs font-medium hover:no-underline'>
              {t('{{count}} models in this group', {
                count: props.group.models.length,
              })}
            </AccordionTrigger>
            <AccordionContent>
              <div className='flex flex-wrap gap-1.5 pt-1 pb-2'>
                {props.group.models.map((model) => (
                  <div
                    key={model}
                    className='border-border/80 bg-muted/30 inline-flex items-center gap-1 rounded-md border py-0.5 pr-1 pl-2 font-mono text-xs'
                  >
                    <span>{model}</span>
                    <CopyButton
                      value={model}
                      variant='ghost'
                      size='icon'
                      className='text-muted-foreground hover:text-foreground size-5 rounded-sm'
                      iconClassName='size-3'
                      aria-label={t('Copy model {{model}}', { model })}
                    />
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>

      {updatedAt ? (
        <CardFooter className='border-border/60 bg-muted/20 text-muted-foreground flex items-center gap-1.5 border-t py-2.5 text-xs'>
          <HugeiconsIcon
            icon={Clock01Icon}
            className='size-3.5 shrink-0'
            strokeWidth={1.8}
            aria-hidden='true'
          />
          <span>{t('Updated {{time}}', { time: updatedAt })}</span>
        </CardFooter>
      ) : null}
    </Card>
  )
}

function GroupStatusLoading() {
  return (
    <div className='grid gap-4 lg:grid-cols-2'>
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className='h-52 w-full rounded-xl' />
      ))}
    </div>
  )
}
