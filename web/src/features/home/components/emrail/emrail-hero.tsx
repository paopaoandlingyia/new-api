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
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { buttonVariants } from '@/components/ui/button'
import { useStatus } from '@/hooks/use-status'

import { EmrailBackdrop } from './emrail-backdrop'

export function EmrailHero({ isAuthenticated }: { isAuthenticated: boolean }) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const configured =
    typeof status?.server_address === 'string'
      ? status.server_address.trim()
      : ''
  const baseUrl = (configured || window.location.origin).replace(/\/+$/, '')

  return (
    <section className='relative isolate grid min-h-[32rem] items-center overflow-hidden px-5 pt-24 pb-14 text-center sm:min-h-[clamp(34rem,72svh,46rem)] sm:px-8 sm:pt-28 sm:pb-20'>
      <EmrailBackdrop />
      <div className='relative z-10 mx-auto flex w-full max-w-3xl min-w-0 flex-col items-center'>
        <h1 className='text-foreground text-[clamp(2.75rem,6vw,5.25rem)] leading-[1.08] font-semibold tracking-tight text-balance'>
          {t('Unified AI gateway')}
        </h1>
        <div className='bg-background/90 border-border/80 mt-8 inline-flex max-w-full items-center gap-3 rounded-lg border py-1 pr-1 pl-3.5 text-sm'>
          <span className='text-muted-foreground shrink-0 text-xs'>
            {t('Base URL')}
          </span>
          <code
            className='text-foreground min-w-0 truncate font-mono'
            title={baseUrl}
          >
            {baseUrl}
          </code>
          <CopyButton
            value={baseUrl}
            tooltip={t('Copy URL')}
            className='size-9'
          />
        </div>

        <div className='mt-7 flex flex-wrap justify-center gap-3'>
          <Link
            to={isAuthenticated ? '/dashboard' : '/sign-up'}
            className={buttonVariants({ size: 'lg', className: 'rounded-lg' })}
          >
            {isAuthenticated ? t('Open Console') : t('Start Building')}
            <ArrowRight aria-hidden='true' />
          </Link>
          <Link
            to='/pricing'
            className={buttonVariants({
              variant: 'outline',
              size: 'lg',
              className: 'rounded-lg',
            })}
          >
            {t('Model Pricing')}
          </Link>
        </div>
      </div>
    </section>
  )
}
