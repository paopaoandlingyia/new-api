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
import { expect, it } from 'vitest'

import { OAuthProviders } from '../oauth-providers'

it.each([
  'https://accounts.google.com/o/oauth2/v2/auth',
  'https://accounts.google.com/o/oauth2/auth?prompt=select_account',
])('shows a decorative Google mark for the Google endpoint %s', (endpoint) => {
  render(
    <OAuthProviders
      status={{
        oidc_enabled: true,
        oidc_authorization_endpoint: endpoint,
        oidc_display_name: 'Google',
      }}
    />
  )

  const button = screen.getByRole('button', { name: 'Continue with Google' })
  expect(button.querySelector('img[alt=""]')).toBeVisible()
})

it.each([
  'https://accounts.google.com.example.com/o/oauth2/v2/auth',
  'http://accounts.google.com/o/oauth2/v2/auth',
  'https://accounts.google.com/other',
  undefined,
])('keeps the OIDC button unbranded for endpoint %s', (endpoint) => {
  render(
    <OAuthProviders
      status={{
        oidc_enabled: true,
        oidc_authorization_endpoint: endpoint,
        oidc_display_name: 'Google',
      }}
    />
  )

  const button = screen.getByRole('button', { name: 'Continue with Google' })
  expect(button.querySelector('img')).not.toBeInTheDocument()
})

it('keeps both branded buttons keyboard accessible with their visible labels', async () => {
  const user = userEvent.setup()
  render(
    <OAuthProviders
      status={{
        oidc_enabled: true,
        oidc_authorization_endpoint:
          'https://accounts.google.com/o/oauth2/v2/auth',
        oidc_display_name: 'Google',
        linuxdo_oauth: true,
      }}
    />
  )

  const google = screen.getByRole('button', { name: 'Continue with Google' })
  const linuxdo = screen.getByRole('button', { name: 'Continue with LinuxDO' })

  await user.tab()
  expect(google).toHaveFocus()
  await user.tab()
  expect(linuxdo).toHaveFocus()
})
