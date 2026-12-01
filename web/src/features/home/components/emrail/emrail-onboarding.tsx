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
  Key01Icon,
  SlidersHorizontalIcon,
  SparklesIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

interface StepDef {
  step: string
  icon: IconSvgElement
  title: string
  description: string
}

const STEPS: StepDef[] = [
  {
    step: '01',
    icon: Key01Icon,
    title: 'Generate an API Key',
    description:
      'Create a token in your console, pick the route group you need, and set optional spending or model limits.',
  },
  {
    step: '02',
    icon: SlidersHorizontalIcon,
    title: 'Point Your Base URL',
    description:
      'Set ANTHROPIC_BASE_URL or OPENAI_BASE_URL to this gateway. No custom client forks or proprietary SDKs required.',
  },
  {
    step: '03',
    icon: SparklesIcon,
    title: 'Ship with Live Visibility',
    description:
      'Track token usage, prompt cache hit rates, and route group health directly from your dashboard and usage logs.',
  },
]

interface EmrailOnboardingProps {
  isAuthenticated: boolean
}

export function EmrailOnboarding(props: EmrailOnboardingProps) {
  const { t } = useTranslation()

  return (
    <section className='mx-auto max-w-6xl px-4 py-18 sm:px-6 md:py-24'>
      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
        {STEPS.map((item) => (
          <div
            key={item.step}
            className='border-border/80 bg-card/80 flex flex-col rounded-xl border p-6'
          >
            <div className='flex items-center justify-between'>
              <span className='text-primary font-mono text-xs font-semibold'>
                {item.step}
              </span>
              <HugeiconsIcon
                icon={item.icon}
                className='text-muted-foreground size-4.5'
                strokeWidth={1.8}
                aria-hidden='true'
              />
            </div>
            <h3 className='text-foreground mt-4 text-base font-semibold tracking-tight'>
              {t(item.title)}
            </h3>
            <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>
              {t(item.description)}
            </p>
          </div>
        ))}
      </div>

      {/* Final CTA Rail */}
      <div className='border-border/80 bg-card relative mt-14 overflow-hidden rounded-2xl border px-6 py-10 sm:px-10 sm:py-12'>
        <div
          aria-hidden='true'
          className='via-primary/70 absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent to-transparent'
        />
        <svg
          aria-hidden='true'
          viewBox='0 0 960 220'
          preserveAspectRatio='xMidYMid slice'
          fill='none'
          className='pointer-events-none absolute inset-0 -z-0 size-full opacity-75'
        >
          <g transform='rotate(-7 480 110)'>
            <line
              x1='-40'
              y1='138'
              x2='1000'
              y2='138'
              className='stroke-primary/18'
              strokeWidth='1'
            />
            <line
              x1='-40'
              y1='150'
              x2='1000'
              y2='150'
              className='stroke-primary/14'
              strokeWidth='1'
            />
            <line
              x1='-40'
              y1='144'
              x2='1000'
              y2='144'
              className='stroke-primary emrail-pulse-track emrail-pulse-medium opacity-75'
              strokeWidth='1.75'
              strokeLinecap='round'
            />
          </g>
          <ellipse
            cx='810'
            cy='110'
            rx='180'
            ry='82'
            className='stroke-primary/15'
            strokeWidth='1'
            strokeDasharray='4 6'
          />
        </svg>
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 -z-10'
          style={{
            background:
              'radial-gradient(ellipse 60% 70% at 85% 50%, color-mix(in oklch, var(--primary) 12%, transparent) 0%, transparent 70%)',
          }}
        />
        <div className='relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center'>
          <div className='max-w-xl'>
            <h2 className='text-foreground text-2xl font-semibold tracking-tight sm:text-3xl'>
              {t('Ready to connect your workflow?')}
            </h2>
            <p className='text-muted-foreground mt-2 text-sm leading-relaxed sm:text-base'>
              {t(
                'Create your key in seconds and route your applications and coding tools through one clean, observable gateway.'
              )}
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-3'>
            <Button
              size='lg'
              className='h-11 gap-2 rounded-lg px-6 text-sm font-medium'
              render={
                <Link to={props.isAuthenticated ? '/dashboard' : '/sign-up'} />
              }
            >
              <span>
                {props.isAuthenticated
                  ? t('Open Console')
                  : t('Create Account')}
              </span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                className='size-4'
                strokeWidth={2}
                aria-hidden='true'
              />
            </Button>
            {!props.isAuthenticated ? (
              <Button
                variant='outline'
                size='lg'
                className='h-11 rounded-lg px-5 text-sm font-medium'
                render={<Link to='/sign-in' />}
              >
                {t('Sign in')}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
