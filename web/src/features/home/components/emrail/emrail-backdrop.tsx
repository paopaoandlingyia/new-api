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
import { useEffect, useRef } from 'react'

import { createOrbitInteraction } from './orbit-interaction'
import {
  BACKDROP_VIEWBOX,
  ORBIT,
  createArcRunners,
  getOrbitSliceTransform,
  renderOrbitLightning,
  stepArcRunners,
  type OrbitPalette,
  type RgbColor,
} from './orbit-lightning'

const FALLBACK_PRIMARY: RgbColor = [255, 104, 54]
const FALLBACK_SECONDARY: RgbColor = [119, 121, 112]

/** Theme colors may be oklch(); paint them once to read back plain RGB. */
function resolveRgb(cssColor: string, fallback: RgbColor): RgbColor {
  if (!cssColor) {
    return fallback
  }
  const probe = document.createElement('canvas')
  probe.width = 1
  probe.height = 1
  const ctx = probe.getContext('2d', { willReadFrequently: true })
  if (!ctx) {
    return fallback
  }
  ctx.fillStyle = cssColor
  ctx.fillRect(0, 0, 1, 1)
  const data = ctx.getImageData(0, 0, 1, 1).data
  return [data[0], data[1], data[2]]
}

function readOrbitPalette(element: HTMLElement): OrbitPalette {
  const styles = window.getComputedStyle(element)
  const isDark = document.documentElement.classList.contains('dark')
  return {
    primary: resolveRgb(
      styles.getPropertyValue('--primary').trim(),
      FALLBACK_PRIMARY
    ),
    secondary: resolveRgb(
      styles.getPropertyValue('--chart-2').trim(),
      FALLBACK_SECONDARY
    ),
    isDark,
  }
}

