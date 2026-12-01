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
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

import { QuickstartCard } from './quickstart-card'
import type { GatewayHealthTone } from './use-live-gateway-overview'

interface EmrailHeroProps {
  isAuthenticated: boolean
  baseUrl: string
  sampleModel: string
  modelCount: number
  groupCount: number
  healthTone: GatewayHealthTone
  unavailableCount: number
  maintenanceCount: number
}

function getStatusBannerStyle(tone: GatewayHealthTone): {
  dotClass: string
  pingClass: string
  pillClass: string
} {
  if (tone === 'unavailable') {
    return {
      dotClass: 'bg-destructive',
      pingClass: 'bg-destructive/70',
      pillClass:
        'border-destructive/30 bg-destructive/5 text-destructive hover:bg-destructive/10',
    }
  }
  if (tone === 'maintenance') {
    return {
      dotClass: 'bg-warning',
      pingClass: 'bg-warning/70',
      pillClass:
        'border-warning/35 bg-warning/10 text-warning-foreground dark:text-warning hover:bg-warning/15',
    }
  }
  if (tone === 'operational') {
    return {
      dotClass: 'bg-success',
      pingClass: 'bg-success/75',
      pillClass:
        'border-success/30 bg-success/8 text-success hover:bg-success/12',
    }
  }
  return {
    dotClass: 'bg-primary',
    pingClass: 'bg-primary/70',
    pillClass:
      'border-primary/25 bg-primary/8 text-primary hover:bg-primary/12',
  }
}

export function EmrailHero(props: EmrailHeroProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const statusStyle = getStatusBannerStyle(props.healthTone)

  let statusLabel = t('Live Gateway Status')
  if (props.healthTone === 'operational') {
    statusLabel = t('All systems operational')
  } else if (props.healthTone === 'unavailable') {
    statusLabel = t('{{count}} groups are currently unavailable', {
      count: props.unavailableCount,
    })
  } else if (props.healthTone === 'maintenance') {
    statusLabel = t('{{count}} groups are under maintenance', {
      count: props.maintenanceCount,
    })
  }

  return (
    <section className='relative overflow-hidden border-b pt-24 pb-16 md:pt-32 md:pb-20'>
      {/* Subtle architectural grid & cobalt-cyan rail glow */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 -z-10'
        style={{
          backgroundImage: [
            'radial-gradient(ellipse 55% 45% at 18% 12%, color-mix(in oklch, var(--primary) 16%, transparent) 0%, transparent 72%)',
            'radial-gradient(ellipse 45% 40% at 86% 18%, color-mix(in oklch, var(--chart-2) 12%, transparent) 0%, transparent 72%)',
          ].join(', '),
        }}
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_18%,black_15%,transparent_100%)] bg-[size:3.5rem_3.5rem] opacity-45 dark:opacity-25'
      />

      <div className='mx-auto max-w-6xl px-4 sm:px-6'>
        <div className='grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10'>
          {/* Left column: Positioning & CTAs */}
          <div className='flex flex-col items-start lg:col-span-6'>
            <Link
              to='/model-status'
              className={cn(
                'mb-6 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                statusStyle.pillClass
              )}
            >
              <span className='relative flex size-2'>
                <span
                  className={cn(
                    'absolute inline-flex size-full animate-ping rounded-full opacity-75',
                    statusStyle.pingClass
                  )}
                />
                <span
                  className={cn(
                    'relative inline-flex size-2 rounded-full',
                    statusStyle.dotClass
                  )}
                />
              </span>
              <span>{statusLabel}</span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                className='size-3.5 opacity-75'
                strokeWidth={2}
                aria-hidden='true'
              />
            </Link>

            <h1 className='text-foreground text-[clamp(2.2rem,4.3vw,3.45rem)] leading-[1.08] font-semibold tracking-tight'>
              {t('Unified AI API gateway built for real workloads')}
            </h1>

            <p className='text-muted-foreground mt-5 max-w-xl text-base leading-relaxed sm:text-[17px]'>
              {t(
                'One endpoint for Claude, OpenAI, and Gemini models with native protocol fidelity, real upstream count_tokens support, and transparent per-token billing.'
              )}
            </p>

            <div className='mt-8 flex flex-wrap items-center gap-3'>
              <Button
                size='lg'
                className='h-11 gap-2 rounded-lg px-5 text-sm font-medium'
                render={
                  <Link
                    to={props.isAuthenticated ? '/dashboard' : '/sign-up'}
                  />
                }
              >
                <span>
                  {props.isAuthenticated
                    ? t('Open Console')
                    : t('Start Building')}
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  className='size-4'
                  strokeWidth={2}
                  aria-hidden='true'
                />
              </Button>

              <Button
                variant='outline'
                size='lg'
                className='h-11 rounded-lg px-5 text-sm font-medium'
                render={<Link to='/pricing' />}
              >
                {t('Model Pricing')}
              </Button>

              <Button
                variant='ghost'
                size='lg'
                className='text-muted-foreground hover:text-foreground h-11 rounded-lg px-4 text-sm font-medium'
                render={<Link to='/model-status' />}
              >
                {t('Model Status')}
              </Button>
            </div>

            <div className='text-muted-foreground mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs'>
              <span className='font-mono'>/v1/messages</span>
              <span aria-hidden='true' className='text-border'>
                •
              </span>
              <span className='font-mono'>/v1/messages/count_tokens</span>
              <span aria-hidden='true' className='text-border'>
                •
              </span>
              <span className='font-mono'>/v1/responses</span>
            </div>
          </div>

          {/* Right column: Copy-ready Quickstart Workbench */}
          <div className='lg:col-span-6'>
            <QuickstartCard
              baseUrl={props.baseUrl}
              sampleModel={props.sampleModel}
            />
          </div>
        </div>

        {/* Live telemetry strip backed by real API counts */}
        <div className='border-border/80 bg-card/70 mt-14 grid grid-cols-2 divide-x divide-y rounded-xl border backdrop-blur-sm sm:grid-cols-4 sm:divide-y-0'>
          <div className='px-5 py-4'>
            <p className='text-muted-foreground text-xs font-medium'>
              {t('Catalog Models')}
            </p>
            <p className='text-foreground mt-1.5 font-mono text-2xl font-semibold tabular-nums'>
              {props.modelCount > 0
                ? formatNumber(props.modelCount, locale)
                : '—'}
            </p>
          </div>

          <div className='px-5 py-4'>
            <p className='text-muted-foreground text-xs font-medium'>
              {t('Published Route Groups')}
            </p>
            <p className='text-foreground mt-1.5 font-mono text-2xl font-semibold tabular-nums'>
              {props.groupCount > 0
                ? formatNumber(props.groupCount, locale)
                : '—'}
            </p>
          </div>

          <div className='px-5 py-4'>
            <p className='text-muted-foreground text-xs font-medium'>
              {t('Protocol Surface')}
            </p>
            <p className='text-foreground mt-1.5 text-sm font-semibold sm:text-base'>
              Anthropic · OpenAI · Gemini
            </p>
          </div>

          <div className='px-5 py-4'>
            <p className='text-muted-foreground text-xs font-medium'>
              {t('Service Continuity')}
            </p>
            <p className='text-foreground mt-1.5 text-sm font-semibold sm:text-base'>
              {t('Seamless Updates')}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
