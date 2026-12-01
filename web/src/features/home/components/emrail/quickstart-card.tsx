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
import { CommandLineIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

type SnippetTab = 'claude-code' | 'anthropic' | 'count-tokens' | 'openai'

interface QuickstartCardProps {
  baseUrl: string
  sampleModel: string
}

function buildSnippets(
  baseUrl: string,
  model: string
): Record<SnippetTab, { filename: string; endpoint: string; code: string }> {
  return {
    'claude-code': {
      filename: 'shell',
      endpoint: 'ANTHROPIC_BASE_URL',
      code: [
        `export ANTHROPIC_BASE_URL="${baseUrl}"`,
        'export ANTHROPIC_AUTH_TOKEN="sk-your-api-key"',
        '',
        '# Launch Claude Code directly through this gateway',
        'claude',
      ].join('\n'),
    },
    anthropic: {
      filename: 'messages.sh',
      endpoint: 'POST /v1/messages',
      code: [
        `curl ${baseUrl}/v1/messages \\`,
        '  -H "x-api-key: $API_KEY" \\',
        '  -H "anthropic-version: 2023-06-01" \\',
        '  -H "content-type: application/json" \\',
        "  -d '{",
        `    "model": "${model}",`,
        '    "max_tokens": 1024,',
        '    "messages": [{"role": "user", "content": "Hello"}]',
        "  }'",
      ].join('\n'),
    },
    'count-tokens': {
      filename: 'count-tokens.sh',
      endpoint: 'POST /v1/messages/count_tokens',
      code: [
        `curl ${baseUrl}/v1/messages/count_tokens \\`,
        '  -H "x-api-key: $API_KEY" \\',
        '  -H "anthropic-version: 2023-06-01" \\',
        '  -H "content-type: application/json" \\',
        "  -d '{",
        `    "model": "${model}",`,
        '    "messages": [{"role": "user", "content": "Count exact input tokens"}]',
        "  }'",
      ].join('\n'),
    },
    openai: {
      filename: 'client.ts',
      endpoint: 'POST /v1/chat/completions',
      code: [
        "import OpenAI from 'openai'",
        '',
        'const client = new OpenAI({',
        `  baseURL: '${baseUrl}/v1',`,
        '  apiKey: process.env.API_KEY,',
        '})',
        '',
        'const res = await client.chat.completions.create({',
        `  model: '${model}',`,
        "  messages: [{ role: 'user', content: 'Hello' }],",
        '})',
      ].join('\n'),
    },
  }
}

export function QuickstartCard(props: QuickstartCardProps) {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<SnippetTab>('claude-code')

  const snippets = useMemo(
    () => buildSnippets(props.baseUrl, props.sampleModel),
    [props.baseUrl, props.sampleModel]
  )
  const current = snippets[activeTab]

  return (
    <div className='border-border/80 bg-card/95 relative overflow-hidden rounded-xl border shadow-lg shadow-black/[0.04] backdrop-blur-sm dark:shadow-black/30'>
      {/* Top precision rail accent */}
      <div
        aria-hidden='true'
        className='via-primary/70 h-[2px] w-full bg-gradient-to-r from-transparent to-transparent'
      />

      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as SnippetTab)}
        className='gap-0'
      >
        <div className='border-border/70 bg-muted/40 flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5'>
          <div className='flex items-center gap-2'>
            <HugeiconsIcon
              icon={CommandLineIcon}
              className='text-primary size-4 shrink-0'
              strokeWidth={2}
              aria-hidden='true'
            />
            <TabsList className='bg-background/80 border-border/60 h-7 border p-0.5'>
              <TabsTrigger value='claude-code' className='px-2.5 text-xs'>
                Claude Code
              </TabsTrigger>
              <TabsTrigger value='anthropic' className='px-2.5 text-xs'>
                Anthropic
              </TabsTrigger>
              <TabsTrigger value='count-tokens' className='px-2.5 text-xs'>
                count_tokens
              </TabsTrigger>
              <TabsTrigger value='openai' className='px-2.5 text-xs'>
                OpenAI
              </TabsTrigger>
            </TabsList>
          </div>
          <CopyButton
            value={current.code}
            variant='outline'
            size='sm'
            className='h-7 gap-1.5 px-2.5 text-xs'
            tooltip={t('Copy snippet')}
            successTooltip={t('Copied!')}
          >
            <span>{t('Copy')}</span>
          </CopyButton>
        </div>

        {(['claude-code', 'anthropic', 'count-tokens', 'openai'] as const).map(
          (tabKey) => (
            <TabsContent key={tabKey} value={tabKey} className='p-0'>
              <pre className='text-foreground/90 overflow-x-auto px-4 py-4 font-mono text-[12.5px] leading-6'>
                <code>{snippets[tabKey].code}</code>
              </pre>
            </TabsContent>
          )
        )}
      </Tabs>

      <div className='border-border/60 bg-muted/25 flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs'>
        <div className='flex items-center gap-2'>
          <span
            aria-hidden='true'
            className='bg-success inline-block size-1.5 rounded-full'
          />
          <span className='text-muted-foreground font-mono'>
            {current.endpoint}
          </span>
        </div>
        <div className='flex items-center gap-1.5'>
          <Badge variant='outline' className='h-5 font-mono text-[10px]'>
            SSE Stream
          </Badge>
          <Badge variant='outline' className='h-5 font-mono text-[10px]'>
            TLS 1.3
          </Badge>
        </div>
      </div>
    </div>
  )
}
