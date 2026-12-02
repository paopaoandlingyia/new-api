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
import { useId } from 'react'

import { cn } from '@/lib/utils'

interface EmrailMarkProps {
  className?: string
  'aria-hidden'?: boolean
}

/**
 * EmRail monogram mark: three slanted parallel rails forming a geometric E,
 * with an energized center rail pulse.
 */
export function EmrailMark(props: EmrailMarkProps) {
  const gradientId = useId()

  return (
    <svg
      viewBox='0 0 40 40'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      aria-hidden={props['aria-hidden'] ?? true}
      className={cn('size-7 shrink-0', props.className)}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1='7'
          y1='20'
          x2='33'
          y2='20'
          gradientUnits='userSpaceOnUse'
        >
          <stop offset='0%' stopColor='var(--emrail-orange)' />
          <stop offset='100%' stopColor='var(--emrail-orange-light)' />
        </linearGradient>
      </defs>
      <path d='M11 9.5H31L27.5 14.5H11V9.5Z' className='fill-foreground' />
      <path d='M7 17.5H33L29.5 22.5H7V17.5Z' fill={`url(#${gradientId})`} />
      <path d='M11 25.5H27L23.5 30.5H11V25.5Z' className='fill-foreground' />
    </svg>
  )
}
