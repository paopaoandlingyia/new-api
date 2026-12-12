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
  ORBIT_PERIMETER,
  ORBIT_SPEED,
  jaggedPath,
  rgba,
  sampleOrbitLocal,
  surgeRunner,
  toOrbitLocal,
  traceOrbit,
  tracePolyline,
  type ArcRunnerState,
  type RgbColor,
  type SliceTransform,
  type SlugPoint as Point,
} from './orbit-lightning'

const HALO_PX = 9
const CONTACT_PX = 70
const TRAIL_PX = 105
const TRAIL_MS = 210
const BRIDGE_MS = 255
const FLASH_MS = 300
const WAVE_SPEED = ORBIT_PERIMETER / 1870
const LIGHT = {
  neutral: [102, 112, 126],
  primary: [243, 95, 36],
  secondary: [78, 101, 129],
} as const
const DARK = {
  neutral: [195, 215, 236],
  primary: [255, 143, 80],
  secondary: [162, 209, 251],
} as const

type Tone = keyof typeof LIGHT
type Bolt = { points: Point[]; born: number; life: number }
type Link = Bolt & { fork?: Point[]; span: number; tone: Tone; tint: number }
type Anchor = Point & { time: number; stride: number; tip: Point }
type Flash = {
  point: Point
  born: number
  tone: Tone
  size: number
  rays: Point[][]
}
type Wave = {
  s: number
  direction: number
  remaining: number
  target: ArcRunnerState
  tone: Tone
  born: number
}

const at = (s: number) => sampleOrbitLocal(s, 0)
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const polar = (angle: number, r: number) => ({
  x: Math.cos(angle) * r,
  y: Math.sin(angle) * r,
})
function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

function mix(a: RgbColor, b: RgbColor, t: number): RgbColor {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
}

// Refine only the closest interval, including across the orbit's seam.
const interval = ORBIT_PERIMETER / 256
const samples = Array.from({ length: 256 }, (_, i) => at(i * interval))
function nearestRail(point: Point) {
  let best = Infinity
  let s = 0
  samples.forEach((p, i) => {
    const d = (p.x - point.x) ** 2 + (p.y - point.y) ** 2
    if (d < best) {
      best = d
      s = i * interval
    }
  })
  let lo = s - interval
  let hi = s + interval
  for (let i = 0; i < 12; i++) {
    const a = (2 * lo + hi) / 3
    const b = (lo + 2 * hi) / 3
    if (distance(at(a), point) < distance(at(b), point)) hi = b
    else lo = a
  }
  return ((lo + hi) / 2 + ORBIT_PERIMETER) % ORBIT_PERIMETER
}

function spark(angle: number): Point[] {
  const span = (0.64 + Math.random() * 0.98) * (Math.random() < 0.5 ? -1 : 1)
  const radius = HALO_PX * (0.75 + Math.random() * 0.26)
  const peak = polar(
    angle + span * 0.55,
    radius * (1.02 + Math.random() * 0.33)
  )
  return [
    ...jaggedPath(polar(angle, radius * 0.68), peak, 0.63, 2, Math.random),
    ...jaggedPath(
      peak,
      polar(angle + span, radius * 0.7),
      0.66,
      2,
      Math.random
    ).slice(1),
  ]
}

