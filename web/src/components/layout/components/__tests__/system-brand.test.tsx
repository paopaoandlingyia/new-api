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
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'

import { SidebarProvider } from '@/components/ui/sidebar'
import { STATUS_QUERY_KEY } from '@/lib/status-query'

import { SystemBrand } from '../system-brand'

test('shows the configured name without a release label in the sidebar brand', () => {
  const client = new QueryClient()
  client.setQueryData(STATUS_QUERY_KEY, {
    system_name: 'EmRail',
    version: 'v1.0.0-rc.52',
  })

  render(
    <QueryClientProvider client={client}>
      <SidebarProvider>
        <SystemBrand />
      </SidebarProvider>
    </QueryClientProvider>
  )

  expect(within(screen.getByRole('listitem')).getByText('EmRail')).toBeVisible()
  expect(screen.queryByText('v1.0.0-rc.52')).not.toBeInTheDocument()
})
