import {
  validateRelativeRoutePath,
  type AppPageDescriptor,
} from '@stellar-enclosure/stellar-enclosure-web-shared'

export type ChuansheMenuGroupKey = 'messaging' | 'shortlink'

export interface ChuansheRouteDefinition {
  readonly pageId: string
  readonly pattern: string
  readonly labelZh: string
  readonly labelEn: string
  readonly groupKey: ChuansheMenuGroupKey
  readonly groupLabelZh: string
  readonly groupLabelEn: string
  readonly queryKeys?: readonly string[]
}

export const CHUANSHE_MENU_GROUPS: Readonly<
  Record<ChuansheMenuGroupKey, { readonly zh: string; readonly en: string }>
> = {
  messaging: { zh: '消息中心', en: 'Messaging' },
  shortlink: { zh: '短链中心', en: 'Short Links' },
}

export const chuansheWorkbenchRoutes: readonly ChuansheRouteDefinition[] = [
  // Level-1 Menu 1: 消息中心 (original 4 messaging pages kept intact)
  {
    pageId: 'chuanshe.page.overview',
    pattern: '/workbench',
    labelZh: '消息运营概览',
    labelEn: 'Message Overview',
    groupKey: 'messaging',
    groupLabelZh: CHUANSHE_MENU_GROUPS.messaging.zh,
    groupLabelEn: CHUANSHE_MENU_GROUPS.messaging.en,
    queryKeys: ['days'],
  },
  {
    pageId: 'chuanshe.page.templates',
    pattern: '/templates',
    labelZh: '消息模板',
    labelEn: 'Templates',
    groupKey: 'messaging',
    groupLabelZh: CHUANSHE_MENU_GROUPS.messaging.zh,
    groupLabelEn: CHUANSHE_MENU_GROUPS.messaging.en,
    queryKeys: ['keyword', 'sourceType', 'recipientType', 'status'],
  },
  {
    pageId: 'chuanshe.page.dispatches',
    pattern: '/dispatches',
    labelZh: '投递与日志',
    labelEn: 'Dispatches & Logs',
    groupKey: 'messaging',
    groupLabelZh: CHUANSHE_MENU_GROUPS.messaging.zh,
    groupLabelEn: CHUANSHE_MENU_GROUPS.messaging.en,
    queryKeys: ['tab', 'taskId', 'channel', 'status'],
  },
  {
    pageId: 'chuanshe.page.sandbox',
    pattern: '/sandbox',
    labelZh: '模拟与沙箱收件箱',
    labelEn: 'Sandbox Inbox',
    groupKey: 'messaging',
    groupLabelZh: CHUANSHE_MENU_GROUPS.messaging.zh,
    groupLabelEn: CHUANSHE_MENU_GROUPS.messaging.en,
    queryKeys: ['channel', 'destination', 'keyword'],
  },
  // Level-1 Menu 2: 短链中心 (multi-domain short-link suite)
  {
    pageId: 'chuanshe.page.shortLinkOverview',
    pattern: '/short-links/overview',
    labelZh: '短链运营概览',
    labelEn: 'Short Link Overview',
    groupKey: 'shortlink',
    groupLabelZh: CHUANSHE_MENU_GROUPS.shortlink.zh,
    groupLabelEn: CHUANSHE_MENU_GROUPS.shortlink.en,
    queryKeys: ['domainId', 'days'],
  },
  {
    pageId: 'chuanshe.page.shortLinks',
    pattern: '/short-links',
    labelZh: '短链管理',
    labelEn: 'Short Links',
    groupKey: 'shortlink',
    groupLabelZh: CHUANSHE_MENU_GROUPS.shortlink.zh,
    groupLabelEn: CHUANSHE_MENU_GROUPS.shortlink.en,
    queryKeys: ['domainId', 'groupTag', 'status', 'keyword'],
  },
  {
    pageId: 'chuanshe.page.shortLinkDomains',
    pattern: '/short-links/domains',
    labelZh: '短链域名',
    labelEn: 'Short Link Domains',
    groupKey: 'shortlink',
    groupLabelZh: CHUANSHE_MENU_GROUPS.shortlink.zh,
    groupLabelEn: CHUANSHE_MENU_GROUPS.shortlink.en,
    queryKeys: ['status'],
  },
]

export function matchChuansheRoute(rawPath: string): ChuansheRouteDefinition | null {
  if (!validateRelativeRoutePath(rawPath)) return null
  const normalized = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath
  const canonical = normalized === '/' || normalized === '/overview' ? '/workbench' : normalized
  return chuansheWorkbenchRoutes.find((r) => r.pattern === canonical) ?? null
}

export function buildChuansheCatalogPages(
  isEn = false,
  canAccessPage?: (pageId: string) => boolean,
): readonly AppPageDescriptor[] {
  return chuansheWorkbenchRoutes
    .filter((route) => (canAccessPage ? canAccessPage(route.pageId) : true))
    .map((route) => ({
      pageId: route.pageId,
      pattern: route.pattern,
      label: isEn ? route.labelEn : route.labelZh,
      groupKey: route.groupKey,
      groupLabel: isEn ? route.groupLabelEn : route.groupLabelZh,
      identityParams: [],
      queryKeys: route.queryKeys ?? [],
    }))
}
