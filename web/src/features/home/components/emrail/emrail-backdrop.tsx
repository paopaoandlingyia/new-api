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

const RAIL_COIL_TICKS = [
  120, 210, 300, 390, 480, 570, 660, 750, 840, 930, 1020, 1110, 1200, 1290,
]

const RETICLE_POINTS = [
  { x: 196, y: 148 },
  { x: 644, y: 104 },
  { x: 1120, y: 196 },
  { x: 280, y: 492 },
  { x: 896, y: 456 },
  { x: 1260, y: 548 },
]

/**
 * Architectural electromagnetic-rail backdrop for the Emrail hero.
 * Uses pure SVG hairlines and CSS-animated rail pulses with reduced-motion fallback.
 */
export function EmrailBackdrop() {
  return (
    <div
      aria-hidden='true'
      className='pointer-events-none absolute inset-0 z-0 overflow-hidden select-none'
    >
      {/* Dual-pole electromagnetic field aura */}
      <div
        className='absolute inset-0'
        style={{
          backgroundImage: [
            'radial-gradient(ellipse 55% 48% at 75% 32%, color-mix(in oklch, var(--primary) 20%, transparent) 0%, transparent 72%)',
            'radial-gradient(ellipse 46% 42% at 15% 18%, color-mix(in oklch, var(--chart-2) 15%, transparent) 0%, transparent 72%)',
            'radial-gradient(ellipse 40% 34% at 50% 96%, color-mix(in oklch, var(--primary) 10%, transparent) 0%, transparent 75%)',
          ].join(', '),
        }}
      />

      {/* Architectural coordinate grid */}
      <div className='absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_82%_74%_at_52%_30%,black_25%,transparent_100%)] bg-[size:3.5rem_3.5rem] opacity-75 dark:opacity-35' />

      {/* Parallel accelerator rails, magnetic flux contours, and gliding energy pulses */}
      <svg
        viewBox='0 0 1440 760'
        preserveAspectRatio='xMidYMid slice'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        className='absolute inset-0 size-full'
      >
        <defs>
          <linearGradient
            id='emrail-track-fade'
            x1='0%'
            y1='0%'
            x2='100%'
            y2='0%'
          >
            <stop offset='0%' stopColor='var(--primary)' stopOpacity='0' />
            <stop offset='18%' stopColor='var(--primary)' stopOpacity='0.42' />
            <stop offset='65%' stopColor='var(--chart-2)' stopOpacity='0.52' />
            <stop offset='100%' stopColor='var(--primary)' stopOpacity='0' />
          </linearGradient>

          <linearGradient
            id='emrail-guide-fade'
            x1='0%'
            y1='0%'
            x2='100%'
            y2='0%'
          >
            <stop offset='0%' stopColor='var(--foreground)' stopOpacity='0' />
            <stop
              offset='20%'
              stopColor='var(--foreground)'
              stopOpacity='0.14'
            />
            <stop
              offset='78%'
              stopColor='var(--foreground)'
              stopOpacity='0.18'
            />
            <stop offset='100%' stopColor='var(--foreground)' stopOpacity='0' />
          </linearGradient>

          <linearGradient
            id='emrail-pulse-beam'
            x1='0%'
            y1='0%'
            x2='100%'
            y2='0%'
          >
            <stop offset='0%' stopColor='var(--chart-2)' stopOpacity='0.18' />
            <stop offset='60%' stopColor='var(--primary)' stopOpacity='0.95' />
            <stop offset='100%' stopColor='var(--primary)' stopOpacity='1' />
          </linearGradient>

          <filter
            id='emrail-pulse-glow'
            x='-20%'
            y='-20%'
            width='140%'
            height='140%'
          >
            <feGaussianBlur stdDeviation='3.5' result='blur' />
            <feMerge>
              <feMergeNode in='blur' />
              <feMergeNode in='SourceGraphic' />
            </feMerge>
          </filter>
        </defs>

        {/* Magnetic flux contours centered around the accelerator focal zone */}
        <g
          className='stroke-primary/22 dark:stroke-primary/28'
          strokeWidth='1.15'
          strokeDasharray='5 7'
        >
          <ellipse
            cx='1040'
            cy='275'
            rx='175'
            ry='82'
            transform='rotate(-11 1040 275)'
          />
          <ellipse
            cx='1040'
            cy='275'
            rx='305'
            ry='144'
            transform='rotate(-11 1040 275)'
          />
          <ellipse
            cx='1040'
            cy='275'
            rx='445'
            ry='212'
            transform='rotate(-11 1040 275)'
          />
        </g>

        {/* Primary diagonal electromagnetic rail pair */}
        <g transform='rotate(-11 720 330)'>
          {/* Outer structural guide rails */}
          <line
            x1='-80'
            y1='240'
            x2='1520'
            y2='240'
            stroke='url(#emrail-guide-fade)'
            strokeWidth='1'
          />
          <line
            x1='-80'
            y1='296'
            x2='1520'
            y2='296'
            stroke='url(#emrail-guide-fade)'
            strokeWidth='1'
          />

          {/* Energized twin conductive rails */}
          <line
            x1='-80'
            y1='256'
            x2='1520'
            y2='256'
            stroke='url(#emrail-track-fade)'
            strokeWidth='1.5'
          />
          <line
            x1='-80'
            y1='280'
            x2='1520'
            y2='280'
            stroke='url(#emrail-track-fade)'
            strokeWidth='1.5'
          />

          {/* Accelerator coil tick marks along the barrel */}
          {RAIL_COIL_TICKS.map((x) => (
            <g key={x}>
              <line
                x1={x}
                y1='248'
                x2={x}
                y2='288'
                className='stroke-primary/25 dark:stroke-primary/35'
                strokeWidth='1'
              />
              <circle
                cx={x}
                cy='256'
                r='1.75'
                className='fill-primary/35 dark:fill-primary/50'
              />
              <circle
                cx={x}
                cy='280'
                r='1.75'
                className='fill-primary/35 dark:fill-primary/50'
              />
            </g>
          ))}

          {/* Animated electromagnetic pulse packets gliding along the rail */}
          <line
            x1='-80'
            y1='268'
            x2='1520'
            y2='268'
            stroke='url(#emrail-pulse-beam)'
            strokeWidth='2.75'
            strokeLinecap='round'
            filter='url(#emrail-pulse-glow)'
            className='emrail-pulse-track emrail-pulse-fast'
          />
          <line
            x1='-80'
            y1='256'
            x2='1520'
            y2='256'
            stroke='url(#emrail-pulse-beam)'
            strokeWidth='1.75'
            strokeLinecap='round'
            className='emrail-pulse-track emrail-pulse-slow opacity-85'
          />
        </g>

        {/* Secondary lower horizontal return rail */}
        <g>
          <line
            x1='0'
            y1='596'
            x2='1440'
            y2='596'
            stroke='url(#emrail-guide-fade)'
            strokeWidth='1'
          />
          <line
            x1='0'
            y1='608'
            x2='1440'
            y2='608'
            stroke='url(#emrail-track-fade)'
            strokeWidth='1.25'
          />
          <line
            x1='0'
            y1='608'
            x2='1440'
            y2='608'
            stroke='url(#emrail-pulse-beam)'
            strokeWidth='2.25'
            strokeLinecap='round'
            filter='url(#emrail-pulse-glow)'
            className='emrail-pulse-track emrail-pulse-medium opacity-80'
          />
        </g>

        {/* Precision engineering crosshair reticles */}
        <g
          className='stroke-foreground/22 dark:stroke-primary/40'
          strokeWidth='1.1'
        >
          {RETICLE_POINTS.map((point) => (
            <g key={`${point.x}-${point.y}`}>
              <line
                x1={point.x - 6}
                y1={point.y}
                x2={point.x + 6}
                y2={point.y}
              />
              <line
                x1={point.x}
                y1={point.y - 6}
                x2={point.x}
                y2={point.y + 6}
              />
            </g>
          ))}
        </g>
      </svg>
    </div>
  )
}
