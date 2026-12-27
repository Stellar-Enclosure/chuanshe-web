import {
  bridgeOk,
  buildStellarConsoleCatalogPages,
  resetTianquanSessionForTest,
  StellarApiError,
  WORKBENCH_PROTOCOL_VERSION,
  type AppCatalogUpdate,
  type RouteRequest,
  type WorkbenchHost,
  type WorkbenchPort,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chuansheApiClient } from '../features/shared/apiClient'
import {
  chuansheI18n,
  TIANSHU_LOCALE_CHANGE_EVENT,
  TIANSHU_LOCALE_STORAGE_KEY,
} from '../i18n'
import App from './App'
import { CHUANSHE_CONSOLE_GROUPS, CHUANSHE_CONSOLE_PAGES } from './pages'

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

const mockDomain = {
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
}

describe('chuanshe-web unified console app', () => {
  let observedUrls: string[] = []

  beforeEach(async () => {
    observedUrls = []
    resetTianquanSessionForTest()
    window.localStorage.clear()
    window.localStorage.setItem(TIANSHU_LOCALE_STORAGE_KEY, 'zh-CN')
    chuansheI18n.resetForTest()
    await chuansheI18n.setLocale('zh-CN')
    await chuansheI18n.ensureInitialized()
    window.history.replaceState({}, '', '/chuanshe/overview')

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      observedUrls.push(url)
      if (url.endsWith('/bff/auth/me')) {
        return new Response(
          JSON.stringify({
            success: true,
            code: 200,
            message: 'OK',
            data: {
              tenantId: 1,
              tenantCode: 'control',
              superAdmin: true,
              username: 'chuanshe-ops',
              displayName: '传舍消息管理员',
              subscribedApps: ['chuanshe'],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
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
            data: [mockDomain],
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
      if (url.includes('/templates')) {
        return new Response(
          JSON.stringify({
            success: true,
            code: 200,
            message: 'OK',
            data: {
              records: [
                {
                  id: 11,
                  tenantId: 1,
                  templateCode: 'ORDER_PAID_NOTICE',
                  nameZh: '订单支付成功通知',
                  nameEn: 'Order Paid Notice',
                  sourceType: 'BUSINESS',
                  recipientType: 'WORKFORCE',
                  channels: ['IN_APP', 'EMAIL'],
                  category: 'GENERAL',
                  severity: 'INFO',
                  subjectZh: '订单已支付',
                  subjectEn: 'Order paid',
                  bodyZh: '正文',
                  bodyEn: 'Body',
                  htmlZh: '',
                  htmlEn: '',
                  actionUrlTemplate: '',
                  status: 'ACTIVE',
                  createdAt: '2026-12-23T00:00:00Z',
                  updatedAt: '2026-12-23T00:00:00Z',
                },
              ],
              total: 1,
              pageNo: 1,
              pageSize: 50,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/overview')) {
        return new Response(
          JSON.stringify({ success: true, code: 200, message: 'OK', data: mockOverview }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/channels/status')) {
        return new Response(
          JSON.stringify({ success: true, code: 200, message: 'OK', data: mockChannelStatus }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response(
        JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: { records: [], total: 0, pageNo: 1, pageSize: 50 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    resetTianquanSessionForTest()
    window.localStorage.clear()
  })

  it('renders standalone overview charts and KPI metrics, toggles language, and overlays Tianshu runtime i18n', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: (): void => {},
      removeListener: (): void => {},
      addEventListener: (): void => {},
      removeEventListener: (): void => {},
      dispatchEvent: (): boolean => false,
    }))

    render(<App queryRetry={false} />)

    await waitFor(() => {
      expect(screen.getAllByTestId('chart-area').length).toBeGreaterThanOrEqual(2)
      expect(screen.getAllByTestId('chart-pie').length).toBeGreaterThanOrEqual(2)
      expect(screen.getByTestId('chart-bar')).toBeInTheDocument()
      expect(screen.getByText('消息累计投递')).toBeInTheDocument()
      expect(screen.getByText('短链累计点击 (PV)')).toBeInTheDocument()
      expect(screen.getByText('热门短链排行（Top 10）')).toBeInTheDocument()
      expect(window.location.pathname).toBe('/chuanshe/workbench')
    })

    // Switch between Messaging and Short-Link views in-place inside /workbench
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
        observedUrls.some(
          (u) =>
            u.includes('/tianshu/api/v1/tianshu/i18n/runtime/pages') &&
            u.includes('locale=zh-CN') &&
            u.includes('appCode=chuanshe'),
        ),
      ).toBe(true)
    })

    // Toggle language via header toggle button
    fireEvent.click(screen.getByTestId('chuanshe-lang-toggle'))

    await waitFor(() => {
      expect(
        observedUrls.some(
          (u) =>
            u.includes('/tianshu/api/v1/tianshu/i18n/runtime/pages') &&
            u.includes('locale=en-US') &&
            u.includes('appCode=chuanshe'),
        ),
      ).toBe(true)
      expect(screen.getByText('Chuanshe Live Center')).toBeInTheDocument()
      expect(screen.getByText('Total Deliveries')).toBeInTheDocument()
    })

    // Broadcast locale event switches back to zh-CN
    await act(async () => {
      window.dispatchEvent(new CustomEvent(TIANSHU_LOCALE_CHANGE_EVENT, { detail: 'zh-CN' }))
    })
    await waitFor(() => {
      expect(screen.getByText('消息累计投递')).toBeInTheDocument()
    })
  })

  it('structures catalog into ungrouped top dashboard plus two level-1 menus and navigates standalone routes', async () => {
    const zhCatalog = buildStellarConsoleCatalogPages(CHUANSHE_CONSOLE_PAGES, {
      isEn: false,
      groups: CHUANSHE_CONSOLE_GROUPS,
    })
    expect(zhCatalog[0]?.pageId).toBe('chuanshe.page.overview')
    expect(zhCatalog[0]?.groupKey).toBeUndefined()
    expect(zhCatalog[0]?.label).toBe('触达总览报表')
    const groupsZh = [...new Set(zhCatalog.filter((p) => p.groupLabel).map((p) => p.groupLabel))]
    expect(groupsZh).toEqual(['消息中心', '短链中心'])
    expect(zhCatalog.filter((p) => p.groupKey === 'messaging')).toHaveLength(3)
    expect(zhCatalog.filter((p) => p.groupKey === 'shortlink')).toHaveLength(2)
    expect(zhCatalog.some((p) => p.pattern === '/short-links/overview')).toBe(false)

    const enCatalog = buildStellarConsoleCatalogPages(CHUANSHE_CONSOLE_PAGES, {
      isEn: true,
      groups: CHUANSHE_CONSOLE_GROUPS,
    })
    const groupsEn = [...new Set(enCatalog.filter((p) => p.groupLabel).map((p) => p.groupLabel))]
    expect(groupsEn).toEqual(['Messaging', 'Short Links'])

    window.history.replaceState({}, '', '/chuanshe/short-links/domains')
    render(<App queryRetry={false} />)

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

  it('supports Wujie EmbeddedWorkbench catalog registration and onPresent route navigation across Chuanshe routes', async () => {
    let attachedPort: WorkbenchPort | undefined
    const catalogUpdates: AppCatalogUpdate[] = []
    const navRequests: RouteRequest[] = []

    const mockHost: WorkbenchHost = {
      attach: (port) => {
        attachedPort = port
        return bridgeOk()
      },
      reportCatalog: (update) => {
        catalogUpdates.push(update)
        return bridgeOk()
      },
      requestNavigation: (request) => {
        navRequests.push(request)
        return bridgeOk()
      },
    }

    render(<App workbenchHost={mockHost} queryRetry={false} />)

    await waitFor(() => {
      expect(attachedPort?.version).toBe(WORKBENCH_PROTOCOL_VERSION)
      const readyUpdate = catalogUpdates.find((u) => u.status === 'ready')
      expect(readyUpdate).toBeDefined()
      expect(readyUpdate?.pages.map((p) => p.pattern)).toEqual([
        '/workbench',
        '/templates',
        '/dispatches',
        '/sandbox',
        '/short-links',
        '/short-links/domains',
      ])
    })

    // Present /templates via WorkbenchPort
    let res = await act(async () =>
      attachedPort!.present({
        mode: 'show',
        navigationId: 1,
        tabKey: 'tab-templates',
        target: { path: '/templates', search: '' },
        signal: new AbortController().signal,
      }),
    )
    expect(res).toEqual({ ok: true })
    await waitFor(() => {
      expect(screen.getByText('ORDER_PAID_NOTICE')).toBeInTheDocument()
      expect(screen.getByText('订单支付成功通知')).toBeInTheDocument()
    })

    // Present /short-links/domains
    res = await act(async () =>
      attachedPort!.present({
        mode: 'show',
        navigationId: 2,
        tabKey: 'tab-domains',
        target: { path: '/short-links/domains', search: '' },
        signal: new AbortController().signal,
      }),
    )
    expect(res).toEqual({ ok: true })
    await waitFor(() => {
      expect(screen.getByText('https://go.acme.io')).toBeInTheDocument()
    })

    // Present legacy /short-links/overview -> redirects to /workbench?view=shortlink
    res = await act(async () =>
      attachedPort!.present({
        mode: 'show',
        navigationId: 3,
        tabKey: 'tab-sl-overview',
        target: { path: '/short-links/overview', search: '' },
        signal: new AbortController().signal,
      }),
    )
    expect(res).toEqual({ ok: true })
    await waitFor(() => {
      expect(screen.getByText('短链总数')).toBeInTheDocument()
    })

    // Present /workbench unified view and trigger in-app navigation forwarding to host
    res = await act(async () =>
      attachedPort!.present({
        mode: 'show',
        navigationId: 4,
        tabKey: 'tab-workbench',
        target: { path: '/workbench', search: '' },
        signal: new AbortController().signal,
      }),
    )
    expect(res).toEqual({ ok: true })
    await waitFor(() => {
      expect(screen.getByText('消息累计投递')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /查看全部/ }))
    await waitFor(() => {
      expect(navRequests.some((r) => r.target.path === '/short-links')).toBe(true)
    })

    // Unknown route returns NOT_FOUND
    const notFound = await act(async () =>
      attachedPort!.present({
        mode: 'show',
        navigationId: 5,
        tabKey: 'tab-missing',
        target: { path: '/unknown-route', search: '' },
        signal: new AbortController().signal,
      }),
    )
    expect(notFound).toEqual({ ok: false, code: 'NOT_FOUND' })

    // Close active tab returns to idle cleanly
    const closed = await act(async () =>
      attachedPort!.present({
        mode: 'close',
        navigationId: 6,
        tabKey: 'tab-workbench',
        guardRevision: 0,
        signal: new AbortController().signal,
      }),
    )
    expect(closed).toEqual({ ok: true })
  })

  it('unwraps standard envelopes and throws classified StellarApiError on failed responses', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          code: 200,
          data: { emailMode: 'SMTP', externalEmailConfigured: true },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    const unwrapped = await chuansheApiClient.get<{
      readonly emailMode: string
      readonly externalEmailConfigured: boolean
    }>('/channels/status', { emptyParam: '', days: 7 })
    expect(unwrapped).toEqual({ emailMode: 'SMTP', externalEmailConfigured: true })
    expect(fetchSpy).toHaveBeenLastCalledWith(
      '/chuanshe/api/v1/chuanshe/admin/channels/status?days=7',
      expect.objectContaining({
        method: 'GET',
        credentials: 'same-origin',
        headers: expect.objectContaining({ 'X-CSRF': '1' }),
      }),
    )

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          code: 403,
          errorCode: 'CHUANSHE_FORBIDDEN',
          message: '缺少短链域名管理权限',
          traceId: 'trace-cs-403',
          data: null,
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    await expect(chuansheApiClient.post('/short-link-domains', {})).rejects.toMatchObject({
      name: 'StellarApiError',
      status: 403,
      errorCode: 'CHUANSHE_FORBIDDEN',
      traceId: 'trace-cs-403',
      category: 'permission',
      message: '缺少短链域名管理权限',
    } satisfies Partial<StellarApiError>)
  })
})
