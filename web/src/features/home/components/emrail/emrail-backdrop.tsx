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
  160, 260, 360, 460, 560, 660, 760, 860, 960, 1060, 1160, 1260,
]

const RETICLE_POINTS = [
  { x: 224, y: 168 },
  { x: 672, y: 112 },
  { x: 1120, y: 224 },
  { x: 336, y: 504 },
  { x: 896, y: 448 },
  { x: 1232, y: 560 },
]

/**
 * Architectural electromagnetic-rail backdrop for the Emrail hero.
 * Uses pure SVG hairlines and CSS-animated rail pulses with reduced-motion fallback.
 */
export function EmrailBackdrop() {
  return (
    <div
      aria-hidden='true'
      className='pointer-events-none absolute inset-0 -z-10 overflow-hidden select-none'
    >
      {/* Dual-pole electromagnetic field aura */}
      <div
        className='absolute inset-0'
        style={{
          backgroundImage: [
            'radial-gradient(ellipse 52% 46% at 74% 34%, color-mix(in oklch, var(--primary) 17%, transparent) 0%, transparent 72%)',
            'radial-gradient(ellipse 46% 40% at 16% 18%, color-mix(in oklch, var(--chart-2) 13%, transparent) 0%, transparent 72%)',
            'radial-gradient(ellipse 36% 30% at 50% 95%, color-mix(in oklch, var(--primary) 8%, transparent) 0%, transparent 75%)',
          ].join(', '),
        }}
      />

      {/* Architectural coordinate grid */}
      <div className='absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_80%_72%_at_52%_28%,black_18%,transparent_100%)] bg-[size:3.5rem_3.5rem] opacity-50 dark:opacity-25' />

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
            <stop offset='20%' stopColor='var(--primary)' stopOpacity='0.28' />
            <stop offset='65%' stopColor='var(--chart-2)' stopOpacity='0.36' />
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
              offset='24%'
              stopColor='var(--foreground)'
              stopOpacity='0.11'
            />
            <stop
              offset='76%'
              stopColor='var(--foreground)'
              stopOpacity='0.14'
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
            <stop offset='0%' stopColor='var(--chart-2)' stopOpacity='0.2' />
            <stop offset='65%' stopColor='var(--primary)' stopOpacity='0.95' />
            <stop offset='100%' stopColor='var(--primary)' stopOpacity='1' />
          </linearGradient>

          <filter
            id='emrail-pulse-glow'
            x='-20%'
            y='-20%'
            width='140%'
            height='140%'
          >
            <feGaussianBlur stdDeviation='3' result='blur' />
            <feMerge>
              <feMergeNode in='blur' />
              <feMergeNode in='SourceGraphic' />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle magnetic flux contours centered behind the workbench */}
        <g
          className='stroke-primary/14 dark:stroke-primary/20'
          strokeWidth='1'
          strokeDasharray='5 7'
        >
          <ellipse
            cx='1030'
            cy='280'
            rx='185'
            ry='88'
            transform='rotate(-12 1030 280)'
          />
          <ellipse
            cx='1030'
            cy='280'
            rx='310'
            ry='146'
            transform='rotate(-12 1030 280)'
          />
          <ellipse
            cx='1030'
            cy='280'
            rx='445'
            ry='210'
            transform='rotate(-12 1030 280)'
          />
        </g>

        {/* Primary diagonal electromagnetic rail pair */}
        <g transform='rotate(-11 720 340)'>
          {/* Outer guide rails */}
          <line
            x1='-80'
            y1='248'
            x2='1520'
            y2='248'
            stroke='url(#emrail-guide-fade)'
            strokeWidth='1'
          />
          <line
            x1='-80'
            y1='292'
            x2='1520'
            y2='292'
            stroke='url(#emrail-guide-fade)'
            strokeWidth='1'
          />

          {/* Energized twin conductive rails */}
          <line
            x1='-80'
            y1='262'
            x2='1520'
            y2='262'
            stroke='url(#emrail-track-fade)'
            strokeWidth='1.25'
          />
          <line
            x1='-80'
            y1='278'
            x2='1520'
            y2='278'
            stroke='url(#emrail-track-fade)'
            strokeWidth='1.25'
          />

          {/* Accelerator coil tick marks between rails */}
          {RAIL_COIL_TICKS.map((x) => (
            <line
              key={x}
              x1={x}
              y1='256'
              x2={x}
              y2='284'
              className='stroke-primary/20 dark:stroke-primary/30'
              strokeWidth='1'
            />
          ))}

          {/* Animated electromagnetic pulse packets gliding along the rail */}
          <line
            x1='-80'
            y1='270'
            x2='1520'
            y2='270'
            stroke='url(#emrail-pulse-beam)'
            strokeWidth='2.25'
            strokeLinecap='round'
            filter='url(#emrail-pulse-glow)'
            className='emrail-pulse-track emrail-pulse-fast'
          />
          <line
            x1='-80'
            y1='262'
            x2='1520'
            y2='262'
            stroke='url(#emrail-pulse-beam)'
            strokeWidth='1.5'
            strokeLinecap='round'
            className='emrail-pulse-track emrail-pulse-slow opacity-70'
          />
        </g>

        {/* Secondary lower horizontal return rail */}
        <g>
          <line
            x1='0'
            y1='604'
            x2='1440'
            y2='604'
            stroke='url(#emrail-guide-fade)'
            strokeWidth='1'
          />
          <line
            x1='0'
            y1='614'
            x2='1440'
            y2='614'
            stroke='url(#emrail-track-fade)'
            strokeWidth='1'
          />
          <line
            x1='0'
            y1='614'
            x2='1440'
            y2='614'
            stroke='url(#emrail-pulse-beam)'
            strokeWidth='1.75'
            strokeLinecap='round'
            className='emrail-pulse-track emrail-pulse-medium opacity-65'
          />
        </g>

        {/* Precision engineering crosshair reticles */}
        <g
          className='stroke-foreground/18 dark:stroke-primary/35'
          strokeWidth='1'
        >
          {RETICLE_POINTS.map((point) => (
            <g key={`${point.x}-${point.y}`}>
              <line
                x1={point.x - 5}
                y1={point.y}
                x2={point.x + 5}
                y2={point.y}
              />
              <line
                x1={point.x}
                y1={point.y - 5}
                x2={point.x}
                y2={point.y + 5}
              />
            </g>
          ))}
        </g>
      </svg>
    </div>
  )
}
