import {
  DashboardLoading,
  EmbeddedWorkbench,
  useEmbeddedWorkbench,
  type AppCatalogStatus,
  type BridgeResult,
  type Presentation,
  type RouteTarget,
  type WorkbenchHost,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { App as AntdApp, Button, ConfigProvider, Result, Spin } from 'antd'
import enUS from 'antd/locale/en_US'
import zhCN from 'antd/locale/zh_CN'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  createBrowserRouter,
  createMemoryRouter,
  Navigate,
  RouterProvider,
  useLocation,
} from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { useChuansheLocale } from './i18n/locale'
import { ChuansheLayout } from './layouts/ChuansheLayout'
import { DispatchesPage } from './pages/DispatchesPage'
import { SandboxPage } from './pages/SandboxPage'
import { ShortLinkDomainsPage } from './pages/ShortLinkDomainsPage'
import { ShortLinksPage } from './pages/ShortLinksPage'
import { TemplatesPage } from './pages/TemplatesPage'
import { buildChuansheCatalogPages, matchChuansheRoute } from './workbench/routes'

const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((mod) => ({ default: mod.OverviewPage })),
)

const configuredBase: string = import.meta.env.VITE_BASE_PATH ?? import.meta.env.BASE_URL ?? '/chuanshe/'
const basePath = configuredBase === '/' ? '/' : configuredBase.replace(/\/?$/, '/')

const isDashboardPath = (pathname: string): boolean => {
  const normalized = pathname.replace(/\/+$/, '') || '/'
  return (
    normalized === '/' ||
    normalized === '/workbench' ||
    normalized === '/dashboard' ||
    normalized === '/overview' ||
    normalized === '/short-links/overview'
  )
}

function RequireChuansheAuth({ children }: { readonly children: ReactNode }) {
  const { loading, authorized, error, login } = useAuth()
  const { isEn } = useChuansheLocale()
  const { pathname } = useLocation()

  if (loading) {
    const description = isEn ? 'Verifying session...' : '正在验证会话'
    if (isDashboardPath(pathname)) {
      return (
        <div style={{ width: '100%', height: '100%', padding: 12, boxSizing: 'border-box', overflowY: 'auto' }}>
          <DashboardLoading
            loading
            description={description}
            kpiCount={6}
            chartColumns={[15, 9]}
            tableColumns={[12, 12]}
          />
        </div>
      )
    }
    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          flex: '1 1 0%',
          width: '100%',
          height: '100%',
          minHeight: 320,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          boxSizing: 'border-box',
        }}
      >
        <Spin size="large" description={description} />
      </div>
    )
  }
  if (!authorized) {
    return (
      <Result
        status="info"
        title={isEn ? 'Chuanshe Message Center' : '传舍消息中心'}
        subTitle={error || (isEn ? 'Please sign in via Portal first' : '请先通过星垣门户登录')}
        extra={
          <Button type="primary" onClick={login}>
            {isEn ? 'Go to Portal' : '前往门户登录'}
          </Button>
        }
      />
    )
  }
  return <>{children}</>
}

const dashboardFallback = (
  <DashboardLoading
    loading
    kpiCount={6}
    chartColumns={[15, 9]}
    tableColumns={[12, 12]}
  />
)

const businessRoutes = [
  {
    path: 'workbench',
    element: (
      <Suspense fallback={dashboardFallback}>
        <OverviewPage />
      </Suspense>
    ),
  },
  { path: 'overview', element: <Navigate to="/workbench" replace /> },
  { path: 'templates', element: <TemplatesPage /> },
  { path: 'dispatches', element: <DispatchesPage /> },
  { path: 'sandbox', element: <SandboxPage /> },
  { path: 'short-links/overview', element: <Navigate to="/workbench?view=shortlink" replace /> },
  { path: 'short-links', element: <ShortLinksPage /> },
  { path: 'short-links/domains', element: <ShortLinkDomainsPage /> },
]

type NavRequestFn = (
  mode: 'push' | 'replace',
  target: { readonly path: string; readonly search?: string },
) => BridgeResult

function WorkbenchNavigationForwarder({
  navRef,
}: {
  readonly navRef: { current: NavRequestFn | null }
}) {
  const { requestNavigation } = useEmbeddedWorkbench()
  useEffect(() => {
    navRef.current = requestNavigation
    return () => {
      if (navRef.current === requestNavigation) navRef.current = null
    }
  }, [navRef, requestNavigation])
  return null
}

function ChuansheWorkbenchBridge({
  workbenchHost,
  onPresent,
  navRef,
  children,
}: {
  readonly workbenchHost: WorkbenchHost
  readonly onPresent: (
    p: Presentation,
    authed: boolean,
    canAccessPage: (pageId: string) => boolean,
  ) => Promise<BridgeResult> | BridgeResult
  readonly navRef: { current: NavRequestFn | null }
  readonly children: ReactNode
}) {
  const { loading, authorized, error, canAccessPage } = useAuth()
  const { isEn } = useChuansheLocale()

  const status: AppCatalogStatus = loading
    ? 'authorizing'
    : error
      ? 'failed'
      : authorized
        ? 'ready'
        : 'denied'

  const pages = useMemo(
    () => (status === 'ready' ? buildChuansheCatalogPages(isEn, canAccessPage) : []),
    [canAccessPage, isEn, status],
  )
  const handlePresent = useCallback(
    (p: Presentation) => onPresent(p, authorized, canAccessPage),
    [authorized, canAccessPage, onPresent],
  )

  return (
    <EmbeddedWorkbench host={workbenchHost} status={status} pages={pages} onPresent={handlePresent}>
      <WorkbenchNavigationForwarder navRef={navRef} />
      {children}
    </EmbeddedWorkbench>
  )
}

