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
import { cn } from '@/lib/utils'

interface EmrailMarkProps {
  className?: string
  'aria-hidden'?: boolean
}

/**
 * Geometric brand mark: two parallel rails accelerating a centered pulse.
 */
export function EmrailMark(props: EmrailMarkProps) {
  return (
    <svg
      viewBox='0 0 32 32'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      aria-hidden={props['aria-hidden'] ?? true}
      className={cn('size-7 shrink-0', props.className)}
    >
      <rect
        x='1'
        y='1'
        width='30'
        height='30'
        rx='7.5'
        className='fill-foreground stroke-border/60 dark:fill-card dark:stroke-primary/35'
        strokeWidth='1'
      />
      {/* Upper precision rail */}
      <path
        d='M7.5 10.5H20.5L24.5 13'
        className='stroke-background/85 dark:stroke-foreground/85'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      {/* Lower precision rail */}
      <path
        d='M7.5 21.5H20.5L24.5 19'
        className='stroke-background/85 dark:stroke-foreground/85'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      {/* High-velocity rail pulse */}
      <path
        d='M9 16H22.5'
        className='stroke-primary'
        strokeWidth='2.4'
        strokeLinecap='round'
      />
      <circle cx='24' cy='16' r='1.75' className='fill-primary' />
    </svg>
  )
}
