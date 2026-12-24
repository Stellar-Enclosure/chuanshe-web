export const CHUANSHE_APP_CODE = 'chuanshe' as const

export const CHUANSHE_PAGE_CODES = {
  overview: 'chuanshe.page.overview',
  templates: 'chuanshe.page.templates',
  dispatches: 'chuanshe.page.dispatches',
  sandbox: 'chuanshe.page.sandbox',
  shortLinks: 'chuanshe.page.shortLinks',
  shortLinkDomains: 'chuanshe.page.shortLinkDomains',
} as const

export type ChuanshePageCode =
  (typeof CHUANSHE_PAGE_CODES)[keyof typeof CHUANSHE_PAGE_CODES]

export const CHUANSHE_ACTION_CODES = {
  shortLinkWrite: 'chuanshe:shortlink:write',
  shortLinkDomainWrite: 'chuanshe:shortlink:domain:write',
} as const

export type ChuansheActionCode =
  (typeof CHUANSHE_ACTION_CODES)[keyof typeof CHUANSHE_ACTION_CODES]