export function EmrailBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return
    }

    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null

    let reducedMotion = motionQuery?.matches ?? false
    let palette = readOrbitPalette(canvas)
    let runners = createArcRunners()
    let width = 0
    let height = 0
    let dpr = 1
    let rafId = 0
    let lastTimestamp = 0

    let interaction: ReturnType<typeof createOrbitInteraction> | undefined

    const resetInteraction = () => {
      canvas.style.cursor = ''
      interaction =
        !reducedMotion && width > 0 && height > 0
          ? createOrbitInteraction(
              getOrbitSliceTransform(width, height),
              runners
            )
          : undefined
    }

    const events = new AbortController()
    const { signal } = events
    const leave = () => {
      canvas.style.cursor = ''
      interaction?.leave()
    }
    const move = (event: PointerEvent) => {
      if (!interaction || !event.isPrimary) return
      const near = interaction.move(
        { x: event.offsetX, y: event.offsetY },
        event.pointerType === 'touch'
      )
      canvas.style.cursor = near ? 'pointer' : ''
    }
    canvas.addEventListener('pointerenter', move, { signal })
    canvas.addEventListener('pointermove', move, { signal })
    canvas.addEventListener('pointerdown', move, { signal })
    canvas.addEventListener(
      'pointerleave',
      (event) => {
        if (event.pointerType !== 'touch') leave()
      },
      { signal }
    )
    canvas.addEventListener('pointercancel', leave, { signal })
    canvas.addEventListener(
      'click',
      (event) => {
        interaction?.click(
          { x: event.offsetX, y: event.offsetY },
          event instanceof PointerEvent && event.pointerType === 'touch'
        )
      },
      { signal }
    )
    window.addEventListener('blur', leave, { signal })

    const drawCurrentFrame = (): void => {
      if (width <= 0 || height <= 0) {
        return
      }
      renderOrbitLightning(
        ctx,
        width,
        height,
        dpr,
        runners,
        palette,
        !reducedMotion,
        interaction?.draw
      )
    }

    const syncSize = (): void => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      resetInteraction()
      drawCurrentFrame()
    }

    const stopLoop = (): void => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
      lastTimestamp = 0
    }

    const tick = (timestamp: number): void => {
      if (reducedMotion || document.hidden) {
        stopLoop()
        return
      }
      if (lastTimestamp === 0) {
        lastTimestamp = timestamp
      }
      const dtMs = Math.min(64, Math.max(0, timestamp - lastTimestamp))
      lastTimestamp = timestamp
      stepArcRunners(runners, dtMs)
      interaction?.step(dtMs)
      drawCurrentFrame()
      rafId = window.requestAnimationFrame(tick)
    }

    const startLoop = (): void => {
      if (reducedMotion || document.hidden || rafId !== 0) {
        return
      }
      lastTimestamp = 0
      rafId = window.requestAnimationFrame(tick)
    }

    const handleVisibilityChange = (): void => {
      if (document.hidden) {
        leave()
        stopLoop()
      } else {
        startLoop()
      }
    }

    const handleMotionChange = (event: MediaQueryListEvent): void => {
      reducedMotion = event.matches
      runners = createArcRunners()
      resetInteraction()
      if (reducedMotion) {
        stopLoop()
        drawCurrentFrame()
      } else {
        startLoop()
      }
    }

    const themeObserver = new MutationObserver(() => {
      palette = readOrbitPalette(canvas)
      drawCurrentFrame()
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    })
    themeObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-theme-preset'],
    })

    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(syncSize) : null
    resizeObserver?.observe(canvas)

    document.addEventListener('visibilitychange', handleVisibilityChange)
    motionQuery?.addEventListener('change', handleMotionChange)

    syncSize()
    if (!reducedMotion) {
      startLoop()
    }

    return () => {
      stopLoop()
      events.abort()
      themeObserver.disconnect()
      resizeObserver?.disconnect()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      motionQuery?.removeEventListener('change', handleMotionChange)
    }
  }, [])

  return (
    <div
      aria-hidden='true'
      className='emrail-field pointer-events-none absolute inset-0 overflow-hidden select-none'
    >
      <div className='emrail-field-grid absolute inset-0' />
      <svg
        viewBox={`0 0 ${BACKDROP_VIEWBOX.width} ${BACKDROP_VIEWBOX.height}`}
        preserveAspectRatio='xMidYMid slice'
        fill='none'
        className='absolute inset-0 size-full'
      >
        <defs>
          <linearGradient
            id='emrail-rail-ink'
            gradientUnits='userSpaceOnUse'
            x1='40'
            y1='332'
            x2='1400'
            y2='332'
          >
            <stop stopColor='var(--chart-2)' stopOpacity='.78' />
            <stop offset='.28' stopColor='var(--chart-2)' stopOpacity='.35' />
            <stop offset='.54' stopColor='var(--primary)' stopOpacity='.17' />
            <stop offset='.84' stopColor='var(--primary)' stopOpacity='.58' />
            <stop offset='1' stopColor='var(--primary)' stopOpacity='.85' />
          </linearGradient>
          <ellipse
            id='emrail-orbit'
            cx={ORBIT.cx}
            cy={ORBIT.cy}
            rx={ORBIT.rx}
            ry={ORBIT.ry}
          />
        </defs>

        <g
          transform={`rotate(${ORBIT.rotationDeg} ${ORBIT.cx} ${ORBIT.cy})`}
          stroke='url(#emrail-rail-ink)'
        >
          <ellipse
            cx={ORBIT.cx}
            cy={ORBIT.cy}
            rx='778'
            ry='234'
            strokeDasharray='2 8'
            opacity='.55'
          />
          <ellipse
            cx={ORBIT.cx}
            cy={ORBIT.cy}
            rx='709'
            ry='195'
            strokeWidth='.85'
          />
          <use href='#emrail-orbit' strokeWidth='1.4' />
          <use href='#emrail-orbit' strokeWidth='10' opacity='.07' />
          <ellipse
            cx={ORBIT.cx}
            cy={ORBIT.cy}
            rx='666'
            ry='169'
            strokeWidth='.85'
          />
          <ellipse
            cx={ORBIT.cx}
            cy={ORBIT.cy}
            rx='657'
            ry='164'
            strokeDasharray='1 9'
            opacity='.58'
          />
        </g>
      </svg>
      <canvas
        ref={canvasRef}
        data-emrail-lightning=''
        className='pointer-events-auto absolute inset-0 size-full motion-reduce:pointer-events-none'
      />
    </div>
  )
}
