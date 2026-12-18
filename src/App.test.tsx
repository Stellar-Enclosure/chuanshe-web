import { AdminThemeProvider, I18nProvider } from '@stellar-enclosure/stellar-enclosure-web-shared'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import {
  bootstrapChuansheI18n,
  LOCALE_CHANGE_EVENT,
  LOCALE_STORAGE_KEY,
  resetTianshuRuntimeI18nCacheForTests,
} from './i18n/locale'

vi.mock('@ant-design/charts', () => ({
  Area: () => <div data-testid="chart-area" />,
  Pie: () => <div data-testid="chart-pie" />,
  Column: () => <div data-testid="chart-column" />,
  Bar: () => <div data-testid="chart-bar" />,
}))

const mockOverview = {
  totalTasks: 5,
  totalDeliveries: 12,
  deliveredCount: 8,
  sandboxedCount: 4,
  failedCount: 0,
  todayDeliveries: 6,
  activeTemplates: 7,
  unreadWorkforceInbox: 2,
  unreadConsumerInbox: 1,
  windowDays: 14,
  dailyTrends: [{ date: '2026-12-17', delivered: 8, sandboxed: 4, failed: 0 }],
  channelBreakdown: [
    { code: 'IN_APP', count: 8 },
    { code: 'SMS', count: 2 },
    { code: 'EMAIL', count: 2 },
  ],
  sourceBreakdown: [
    { code: 'AUTH_OTP', count: 4 },
    { code: 'ENTERPRISE', count: 8 },
  ],
  recipientTypeBreakdown: [
    { code: 'WORKFORCE', count: 8 },
    { code: 'CONSUMER', count: 4 },
  ],
  statusBreakdown: [
    { code: 'DELIVERED', count: 8 },
    { code: 'SANDBOXED', count: 4 },
  ],
}

const mockChannelStatus = {
  emailMode: 'SANDBOX',
  externalEmailConfigured: false,
  smsMode: 'SANDBOX',
  sseEnabled: true,
  mqEnabled: false,
  sandboxEmailSuffixes: ['.internal', 'example.com'],
}

describe('chuanshe-web App', () => {
  let observedUrls: string[] = []

  beforeEach(() => {
    observedUrls = []
    window.localStorage.clear()
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'zh-CN')
    resetTianshuRuntimeI18nCacheForTests()
    bootstrapChuansheI18n()
    window.history.replaceState({}, '', '/chuanshe/overview')
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      observedUrls.push(url)
      if (url.includes('/tianshu/api/v1/tianshu/i18n/runtime/pages')) {
        const isEnReq = url.includes('locale=en-US')
        return new Response(
          JSON.stringify({
            success: true,
            code: 200,
            message: 'OK',
            data: {
              locale: isEnReq ? 'en-US' : 'zh-CN',
              defaultLocale: 'zh-CN',
              pages: {
                'chuanshe.common': isEnReq
                  ? { platformTitle: 'Chuanshe Live Center' }
                  : { platformTitle: '传舍消息中心' },
              },
              elements: isEnReq
                ? { platformTitle: 'Chuanshe Live Center' }
                : { platformTitle: '传舍消息中心' },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/overview')) {
        return new Response(JSON.stringify({ success: true, code: 200, message: 'OK', data: mockOverview }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/channels/status')) {
        return new Response(JSON.stringify({ success: true, code: 200, message: 'OK', data: mockChannelStatus }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response(
        JSON.stringify({ success: true, code: 200, message: 'OK', data: { records: [], total: 0, pageNo: 1, pageSize: 20 } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    window.localStorage.clear()
  })

  it('renders message overview charts and KPI metrics cleanly, syncs stellar:locale-change, and overlays Tianshu runtime i18n', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <I18nProvider>
        <AdminThemeProvider>
          <QueryClientProvider client={qc}>
            <App />
          </QueryClientProvider>
        </AdminThemeProvider>
      </I18nProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('chart-area')).toBeInTheDocument()
      expect(screen.getByTestId('chart-pie')).toBeInTheDocument()
      expect(screen.getByTestId('chart-column')).toBeInTheDocument()
      expect(screen.getByTestId('chart-bar')).toBeInTheDocument()
    })

    await waitFor(() => {
      expect(
        observedUrls.some((u) =>
          u.includes('/tianshu/api/v1/tianshu/i18n/runtime/pages?pageCodes=common,chuanshe.common&locale=zh-CN&appCode=chuanshe'),
        ),
      ).toBe(true)
    })

    await act(async () => {
      window.dispatchEvent(new CustomEvent(LOCALE_CHANGE_EVENT, { detail: 'en-US' }))
    })

    await waitFor(() => {
      expect(
        observedUrls.some((u) =>
          u.includes('/tianshu/api/v1/tianshu/i18n/runtime/pages?pageCodes=common,chuanshe.common&locale=en-US&appCode=chuanshe'),
        ),
      ).toBe(true)
      expect(screen.getByText('Chuanshe Live Center')).toBeInTheDocument()
    })
  })
})
