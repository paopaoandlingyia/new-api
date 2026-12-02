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
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { GroupStatusCard } from '../index'
import type { GroupStatusItem } from '../types'

afterEach(cleanup)

const group: GroupStatusItem = {
  group_name: 'cc-only',
  enabled: true,
  status: 'available',
  models: [],
}

it.each([
  [0.756, '75.6%'],
  [0, '0%'],
  [undefined, 'No data'],
] as const)(
  'displays the 24-hour cache read share for %s',
  (rate, expected) => {
    render(
      <GroupStatusCard
        group={{ ...group, cache_read_rate_24h: rate }}
        locale='en'
      />
    )
    expect(screen.getByText('Cached share of input tokens (24h)')).toBeVisible()
    expect(screen.getByText(expected)).toBeVisible()
  }
)
