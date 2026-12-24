import {
  DashboardOutlined,
  FileTextOutlined,
  GlobalOutlined,
  InboxOutlined,
  LinkOutlined,
  MessageOutlined,
  SendOutlined,
} from '@ant-design/icons'
import {
  DashboardLoading,
  type StellarConsoleMenuGroup,
  type StellarConsolePageDescriptor,
  type StellarConsoleRedirectDescriptor,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { lazy, Suspense } from 'react'
import { DispatchesPage } from '../features/dispatches/DispatchesPage'
import { SandboxPage } from '../features/sandbox/SandboxPage'
import { ShortLinkDomainsPage } from '../features/short-links/ShortLinkDomainsPage'
import { ShortLinksPage } from '../features/short-links/ShortLinksPage'
import { TemplatesPage } from '../features/templates/TemplatesPage'
import { CHUANSHE_PAGE_CODES } from '../permissions/codes'

const OverviewPage = lazy(() =>
  import('../features/overview/OverviewPage').then((mod) => ({ default: mod.OverviewPage })),
)

const dashboardFallback = (
  <DashboardLoading
    loading
    kpiCount={6}
    chartColumns={[15, 9]}
    tableColumns={[12, 12]}
  />
)

export const CHUANSHE_CONSOLE_GROUPS: readonly StellarConsoleMenuGroup[] = [
  {
    key: 'messaging',
    labelZh: '消息中心',
    labelEn: 'Messaging',
    labelKey: 'groupMessaging',
    icon: <MessageOutlined />,
  },
  {
    key: 'shortlink',
    labelZh: '短链中心',
    labelEn: 'Short Links',
    labelKey: 'groupShortlink',
    icon: <LinkOutlined />,
  },
]

export const CHUANSHE_CONSOLE_PAGES: readonly StellarConsolePageDescriptor[] = [
  {
    pageId: CHUANSHE_PAGE_CODES.overview,
    pageCode: CHUANSHE_PAGE_CODES.overview,
    path: '/workbench',
    navKey: 'overview',
    labelZh: '触达总览报表',
    labelEn: 'Overview & Reports',
    navLabelKey: 'navOverview',
    icon: <DashboardOutlined />,
    queryKeys: ['view', 'days', 'domainId'],
    isDashboard: true,
    element: (
      <Suspense fallback={dashboardFallback}>
        <OverviewPage />
      </Suspense>
    ),
  },
  {
    pageId: CHUANSHE_PAGE_CODES.templates,
    pageCode: CHUANSHE_PAGE_CODES.templates,
    path: '/templates',
    navKey: 'templates',
    labelZh: '消息模板',
    labelEn: 'Templates',
    navLabelKey: 'navTemplates',
    icon: <FileTextOutlined />,
    groupKey: 'messaging',
    queryKeys: ['keyword', 'sourceType', 'recipientType', 'status'],
    element: <TemplatesPage />,
  },
  {
    pageId: CHUANSHE_PAGE_CODES.dispatches,
    pageCode: CHUANSHE_PAGE_CODES.dispatches,
    path: '/dispatches',
    navKey: 'dispatches',
    labelZh: '投递与日志',
    labelEn: 'Dispatches & Logs',
    navLabelKey: 'navDispatches',
    icon: <SendOutlined />,
    groupKey: 'messaging',
    queryKeys: ['tab', 'taskId', 'channel', 'status'],
    element: <DispatchesPage />,
  },
  {
    pageId: CHUANSHE_PAGE_CODES.sandbox,
    pageCode: CHUANSHE_PAGE_CODES.sandbox,
    path: '/sandbox',
    navKey: 'sandbox',
    labelZh: '模拟与沙箱收件箱',
    labelEn: 'Sandbox Inbox',
    navLabelKey: 'navSandbox',
    icon: <InboxOutlined />,
    groupKey: 'messaging',
    queryKeys: ['channel', 'destination', 'keyword'],
    element: <SandboxPage />,
  },
  {
    pageId: CHUANSHE_PAGE_CODES.shortLinks,
    pageCode: CHUANSHE_PAGE_CODES.shortLinks,
    path: '/short-links',
    navKey: 'shortlinks',
    labelZh: '短链管理',
    labelEn: 'Short Links',
    navLabelKey: 'navShortLinks',
    icon: <LinkOutlined />,
    groupKey: 'shortlink',
    queryKeys: ['domainId', 'groupTag', 'status', 'keyword'],
    element: <ShortLinksPage />,
  },
  {
    pageId: CHUANSHE_PAGE_CODES.shortLinkDomains,
    pageCode: CHUANSHE_PAGE_CODES.shortLinkDomains,
    path: '/short-links/domains',
    navKey: 'shortlink-domains',
    labelZh: '短链域名',
    labelEn: 'Short Link Domains',
    navLabelKey: 'navShortLinkDomains',
    icon: <GlobalOutlined />,
    groupKey: 'shortlink',
    queryKeys: ['status'],
    element: <ShortLinkDomainsPage />,
  },
]

export const CHUANSHE_CONSOLE_REDIRECTS: readonly StellarConsoleRedirectDescriptor[] = [
  {
    from: '/short-links/overview',
    to: '/workbench',
    defaultSearch: '?view=shortlink',
  },
]
