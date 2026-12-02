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
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import { STATUS_QUERY_KEY } from '@/lib/status-query'

import { EmrailBackdrop } from '../components/emrail/emrail-backdrop'
import { EmrailHero } from '../components/emrail/emrail-hero'
import {
  AURA_REACH,
  BACKDROP_VIEWBOX,
  MAX_ARC_LIFETIME_MS,
  ORBIT,
  ORBIT_PERIMETER,
  createArcRunners,
  getOrbitSliceTransform,
  sampleOrbitLocal,
  stepArcRunners,
} from '../components/emrail/orbit-lightning'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('aligns the lightning canvas coordinate space with the visible SVG orbit', () => {
  const { container } = render(<EmrailBackdrop />)
  const orbit = container.querySelector('#emrail-orbit')
  const canvas = container.querySelector('canvas[data-emrail-lightning]')

  expect(orbit).toBeInTheDocument()
  expect(canvas).toBeInTheDocument()
  expect(orbit?.getAttribute('cx')).toBe(String(ORBIT.cx))
  expect(orbit?.getAttribute('cy')).toBe(String(ORBIT.cy))
  expect(orbit?.getAttribute('rx')).toBe(String(ORBIT.rx))
  expect(orbit?.getAttribute('ry')).toBe(String(ORBIT.ry))

  // Verify xMidYMid slice projection matches SVG cover behavior on wide and tall screens
  const wide = getOrbitSliceTransform(1920, 640)
  expect(wide.scale).toBeCloseTo(1920 / BACKDROP_VIEWBOX.width, 6)
  expect(wide.offsetX).toBeCloseTo(0, 6)
  expect(wide.offsetY).toBeCloseTo(
    (640 - BACKDROP_VIEWBOX.height * wide.scale) / 2,
    6
  )

  const tall = getOrbitSliceTransform(800, 640)
  expect(tall.scale).toBeCloseTo(1, 6)
  expect(tall.offsetX).toBeCloseTo((800 - BACKDROP_VIEWBOX.width) / 2, 6)
  expect(tall.offsetY).toBeCloseTo(0, 6)

  // Points sampled at zero radial offset must lie directly on the ellipse
  for (const fraction of [0, 0.25, 0.5, 0.75]) {
    const pt = sampleOrbitLocal(fraction * ORBIT_PERIMETER, 0)
    const ellipseEq = (pt.x / ORBIT.rx) ** 2 + (pt.y / ORBIT.ry) ** 2
    expect(ellipseEq).toBeCloseTo(1, 3)
  }
})

function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

it.each([1, 42, 9001])(
  'keeps the crackle sparse and close to the slug body (seed %s)',
  (seed) => {
    const random = seededRandom(seed)
    const runners = createArcRunners(random)
    const frames = 600
    const crackling = runners.map(() => 0)
    for (let frame = 0; frame < frames; frame++) {
      for (const [index, runner] of runners.entries()) {
        if (runner.arcs.length > 0) crackling[index]++
        expect(runner.arcs.length).toBeLessThanOrEqual(
          runner.surgeMs > 0 ? 6 : 4
        )
        for (const arc of runner.arcs) {
          for (const point of [arc.points, ...arc.branches].flat()) {
            expect(Math.abs(point.x)).toBeLessThanOrEqual(
              runner.length / 2 + AURA_REACH
            )
            expect(Math.abs(point.y)).toBeLessThanOrEqual(AURA_REACH + 4)
          }
        }
      }
      stepArcRunners(runners, [8, 16, 64][frame % 3], random)
    }
    for (const count of crackling) {
      expect(count / frames).toBeGreaterThan(0.6)
    }
  }
)

it('replaces every arc quickly so the aura flickers instead of drifting', () => {
  const random = seededRandom(7)
  const runners = createArcRunners(random)
  const firstArcs = runners.map((runner) => [...runner.arcs])
  for (let elapsed = 0; elapsed <= MAX_ARC_LIFETIME_MS; elapsed += 16) {
    stepArcRunners(runners, 16, random)
  }
  for (const [index, runner] of runners.entries()) {
    expect(runner.arcs.some((arc) => firstArcs[index].includes(arc))).toBe(
      false
    )
  }
})

it('fires a surge burst on each slug within a few seconds', () => {
  const random = seededRandom(3)
  const runners = createArcRunners(random)
  const surged = new Set<number>()
  for (let elapsed = 0; elapsed < 6000; elapsed += 16) {
    stepArcRunners(runners, 16, random)
    runners.forEach((runner, index) => {
      if (runner.surgeMs > 0) surged.add(index)
    })
  }
  expect(surged.size).toBe(runners.length)
})

it('skips the animation loop when prefers-reduced-motion is enabled', () => {
  const rafSpy = vi.spyOn(window, 'requestAnimationFrame')
  const matchMediaMock = vi.fn().mockImplementation((query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)',
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
  vi.stubGlobal('matchMedia', matchMediaMock)

  const fakeCtx = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    fillRect: vi.fn(),
    getImageData: vi.fn(() => ({ data: [0, 0, 0, 255] })),
  } as unknown as CanvasRenderingContext2D

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx)

  render(<EmrailBackdrop />)
  expect(rafSpy).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})

function renderHome(isAuthenticated: boolean, serverAddress: string) {
  const client = new QueryClient()
  client.setQueryData(STATUS_QUERY_KEY, { server_address: serverAddress })
  const router = createRouter({
    history: createMemoryHistory(),
    routeTree: createRootRoute({
      component: () => <EmrailHero isAuthenticated={isAuthenticated} />,
    }),
  })
  return render(
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
    </QueryClientProvider>
  )
}

it('lets visitors copy the configured API address and reach sign-up or pricing', async () => {
  const user = userEvent.setup()
  renderHome(false, 'https://gateway.example/')

  expect(
    await screen.findByRole('link', { name: 'Start Building' })
  ).toHaveAttribute('href', '/sign-up')
  expect(screen.getByRole('link', { name: 'Model Pricing' })).toHaveAttribute(
    'href',
    '/pricing'
  )
  expect(screen.getByText('https://gateway.example')).toBeVisible()
  expect(screen.queryByText(/Claude.*OpenAI.*Gemini/i)).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Copy URL' }))
  expect(await navigator.clipboard.readText()).toBe('https://gateway.example')
})

it('opens the console for a signed-in user and uses the site origin without a configured address', async () => {
  renderHome(true, '')

  expect(
    await screen.findByRole('link', { name: 'Open Console' })
  ).toHaveAttribute('href', '/dashboard')
  expect(screen.getByText(window.location.origin)).toBeVisible()
})

it('keeps keyboard focus on the homepage actions when the decorative backdrop is present', async () => {
  const user = userEvent.setup()
  renderHome(false, 'https://gateway.example')
  const copyAddress = await screen.findByRole('button', { name: 'Copy URL' })

  await user.tab()
  expect(copyAddress).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('link', { name: 'Start Building' })).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('link', { name: 'Model Pricing' })).toHaveFocus()
})
