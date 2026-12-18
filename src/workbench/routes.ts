import {
  validateRelativeRoutePath,
  type AppPageDescriptor,
} from '@stellar-enclosure/stellar-enclosure-web-shared'

export interface ChuansheRouteDefinition {
  readonly pageId: string
  readonly pattern: string
  readonly labelZh: string
  readonly labelEn: string
  readonly queryKeys?: readonly string[]
}

export const chuansheWorkbenchRoutes: readonly ChuansheRouteDefinition[] = [
  {
    pageId: 'chuanshe.page.overview',
    pattern: '/workbench',
    labelZh: '消息运营概览',
    labelEn: 'Message Overview',
    queryKeys: ['days'],
  },
  {
    pageId: 'chuanshe.page.templates',
    pattern: '/templates',
    labelZh: '消息模板',
    labelEn: 'Templates',
    queryKeys: ['keyword', 'sourceType', 'recipientType', 'status'],
  },
  {
    pageId: 'chuanshe.page.dispatches',
    pattern: '/dispatches',
    labelZh: '投递与日志',
    labelEn: 'Dispatches & Logs',
    queryKeys: ['tab', 'taskId', 'channel', 'status'],
  },
  {
    pageId: 'chuanshe.page.sandbox',
    pattern: '/sandbox',
    labelZh: '模拟与沙箱收件箱',
    labelEn: 'Sandbox Inbox',
    queryKeys: ['channel', 'destination', 'keyword'],
  },
]

export function matchChuansheRoute(rawPath: string): ChuansheRouteDefinition | null {
  if (!validateRelativeRoutePath(rawPath)) return null
  const normalized = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath
  const canonical = normalized === '/' || normalized === '/overview' ? '/workbench' : normalized
  return chuansheWorkbenchRoutes.find((r) => r.pattern === canonical) ?? null
}

export function buildChuansheCatalogPages(isEn = false): readonly AppPageDescriptor[] {
  return chuansheWorkbenchRoutes.map((route) => ({
    pageId: route.pageId,
    pattern: route.pattern,
    label: isEn ? route.labelEn : route.labelZh,
    identityParams: [],
    queryKeys: route.queryKeys ?? [],
  }))
}
