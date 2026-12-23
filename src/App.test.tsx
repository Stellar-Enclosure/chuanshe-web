import { AdminThemeProvider, I18nProvider } from '@stellar-enclosure/stellar-enclosure-web-shared'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { buildChuansheCatalogPages } from './workbench/routes'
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
      if (url.includes('/short-link-domains')) {
        return new Response(
          JSON.stringify({
            success: true,
            code: 200,
            message: 'OK',
            data: [
              {
                id: '1',
                tenantId: 1,
                domainHost: 'go.acme.io',
                scope: 'TENANT',
                defaultDomain: true,
                scheme: 'https',
                baseUrl: 'https://go.acme.io',
                cnameTarget: 'shortlink.stellar.test',
                txtRecordHost: '_chuanshe-verify.go.acme.io',
                txtRecordValue: 'cs-verify-123',
                verifyStatus: 'VERIFIED',
                status: 'ACTIVE',
                indexRedirectUrl: 'https://www.acme.io/',
                notFoundRedirectUrl: '',
                allowedTargetHosts: ['*.acme.io'],
                remark: 'Acme short domain',
                activeLinkCount: 2,
                createdBy: 'admin',
                createdAt: '2026-12-23T00:00:00Z',
                updatedAt: '2026-12-23T00:00:00Z',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/short-links/overview')) {
        return new Response(
          JSON.stringify({
            success: true,
            code: 200,
            message: 'OK',
            data: {
              totalLinks: 2,
              activeLinks: 2,
              activeDomains: 1,
              totalPv: 120,
              totalUv: 85,
              todayPv: 18,
              todayUv: 14,
              windowDays: 14,
              dailyTrends: [{ date: '2026-12-23', pv: 18, uv: 14 }],
              domainBreakdown: [{ code: 'go.acme.io', count: 120 }],
              deviceBreakdown: [{ code: 'MOBILE', count: 90 }],
              refererBreakdown: [{ code: 'direct', count: 120 }],
              topLinks: [],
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
        JSON.stringify({ success: true, code: 200, message: 'OK', data: { records: [], total: 0, pageNo: 1, pageSize: 50 } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    })
  })

  afterEach(() => {
    cleanup()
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
      expect(screen.getAllByTestId('chart-area').length).toBeGreaterThanOrEqual(2)
      expect(screen.getAllByTestId('chart-pie').length).toBeGreaterThanOrEqual(2)
      expect(screen.getByTestId('chart-bar')).toBeInTheDocument()
      expect(screen.getByText('消息累计投递')).toBeInTheDocument()
      expect(screen.getByText('短链累计点击 (PV)')).toBeInTheDocument()
      expect(screen.getByText('热门短链排行（Top 10）')).toBeInTheDocument()
    })

    // Switch between Messaging and Short-Link views in-place inside /workbench without opening a new route
    fireEvent.click(screen.getByText('短链报表'))
    await waitFor(() => {
      expect(screen.getByText('短链总数')).toBeInTheDocument()
      expect(window.location.pathname).toBe('/chuanshe/workbench')
    })

    fireEvent.click(screen.getByText('全链路总览'))
    await waitFor(() => {
      expect(screen.getByText('消息累计投递')).toBeInTheDocument()
      expect(screen.getByText('短链累计点击 (PV)')).toBeInTheDocument()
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

  it('structures catalog into ungrouped top dashboard plus two level-1 menus (messaging + shortlink) without separate report tab', async () => {
    const zhCatalog = buildChuansheCatalogPages(false)
    expect(zhCatalog[0]?.pageId).toBe('chuanshe.page.overview')
    expect(zhCatalog[0]?.groupKey).toBeUndefined()
    expect(zhCatalog[0]?.label).toBe('触达总览报表')
    const groupsZh = [...new Set(zhCatalog.filter((p) => p.groupLabel).map((p) => p.groupLabel))]
    expect(groupsZh).toEqual(['消息中心', '短链中心'])
    expect(zhCatalog.filter((p) => p.groupKey === 'messaging')).toHaveLength(3)
    expect(zhCatalog.filter((p) => p.groupKey === 'shortlink')).toHaveLength(2)
    expect(zhCatalog.some((p) => p.pattern === '/short-links/overview')).toBe(false)

    const enCatalog = buildChuansheCatalogPages(true)
    const groupsEn = [...new Set(enCatalog.filter((p) => p.groupLabel).map((p) => p.groupLabel))]
    expect(groupsEn).toEqual(['Messaging', 'Short Links'])

    window.history.replaceState({}, '', '/chuanshe/short-links/domains')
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
      expect(screen.getByText('https://go.acme.io')).toBeInTheDocument()
    })

    const openNavBtn = screen.queryByRole('button', { name: '打开导航' })
    if (openNavBtn) {
      fireEvent.click(openNavBtn)
    }

    await waitFor(() => {
      expect(screen.getByText('消息中心')).toBeInTheDocument()
      expect(screen.getByText('短链中心')).toBeInTheDocument()
    })
  })
})