export default function App() {
  const { isEn } = useChuansheLocale()
  const [router, setRouter] = useState<
    ReturnType<typeof createBrowserRouter> | ReturnType<typeof createMemoryRouter> | null
  >(null)
  const hostNavDepthRef = useRef(0)
  const lastHostUrlRef = useRef('/__workbench/idle')
  const activeTabKeyRef = useRef<string | undefined>(undefined)
  const navRef = useRef<NavRequestFn | null>(null)

  useEffect(() => {
    let currentRouter: ReturnType<typeof createBrowserRouter> | ReturnType<typeof createMemoryRouter> | undefined
    let unsubscribe: (() => void) | undefined
    let active = true

    queueMicrotask(() => {
      if (!active) return
      const workbenchHost = window.$wujie?.props?.workbenchHost
      if (!workbenchHost) {
        const curPath = window.location.pathname
        const trimmed = basePath === '/' ? '' : basePath.replace(/\/$/, '')
        const effBase =
          trimmed && curPath.startsWith(trimmed)
            ? trimmed
            : curPath === '/chuanshe' || curPath.startsWith('/chuanshe/')
              ? '/chuanshe'
              : '/'
        currentRouter = createBrowserRouter(
          [
            {
              path: '/',
              element: (
                <AuthProvider>
                  <RequireChuansheAuth>
                    <ChuansheLayout />
                  </RequireChuansheAuth>
                </AuthProvider>
              ),
              children: [
                { index: true, element: <Navigate to="/workbench" replace /> },
                ...businessRoutes,
                { path: '*', element: <Navigate to="/workbench" replace /> },
              ],
            },
          ],
          { basename: effBase },
        )
        setRouter(currentRouter)
        return
      }

      const navigateFromHost = async (nextUrl: string) => {
        if (!currentRouter) return
        lastHostUrlRef.current = nextUrl
        hostNavDepthRef.current += 1
        try {
          await currentRouter.navigate(nextUrl, { replace: true })
        } finally {
          hostNavDepthRef.current = Math.max(0, hostNavDepthRef.current - 1)
        }
      }

      const memRouter = createMemoryRouter(
        [
          {
            path: '/',
            element: (
              <AuthProvider>
                <ChuansheWorkbenchBridge
                  workbenchHost={workbenchHost}
                  navRef={navRef}
                  onPresent={async (presentation, authed, canAccessPage): Promise<BridgeResult> => {
                    if (presentation.signal.aborted) return { ok: false, code: 'SUPERSEDED' }
                    if (presentation.mode === 'suspend') return { ok: true }
                    if (presentation.mode === 'close') {
                      if (activeTabKeyRef.current === presentation.tabKey) {
                        activeTabKeyRef.current = undefined
                        await navigateFromHost('/__workbench/idle')
                      }
                      return { ok: true }
                    }
                    const rawPath = presentation.target.path
                    const isLegacyShortLinkOverview = rawPath === '/short-links/overview'
                    const canonical =
                      !rawPath ||
                      rawPath === '/' ||
                      rawPath === '/overview' ||
                      rawPath === '/workbench' ||
                      isLegacyShortLinkOverview
                        ? '/workbench'
                        : rawPath
                    const matched = matchChuansheRoute(canonical)
                    if (!matched) return { ok: false, code: 'NOT_FOUND' }
                    if (!authed || !canAccessPage(matched.pageId)) return { ok: false, code: 'DENIED' }
                    activeTabKeyRef.current = presentation.tabKey
                    const effectiveSearch =
                      isLegacyShortLinkOverview && !presentation.target.search
                        ? '?view=shortlink'
                        : presentation.target.search
                    await navigateFromHost(`${matched.pattern}${effectiveSearch}`)
                    return { ok: true }
                  }}
                >
                  <RequireChuansheAuth>
                    <ChuansheLayout />
                  </RequireChuansheAuth>
                </ChuansheWorkbenchBridge>
              </AuthProvider>
            ),
            children: [
              { path: '__workbench/idle', element: null },
              ...businessRoutes,
            ],
          },
        ],
        { initialEntries: ['/__workbench/idle'] },
      )

      unsubscribe = memRouter.subscribe((state) => {
        if (hostNavDepthRef.current > 0) return
        if (state.location.pathname === '/__workbench/idle') return
        if (!matchChuansheRoute(state.location.pathname)) return
        const mode = state.historyAction === 'REPLACE' ? 'replace' : 'push'
        const target: RouteTarget = { path: state.location.pathname, search: state.location.search }
        hostNavDepthRef.current += 1
        void memRouter.navigate(lastHostUrlRef.current, { replace: true }).finally(() => {
          hostNavDepthRef.current = Math.max(0, hostNavDepthRef.current - 1)
          navRef.current?.(mode, target)
        })
      })

      currentRouter = memRouter
      setRouter(memRouter)
    })

    return () => {
      active = false
      unsubscribe?.()
      currentRouter?.dispose()
    }
  }, [])

  if (!router) return null
  return (
    <ConfigProvider locale={isEn ? enUS : zhCN}>
      <AntdApp
        style={{
          height: '100%',
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <RouterProvider router={router} />
      </AntdApp>
    </ConfigProvider>
  )
}
