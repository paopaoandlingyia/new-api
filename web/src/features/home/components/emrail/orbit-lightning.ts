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
export const BACKDROP_VIEWBOX = { width: 1440, height: 640 } as const

export const ORBIT = {
  cx: 720,
  cy: 332,
  rx: 688,
  ry: 182,
  rotationDeg: -12,
} as const

export interface SliceTransform {
  scale: number
  offsetX: number
  offsetY: number
}

/** Channel values 0-255, so the renderer can fade a color to transparent. */
export type RgbColor = readonly [number, number, number]

export interface OrbitPalette {
  primary: RgbColor
  secondary: RgbColor
  isDark: boolean
}

export function rgba(color: RgbColor, alpha: number): string {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`
}

/** A point in the slug's own frame: x points along travel, y across the rail. */
export interface SlugPoint {
  x: number
  y: number
}

export interface CrackleArc {
  points: SlugPoint[]
  branches: SlugPoint[][]
  ageMs: number
  lifetimeMs: number
  flicker: number
}

export interface ArcRunnerState {
  colorKey: 'primary' | 'secondary'
  /** Length of the white-hot slug along the rail, in viewBox units. */
  length: number
  /** Relative arc density and reach; 1 is the lead slug. */
  power: number
  headS: number
  nextArcMs: number
  nextSurgeMs: number
  surgeMs: number
  arcs: CrackleArc[]
}

const ORBIT_ROTATION_RAD = (ORBIT.rotationDeg * Math.PI) / 180
const LUT_STEPS = 512
const orbitCumLength = new Float64Array(LUT_STEPS + 1)
let prevX: number = ORBIT.rx
let prevY = 0
for (let i = 1; i <= LUT_STEPS; i += 1) {
  const theta = (i / LUT_STEPS) * Math.PI * 2
  const x = ORBIT.rx * Math.cos(theta)
  const y = ORBIT.ry * Math.sin(theta)
  orbitCumLength[i] = orbitCumLength[i - 1] + Math.hypot(x - prevX, y - prevY)
  prevX = x
  prevY = y
}

export const ORBIT_PERIMETER = orbitCumLength[LUT_STEPS]
export const ORBIT_SPEED = ORBIT_PERIMETER / 16000

/** Half thickness of the slug body across the rail. */
const SLUG_HALF_WIDTH = 2.4
/** Arcs never reach further than this from the slug body. */
export const AURA_REACH = 30
export const MAX_ARC_LIFETIME_MS = 130
const SURGE_DURATION_MS = 130
const TRAIL_LENGTH = 150

export function getOrbitSliceTransform(
  width: number,
  height: number
): SliceTransform {
  const scale = Math.max(
    width / BACKDROP_VIEWBOX.width,
    height / BACKDROP_VIEWBOX.height
  )
  return {
    scale,
    offsetX: (width - BACKDROP_VIEWBOX.width * scale) / 2,
    offsetY: (height - BACKDROP_VIEWBOX.height * scale) / 2,
  }
}

export function toOrbitLocal(
  point: SlugPoint,
  view: SliceTransform
): SlugPoint {
  const x = (point.x - view.offsetX) / view.scale - ORBIT.cx
  const y = (point.y - view.offsetY) / view.scale - ORBIT.cy
  const cos = Math.cos(ORBIT_ROTATION_RAD)
  const sin = Math.sin(ORBIT_ROTATION_RAD)
  return { x: x * cos + y * sin, y: y * cos - x * sin }
}

function orbitAngle(distance: number): number {
  const wrapped =
    ((distance % ORBIT_PERIMETER) + ORBIT_PERIMETER) % ORBIT_PERIMETER
  let lo = 0
  let hi = LUT_STEPS
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (orbitCumLength[mid] <= wrapped) {
      lo = mid
    } else {
      hi = mid
    }
  }
  const segStart = orbitCumLength[lo]
  const segLen = orbitCumLength[hi] - segStart
  const frac = segLen > 0 ? (wrapped - segStart) / segLen : 0
  return ((lo + frac) / LUT_STEPS) * Math.PI * 2
}

export function sampleOrbitLocal(
  distance: number,
  radialOffset: number
): { x: number; y: number } {
  const theta = orbitAngle(distance)
  const cosT = Math.cos(theta)
  const sinT = Math.sin(theta)
  const px = ORBIT.rx * cosT
  const py = ORBIT.ry * sinT
  if (radialOffset === 0) {
    return { x: px, y: py }
  }
  const tx = -ORBIT.rx * sinT
  const ty = ORBIT.ry * cosT
  const tLen = Math.hypot(tx, ty)
  const nx = ty / tLen
  const ny = -tx / tLen
  return {
    x: px + nx * radialOffset,
    y: py + ny * radialOffset,
  }
}

/** Midpoint displacement: the classic recipe for a lightning bolt. */
export function jaggedPath(
  from: SlugPoint,
  to: SlugPoint,
  roughness: number,
  passes: number,
  random: () => number
): SlugPoint[] {
  let points = [from, to]
  for (let pass = 0; pass < passes; pass++) {
    const next = [points[0]]
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]
      const b = points[i]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const len = Math.hypot(dx, dy) || 1
      const offset = (random() - 0.5) * len * roughness
      next.push(
        {
          x: (a.x + b.x) / 2 - (dy / len) * offset,
          y: (a.y + b.y) / 2 + (dx / len) * offset,
        },
        b
      )
    }
    points = next
  }
  return points
}

function slugSurface(runner: ArcRunnerState, angle: number): SlugPoint {
  return {
    x: (runner.length / 2) * Math.cos(angle),
    y: SLUG_HALF_WIDTH * Math.sin(angle),
  }
}

function clampToAura(runner: ArcRunnerState, point: SlugPoint): SlugPoint {
  const limitX = runner.length / 2 + AURA_REACH
  const limitY = SLUG_HALF_WIDTH + AURA_REACH
  return {
    x: Math.max(-limitX, Math.min(limitX, point.x)),
    y: Math.max(-limitY, Math.min(limitY, point.y)),
  }
}

/** An arc that leaves the slug and lands back on it, like a crackling aura. */
function createWrapArc(
  runner: ArcRunnerState,
  random: () => number
): SlugPoint[] {
  const start = random() * Math.PI * 2
  const sweep = (random() < 0.5 ? -1 : 1) * (0.6 + random() * 1.1)
  const mid = start + sweep / 2
  const reach = (3 + random() * 8) * runner.power
  const peak = {
    x: (runner.length / 2 + reach * 0.7) * Math.cos(mid),
    y: (SLUG_HALF_WIDTH + reach) * Math.sin(mid),
  }
  const from = slugSurface(runner, start)
  const to = slugSurface(runner, start + sweep)
  return [
    ...jaggedPath(from, peak, 0.5, 2, random),
    ...jaggedPath(peak, to, 0.5, 2, random).slice(1),
  ]
}

/** A bolt that shoots out of the slug, bending back toward its wake. */
function createBolt(
  runner: ArcRunnerState,
  reachScale: number,
  random: () => number
): { points: SlugPoint[]; branches: SlugPoint[][] } {
  const angle = random() * Math.PI * 2
  const reach = (7 + random() * 12) * runner.power * reachScale
  const from = slugSurface(runner, angle)
  const to = clampToAura(runner, {
    x: from.x + Math.cos(angle) * reach * 0.8 - random() * 5,
    y: from.y + Math.sin(angle) * reach,
  })
  const points = jaggedPath(from, to, 0.55, 3, random)
  const branches: SlugPoint[][] = []
  const branchCount = random() < 0.7 ? 0 : 1
  for (let b = 0; b < branchCount; b++) {
    const forkIndex = 2 + Math.floor(random() * (points.length - 4))
    const fork = points[forkIndex]
    const heading = Math.atan2(to.y - fork.y, to.x - fork.x)
    const turn = (random() < 0.5 ? -1 : 1) * (0.45 + random() * 0.6)
    const branchLen = reach * (0.3 + random() * 0.25)
    const branchEnd = clampToAura(runner, {
      x: fork.x + Math.cos(heading + turn) * branchLen,
      y: fork.y + Math.sin(heading + turn) * branchLen,
    })
    branches.push(jaggedPath(fork, branchEnd, 0.6, 2, random))
  }
  return { points, branches }
}

function spawnArc(
  runner: ArcRunnerState,
  random: () => number,
  surge: boolean
): CrackleArc {
  const lifetimeMs = surge ? 80 + random() * 50 : 45 + random() * 55
  const clamp = (point: SlugPoint) => clampToAura(runner, point)
  if (!surge && random() < 0.75) {
    return {
      points: createWrapArc(runner, random).map(clamp),
      branches: [],
      ageMs: 0,
      lifetimeMs,
      flicker: 1,
    }
  }
  const bolt = createBolt(runner, surge ? 1.45 : 1, random)
  return {
    points: bolt.points.map(clamp),
    branches: bolt.branches.map((branch) => branch.map(clamp)),
    ageMs: 0,
    lifetimeMs,
    flicker: 1,
  }
}

export function surgeRunner(
  runner: ArcRunnerState,
  count = 1,
  random = Math.random
): void {
  for (let i = 0; i < count; i++) {
    runner.arcs.push(spawnArc(runner, random, true))
  }
  runner.surgeMs = SURGE_DURATION_MS
}

function spawnDueArcs(
  runner: ArcRunnerState,
  dtMs: number,
  random: () => number
): void {
  runner.nextArcMs -= dtMs
  while (runner.nextArcMs <= 0) {
    runner.arcs.push(spawnArc(runner, random, false))
    // Sparse on purpose: the slug is quiet between crackles.
    runner.nextArcMs += 30 + random() * 44
  }
  runner.nextSurgeMs -= dtMs
  if (runner.nextSurgeMs <= 0) {
    surgeRunner(runner, 2, random)
    runner.nextSurgeMs = 2600 + random() * 2600
  }
}

export function createArcRunners(random = Math.random): ArcRunnerState[] {
  const runners: ArcRunnerState[] = [
    {
      colorKey: 'primary',
      length: 44,
      power: 1,
      headS: 0.78 * ORBIT_PERIMETER,
      nextArcMs: 0,
      nextSurgeMs: 1200 + random() * 1200,
      surgeMs: 0,
      arcs: [],
    },
    {
      colorKey: 'secondary',
      length: 28,
      power: 0.66,
      headS: 0.28 * ORBIT_PERIMETER,
      nextArcMs: 0,
      nextSurgeMs: 2400 + random() * 1600,
      surgeMs: 0,
      arcs: [],
    },
  ]
  // Pre-roll so the very first frame already crackles.
  for (const runner of runners) spawnDueArcs(runner, 60, random)
  return runners
}

export function stepArcRunners(
  runners: ArcRunnerState[],
  dtMs: number,
  random = Math.random
): void {
  const dt = Math.min(Math.max(dtMs, 0), 64)
  for (const runner of runners) {
    runner.headS =
      (runner.headS - dt * ORBIT_SPEED + ORBIT_PERIMETER) % ORBIT_PERIMETER
    runner.surgeMs = Math.max(0, runner.surgeMs - dt)
    for (let i = runner.arcs.length - 1; i >= 0; i--) {
      const arc = runner.arcs[i]
      arc.ageMs += dt
      if (arc.ageMs >= arc.lifetimeMs) {
        runner.arcs.splice(i, 1)
        continue
      }
      // Electric arcs strobe instead of fading smoothly.
      arc.flicker = random() < 0.18 ? 0.2 : 0.7 + random() * 0.3
    }
    spawnDueArcs(runner, dt, random)
  }
}

export function traceOrbit(
  ctx: CanvasRenderingContext2D,
  startS: number,
  endS: number
): void {
  ctx.beginPath()
  ctx.ellipse(0, 0, ORBIT.rx, ORBIT.ry, 0, orbitAngle(startS), orbitAngle(endS))
}

export function tracePolyline(
  ctx: CanvasRenderingContext2D,
  points: readonly SlugPoint[]
): void {
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y)
}

function strokeArc(
  ctx: CanvasRenderingContext2D,
  alpha: number,
  width: number,
  glowUnit: number,
  darkBlur: number,
  isDark: boolean
): void {
  ctx.save()
  if (isDark) {
    ctx.shadowColor = 'rgba(255, 255, 255, 0.85)'
    ctx.shadowBlur = glowUnit * darkBlur
  } else {
    // A narrow cool outline keeps the white core visible on pale backgrounds.
    ctx.strokeStyle = '#667282'
    ctx.globalAlpha = alpha * 0.56
    ctx.lineWidth = (width / 0.4) * 1.1
    ctx.shadowColor = 'rgba(30, 41, 59, 0.55)'
    ctx.shadowBlur = glowUnit * 1.38
    ctx.stroke()
    ctx.shadowBlur = 0
  }
  ctx.strokeStyle = '#ffffff'
  ctx.globalAlpha = alpha
  ctx.lineWidth = width
  ctx.stroke()
  ctx.restore()
}

function drawRunner(
  ctx: CanvasRenderingContext2D,
  runner: ArcRunnerState,
  palette: OrbitPalette,
  showArcs: boolean,
  glowUnit: number
): void {
  const color = palette[runner.colorKey]
  const surge = runner.surgeMs / SURGE_DURATION_MS
  // Slugs travel toward decreasing s, so the nose sits at the smaller s.
  const nose = runner.headS - runner.length / 2
  const tail = runner.headS + runner.length / 2

  // Wake: a fading streak along the rail behind the slug.
  const trail = TRAIL_LENGTH * runner.power
  const steps = 10
  // Butt caps so neighbouring segments do not overlap into darker beads.
  ctx.lineCap = 'butt'
  for (let i = 0; i < steps; i++) {
    const t = i / steps
    traceOrbit(ctx, tail + t * trail, tail + (t + 1 / steps) * trail)
    ctx.strokeStyle = rgba(color, 1)
    ctx.globalAlpha = (1 - t) ** 2 * 0.4
    ctx.lineWidth = (1 - t) * 3 + 0.5
    ctx.stroke()
  }
  ctx.lineCap = 'round'

  // A faint bloom on dark only; a light page needs no extra haze.
  const center = sampleOrbitLocal(runner.headS, 0)
  if (palette.isDark) {
    const radius = (runner.length * 0.55 + 8) * (1 + surge * 0.4)
    const bloom = ctx.createRadialGradient(
      center.x,
      center.y,
      0,
      center.x,
      center.y,
      radius
    )
    bloom.addColorStop(0, rgba(color, 0.6))
    bloom.addColorStop(1, rgba(color, 0))
    ctx.fillStyle = bloom
    ctx.globalAlpha = 0.16 * (1 + surge)
    ctx.beginPath()
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  // Slug: a beam in its theme color with a small white-hot nose.
  ctx.save()
  ctx.shadowColor = rgba(color, 1)
  ctx.shadowBlur = glowUnit * (5 + surge * 3)
  traceOrbit(ctx, nose, tail)
  ctx.strokeStyle = rgba(color, 1)
  ctx.globalAlpha = 0.95
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
  traceOrbit(ctx, nose, nose + runner.length * 0.18)
  ctx.strokeStyle = '#ffffff'
  ctx.globalAlpha = 1
  ctx.lineWidth = 1
  ctx.stroke()

  if (!showArcs || runner.arcs.length === 0) {
    return
  }

  // Arcs live in the slug's frame so they ride along with it.
  const ahead = sampleOrbitLocal(runner.headS - 1, 0)
  const behind = sampleOrbitLocal(runner.headS + 1, 0)
  const heading = Math.atan2(ahead.y - behind.y, ahead.x - behind.x)
  ctx.save()
  ctx.translate(center.x, center.y)
  ctx.rotate(heading)
  for (const arc of runner.arcs) {
    const life = arc.ageMs / arc.lifetimeMs
    const alpha = arc.flicker * (1 - life ** 3)
    ctx.beginPath()
    tracePolyline(ctx, arc.points)
    strokeArc(ctx, alpha * 0.9, 0.4, glowUnit, 2.5, palette.isDark)
    if (arc.branches.length > 0) {
      ctx.beginPath()
      for (const branch of arc.branches) tracePolyline(ctx, branch)
      strokeArc(ctx, alpha * 0.6, 0.28, glowUnit, 1.5, palette.isDark)
    }
  }
  ctx.restore()
}

export function renderOrbitLightning(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  dpr: number,
  runners: readonly ArcRunnerState[],
  palette: OrbitPalette,
  showArcs: boolean,
  drawInteraction?: (
    ctx: CanvasRenderingContext2D,
    isDark: boolean,
    dpr: number
  ) => void
): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, Math.round(width * dpr), Math.round(height * dpr))
  if (width <= 0 || height <= 0) return

  const { scale, offsetX, offsetY } = getOrbitSliceTransform(width, height)
  ctx.save()
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY)
  ctx.translate(ORBIT.cx, ORBIT.cy)
  ctx.rotate(ORBIT_ROTATION_RAD)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  // Light adds up on a dark stage; on a light page plain painting keeps contrast.
  ctx.globalCompositeOperation = palette.isDark ? 'lighter' : 'source-over'
  // shadowBlur is in device pixels and ignores the transform.
  const glowUnit = dpr * scale
  for (const runner of runners) {
    drawRunner(ctx, runner, palette, showArcs, glowUnit)
  }
  if (showArcs) drawInteraction?.(ctx, palette.isDark, dpr)
  ctx.restore()
}
