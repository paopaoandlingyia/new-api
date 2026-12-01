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
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'

import { QuickstartCard } from '../components/emrail/quickstart-card'

describe('QuickstartCard', () => {
  test('switches snippets and interpolates live gateway baseUrl and model', async () => {
    const user = userEvent.setup()

    render(
      <TooltipProvider>
        <QuickstartCard
          baseUrl='https://emrail.cc'
          sampleModel='claude-opus-4-6'
        />
      </TooltipProvider>
    )

    expect(
      screen.getByText(/curl https:\/\/emrail\.cc\/v1\/messages/)
    ).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Claude Code' }))
    expect(
      screen.getByText(/export ANTHROPIC_BASE_URL="https:\/\/emrail\.cc"/)
    ).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'count_tokens' }))
    expect(
      screen.getByText(/https:\/\/emrail\.cc\/v1\/messages\/count_tokens/)
    ).toBeInTheDocument()
    expect(screen.getByText(/"model": "claude-opus-4-6"/)).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'OpenAI' }))
    expect(
      screen.getByText(/baseURL: 'https:\/\/emrail\.cc\/v1'/)
    ).toBeInTheDocument()
  })
})
