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
  Activity01Icon,
  CodeIcon,
  FlashIcon,
  Layers01Icon,
  ServerStack01Icon,
  Shield01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { useTranslation } from 'react-i18next'

interface CapabilityItem {
  icon: IconSvgElement
  eyebrow: string
  title: string
  description: string
}

const CAPABILITIES: CapabilityItem[] = [
  {
    icon: FlashIcon,
    eyebrow: 'CLAUDE CODE',
    title: 'Dedicated Claude Code & Compatible Routes',
    description:
      'Separate routing groups tailored for official Claude Code sessions and general Anthropic Messages clients with clear access boundaries.',
  },
  {
    icon: CodeIcon,
    eyebrow: 'COUNT TOKENS',
    title: 'Native /v1/messages/count_tokens',
    description:
      'Forwards token counting requests directly to supporting upstreams so Claude Code context budgeting uses real upstream counts.',
  },
  {
    icon: Shield01Icon,
    eyebrow: 'TRANSPARENT BILLING',
    title: 'Exact Token & Prompt Cache Accounting',
    description:
      'Every request records prompt, completion, cache creation, and cache read usage with clear per-group multipliers in your console logs.',
  },
  {
    icon: ServerStack01Icon,
    eyebrow: 'HIGH AVAILABILITY',
    title: 'Zero-Downtime Rolling Releases',
    description:
      'Dual-node upstream draining keeps active streaming responses running cleanly while updates roll across gateway instances.',
  },
  {
    icon: Activity01Icon,
    eyebrow: 'OBSERVABILITY',
    title: 'Real-Time Group Availability Status',
    description:
      'Inspect live availability by route group and model before deploying, backed by automated upstream health signals.',
  },
  {
    icon: Layers01Icon,
    eyebrow: 'MULTI-PROTOCOL',
    title: 'Drop-In SDK & Client Compatibility',
    description:
      'Point Claude Code, Cursor, Cherry Studio, or official Anthropic and OpenAI SDKs at one base URL with one API key.',
  },
]

export function EmrailCapabilities() {
  const { t } = useTranslation()

  return (
    <section className='mx-auto max-w-6xl px-4 py-18 sm:px-6 md:py-24'>
      <div className='max-w-2xl'>
        <p className='text-primary font-mono text-xs font-medium tracking-wider uppercase'>
          {t('Engineered for Reliability')}
        </p>
        <h2 className='text-foreground mt-2 text-2xl font-semibold tracking-tight sm:text-3xl'>
          {t('Built for developers who care what happens on the wire')}
        </h2>
        <p className='text-muted-foreground mt-3 text-sm leading-relaxed sm:text-base'>
          {t(
            'Predictable protocol fidelity, isolated route groups, and clear usage visibility across every call.'
          )}
        </p>
      </div>

      <div className='mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {CAPABILITIES.map((item) => (
          <div
            key={item.title}
            className='border-border/80 bg-card/80 hover:border-primary/40 group relative flex flex-col rounded-xl border p-5 transition-colors duration-200'
          >
            <div className='flex items-center justify-between gap-3'>
              <div className='bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg'>
                <HugeiconsIcon
                  icon={item.icon}
                  className='size-4.5'
                  strokeWidth={2}
                  aria-hidden='true'
                />
              </div>
              <span className='text-muted-foreground/70 font-mono text-[10px] tracking-wider uppercase'>
                {item.eyebrow}
              </span>
            </div>
            <h3 className='text-foreground mt-4 text-[15px] font-semibold tracking-tight'>
              {t(item.title)}
            </h3>
            <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>
              {t(item.description)}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