export function createOrbitInteraction(
  view: SliceTransform,
  runners: ArcRunnerState[]
) {
  const { scale } = view
  const px = 1 / scale
  const bolts: Bolt[] = []
  const waves: Wave[] = []
  const flashes: Flash[] = []
  const trail: Link[] = []
  let anchor: Anchor | undefined
  let pointer: Point | undefined
  let rail = 0
  let now = 0
  let still = 0
  let speed = 0
  let alpha = 0
  let nextSpark = 0
  let angle = 0
  let chargedAt = -Infinity
  let charge: Tone = 'neutral'
  let linked: ArcRunnerState | undefined
  let lastClick = -Infinity
  let touchUntil = Infinity

  const tint = (time: number) => 1 - smooth((time - chargedAt - 390) / 1090)

  function appendLink(previous: Anchor, p: Point, gap: number): Anchor {
    const { stride, tip: start, time } = previous
    const dx = (p.x - previous.x) / gap
    const dy = (p.y - previous.y) / gap
    const x = previous.x + dx * stride
    const y = previous.y + dy * stride
    const bend = (Math.random() - 0.5) * 6 * px
    const tip = { x: x - dy * bend, y: y + dx * bend }
    const side = Math.random() < 0.5 ? -1 : 1
    const offset = (along: number, across: number) => ({
      x: start.x + (tip.x - start.x) * along - dy * across * px * side,
      y: start.y + (tip.y - start.y) * along + dx * across * px * side,
    })
    const knee = 0.32 + Math.random() * 0.38
    const peak = offset(knee, 1.8 + Math.random() * 2.6)
    const points = [
      start,
      peak,
      offset(knee - 0.12 + Math.random() * 0.2, -1.3 - Math.random() * 1.5),
      tip,
    ]
    if (Math.random() < 0.55) points.splice(1, 0, offset(knee * 0.55, -0.55))
    if (Math.random() < 0.4) {
      points.splice(-1, 0, offset(knee + (1 - knee) * 0.5, 0.75))
    }
    const fork =
      Math.random() < 0.26
        ? [
            peak,
            offset(0.18, 6),
            offset(0.21, 4.7),
            offset(-0.36, 7 + Math.random() * 3),
          ]
        : undefined
    const born = time + ((now - time) * stride) / gap
    trail.push({
      points,
      fork,
      born,
      tone: charge,
      tint: tint(born),
      span: stride * scale,
      life: TRAIL_MS * (0.84 + 0.16 * Math.random()),
    })
    return { x, y, time: born, tip, stride: px * (11 + Math.random() * 12) }
  }

  // Space kinks by distance travelled, independently of pointer event frequency.
  function sampleTrail(p: Point) {
    if (
      !anchor ||
      now - anchor.time > 115 ||
      distance(anchor, p) * scale > 230
    ) {
      anchor = { ...p, time: now, stride: 13 * px, tip: p }
      return
    }
    let gap = distance(anchor, p)
    while (gap >= anchor.stride) {
      anchor = appendLink(anchor, p, gap)
      gap = distance(anchor, p)
    }
  }

  function move(offset: Point, touch = false) {
    const point = toOrbitLocal(offset, view)
    const travel = pointer ? distance(pointer, point) * scale : 0
    if (!pointer || travel > 0.5) {
      still = 0
      speed = Math.min(1, travel * 0.09)
    }
    pointer = point
    touchUntil = touch ? now + 790 : Infinity
    rail = nearestRail(point)
    sampleTrail(point)
    return distance(at(rail), point) * scale < 29
  }

  function leave() {
    pointer = undefined
    linked = undefined
    anchor = undefined
    bolts.length = 0
    trail.length = 0
    alpha = 0
    touchUntil = Infinity
  }

  function zap(point: Point, tone: Tone, size = 1) {
    const rays = Array.from({ length: 6 }, (_, i) => {
      const end = polar(
        (i * Math.PI) / 3 + Math.random() * 0.7,
        (9 + Math.random() * 12) * size
      )
      return jaggedPath({ x: 0, y: 0 }, end, 0.55, 2, Math.random)
    })
    flashes.push({ point, born: now, tone, size, rays })
  }

  function boost(runner: ArcRunnerState) {
    surgeRunner(runner)
    zap(at(runner.headS), runner.colorKey, 0.8)
  }

  function click(offset: Point, touch = false) {
    if (now - lastClick < 460) return
    lastClick = now
    move(offset, touch)
    still = 0
    if (!pointer) return
    const point = at(rail)
    if (distance(point, pointer) * scale >= 68) {
      zap(pointer, 'neutral', 0.68)
      return
    }
    const tone = now - chargedAt < 1450 ? charge : 'primary'
    zap(point, tone)
    for (const direction of [-1, 1]) {
      let target = runners[0]
      let remaining = Infinity
      for (const runner of runners) {
        const travel =
          ((runner.headS - rail) * direction + ORBIT_PERIMETER) %
          ORBIT_PERIMETER
        if (travel < remaining) {
          remaining = travel
          target = runner
        }
      }
      waves.push({ s: rail, direction, remaining, target, tone, born: now })
    }
  }

  function step(dt: number) {
    now += dt
    for (let i = waves.length - 1; i >= 0; i--) {
      const wave = waves[i]
      // Both beams travel toward decreasing arc length.
      wave.remaining -= dt * (WAVE_SPEED + wave.direction * ORBIT_SPEED)
      wave.s += wave.direction * dt * WAVE_SPEED
      if (wave.remaining < 6) {
        boost(wave.target)
        waves.splice(i, 1)
      }
    }
    while (flashes.length && now - flashes[0].born >= FLASH_MS) flashes.shift()
    while (bolts.length && now - bolts[0].born >= bolts[0].life) bolts.shift()
    while (trail.length && now - trail[0].born >= trail[0].life) trail.shift()
    if (now > touchUntil) leave()
    if (!pointer) return
    still += dt
    speed *= Math.exp(-dt / 115)
    if (
      linked &&
      distance(at(linked.headS), pointer) * scale > CONTACT_PX * 1.12
    ) {
      linked = undefined
    }
    if (!linked) {
      for (const runner of runners) {
        if (distance(at(runner.headS), pointer) * scale >= CONTACT_PX) continue
        linked = runner
        chargedAt = now
        charge = runner.colorKey
        boost(runner)
        still = 0
        break
      }
    }
    const goal = Math.max(
      1 - smooth((still - 420) / 520),
      1 - smooth((now - chargedAt - 450) / 850)
    )
    alpha += (goal - alpha) * (1 - Math.exp(-dt / 60))
    if (now >= nextSpark && alpha > 0.06) {
      angle = (angle + 1.85 + Math.random() * 1.05) % (2 * Math.PI)
      bolts.push({
        born: now,
        life: 133 + Math.random() * 75,
        points: spark(angle),
      })
      nextSpark = now + (42 + Math.random() * 37) * (1 - 0.23 * speed)
    }
  }

  function draw(ctx: CanvasRenderingContext2D, isDark: boolean, dpr: number) {
    if (!pointer && !waves.length && !flashes.length) return
    const ink = isDark ? DARK : LIGHT

    function glow(p: Point, r: number, color: RgbColor, power: number) {
      ctx.save()
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
      g.addColorStop(0, rgba(color, 1))
      g.addColorStop(0.24, rgba(color, 0.52))
      g.addColorStop(1, rgba(color, 0))
      ctx.globalAlpha = power
      ctx.fillStyle = g
      ctx.fillRect(p.x - r, p.y - r, 2 * r, 2 * r)
      ctx.restore()
    }

    function electric(
      points: Point[],
      color: RgbColor,
      power: number,
      weight: number
    ) {
      if (power <= 0.01) return
      ctx.save()
      ctx.beginPath()
      tracePolyline(ctx, points)
      ctx.globalAlpha = power * 0.82
      ctx.lineWidth = weight
      ctx.shadowBlur = 2 * dpr
      ctx.shadowColor = rgba(color, 0.72)
      ctx.strokeStyle = rgba(color, 1)
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.lineWidth = weight * 0.4
      ctx.strokeStyle = '#fff'
      ctx.stroke()
      ctx.restore()
    }

    function glint(s: number, color: RgbColor, power: number, range: number) {
      const p = at(s)
      ctx.save()
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, range)
      g.addColorStop(0, rgba(color, 1))
      g.addColorStop(1, rgba(color, 0))
      traceOrbit(ctx, s - range, s + range)
      ctx.strokeStyle = g
      ctx.globalAlpha = power
      ctx.lineWidth = 2.6
      ctx.shadowColor = rgba(color, 0.68)
      ctx.shadowBlur = 4 * scale * dpr
      ctx.stroke()
      ctx.restore()
    }

    for (const wave of waves) {
      const color = mix(
        ink[wave.tone],
        ink[wave.target.colorKey],
        smooth((now - wave.born) / 350)
      )
      glint(wave.s - wave.direction * 28, color, 0.95, 76)
      const tip = at(wave.s)
      glow(tip, 18, color, 0.76)
      glow(tip, 6, [255, 252, 237], 1)
      ctx.save()
      traceOrbit(ctx, wave.s - 9, wave.s + 9)
      ctx.strokeStyle = rgba(color, 1)
      ctx.lineWidth = 3
      ctx.shadowColor = rgba(color, 0.86)
      ctx.shadowBlur = 6 * dpr * scale
      ctx.stroke()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 1.2
      ctx.stroke()
      ctx.restore()
    }
    for (const flash of flashes) {
      const u = (now - flash.born) / FLASH_MS
      const color = ink[flash.tone]
      glow(flash.point, 24 * flash.size, color, (1 - u) ** 2 * 0.74)
      ctx.save()
      ctx.translate(flash.point.x, flash.point.y)
      ctx.scale(1 + u, 1 + u)
      for (const ray of flash.rays) {
        electric(ray.slice(Math.floor(u * 4)), color, (1 - u) ** 2, 1.5)
      }
      ctx.restore()
    }
    if (!pointer) return

    let back = anchor ? distance(pointer, anchor) * scale : 0
    for (let i = trail.length - 1; i >= 0; i--) {
      const link = trail[i]
      const age = (now - link.born) / link.life
      const r = (back + 0.4 * link.span) / TRAIL_PX
      if (r >= 1) {
        trail.splice(0, i + 1)
        break
      }
      const fade =
        (1 - smooth((age - 0.18) / 0.82)) * (1 - smooth((r - 0.16) / 0.84))
      if (fade > 0.012) {
        const color = mix(ink.neutral, ink[link.tone], link.tint)
        const trim = Number(fade < 0.23) + Number(fade < 0.42)
        const width = px * (0.87 + 0.58 * fade)
        electric(
          trim ? link.points.slice(trim) : link.points,
          color,
          0.91 * fade,
          width
        )
        if (link.fork) {
          electric(link.fork, color, 0.68 * fade ** 1.3, width * 0.67)
        }
      }
      back += link.span
    }

    const color = mix(ink.neutral, ink[charge], tint(now))
    const coupling = 1 - smooth((distance(pointer, at(rail)) * scale) / 51)
    if (coupling > 0) glint(rail, color, 0.58 * coupling, 60)
    if (linked && now - chargedAt < BRIDGE_MS) {
      const end = at(linked.headS)
      const gap = distance(pointer, end) * scale
      const u = (now - chargedAt) / BRIDGE_MS
      const hue = ink[linked.colorKey]
      if (gap > 12 && gap < CONTACT_PX * 1.15) {
        const heading = Math.atan2(end.y - pointer.y, end.x - pointer.x)
        const start = polar(heading, HALO_PX * px)
        start.x += pointer.x
        start.y += pointer.y
        // Hold the bridge shape for a few frames as its endpoints move.
        let seed = 211 + Math.floor(u * 4)
        const random = () => {
          seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
          return seed / 4294967296
        }
        const path = jaggedPath(start, end, 0.31, 4, random)
        electric(path, hue, (1 - smooth((u - 0.51) / 0.49)) * 0.96, 1.42 * px)
        const branch = path[9]
        const tip = polar(heading + 0.94, 14 * px)
        tip.x += branch.x
        tip.y += branch.y
        electric(
          jaggedPath(branch, tip, 0.44, 2, random),
          hue,
          0.65 * (1 - u),
          0.9 * px
        )
      }
      glow(pointer, 22 * px, hue, (1 - u) ** 2 * 0.36)
    }
    ctx.save()
    ctx.translate(pointer.x, pointer.y)
    ctx.scale(px, px)
    for (const bolt of bolts) {
      const u = (now - bolt.born) / bolt.life
      if (u < 1) {
        electric(
          bolt.points,
          color,
          alpha * (1 - u ** 3) * (0.87 + 0.13 * Math.cos(9 * u)),
          1.13
        )
      }
    }
    ctx.restore()
  }
  return { move, click, leave, step, draw }
}
