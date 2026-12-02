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
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { useSystemConfigStore } from '@/stores/system-config-store'

import { AuthLayout } from '../auth-layout'

afterEach(() => {
  cleanup()
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  localStorage.removeItem('system-config-storage')
})

async function renderBrand(logo: string) {
  const store = useSystemConfigStore.getState()
  store.setConfig({ logo, systemName: 'EmRail' })
  store.setLoadedLogoUrl(logo)
  store.setLoading(false)
  const router = createRouter({
    history: createMemoryHistory(),
    routeTree: createRootRoute({
      component: () => <AuthLayout>{null}</AuthLayout>,
    }),
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return screen.findByRole('link', { name: /EmRail/ })
}

it('shows the EmRail mark for the default login logo', async () => {
  const brand = await renderBrand('/logo.png')

  expect(brand.querySelector('svg')).toBeInTheDocument()
  expect(within(brand).queryByRole('img')).not.toBeInTheDocument()
})

it('shows the configured image for a custom login logo', async () => {
  const brand = await renderBrand('/custom-brand.png')

  expect(within(brand).getByRole('img')).toHaveAttribute(
    'src',
    '/custom-brand.png'
  )
})
