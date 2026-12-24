import { DEFAULT_WORKSPACE_PAGE_SIZE } from '@stellar-enclosure/stellar-enclosure-web-shared'
import {
  chuansheApiClient,
  type ChuanshePageData,
  type MetricCountItem,
} from '../shared/apiClient'

export interface ShortLinkDomainView {
  readonly id: string
  readonly tenantId: number
  readonly domainHost: string
  readonly scope: 'PLATFORM' | 'TENANT'
  readonly defaultDomain: boolean
  readonly scheme: 'https' | 'http'
  readonly baseUrl: string
  readonly cnameTarget: string
  readonly txtRecordHost: string
  readonly txtRecordValue: string
  readonly verifyStatus: 'PENDING' | 'VERIFIED' | 'FAILED'
  readonly verifiedAt?: string | null
  readonly status: 'PENDING' | 'ACTIVE' | 'DISABLED'
  readonly indexRedirectUrl: string
  readonly notFoundRedirectUrl: string
  readonly allowedTargetHosts: readonly string[]
  readonly remark: string
  readonly activeLinkCount: number
  readonly createdBy: string
  readonly createdAt: string
  readonly updatedAt: string
}

export interface SaveShortLinkDomainRequest {
  readonly domainHost?: string
  readonly scope?: 'PLATFORM' | 'TENANT'
  readonly defaultDomain?: boolean
  readonly scheme?: 'https' | 'http'
  readonly indexRedirectUrl?: string
  readonly notFoundRedirectUrl?: string
  readonly allowedTargetHosts?: readonly string[]
  readonly remark?: string
}

export interface ShortLinkView {
  readonly id: string
  readonly tenantId: number
  readonly domainId: string
  readonly domainHost: string
  readonly shortCode: string
  readonly shortUrl: string
  readonly targetUrl: string
  readonly title: string
  readonly groupTag: string
  readonly sourceType: string
  readonly sourceRefId: string
  readonly redirectCode: number
  readonly passQueryParams: boolean
  readonly utmSource: string
  readonly utmMedium: string
  readonly utmCampaign: string
  readonly status: 'ACTIVE' | 'DISABLED'
  readonly effectiveState:
    | 'AVAILABLE'
    | 'DISABLED'
    | 'NOT_STARTED'
    | 'EXPIRED'
    | 'LIMIT_REACHED'
    | 'NOT_FOUND'
  readonly startsAt?: string | null
  readonly expiresAt?: string | null
  readonly maxClicks?: number | null
  readonly totalClicks: number
  readonly uniqueVisitors: number
  readonly lastClickedAt?: string | null
  readonly createdBy: string
  readonly createdAt: string
  readonly updatedAt: string
}

export interface CreateShortLinkRequest {
  readonly domainId?: number
  readonly domainHost?: string
  readonly customCode?: string
  readonly codeLength?: number
  readonly readableCodeOnly?: boolean
  readonly targetUrl: string
  readonly title?: string
  readonly groupTag?: string
  readonly redirectCode?: number
  readonly passQueryParams?: boolean
  readonly utmSource?: string
  readonly utmMedium?: string
  readonly utmCampaign?: string
  readonly startsAt?: string | null
  readonly expiresAt?: string | null
  readonly maxClicks?: number | null
}

export interface BatchCreateShortLinkRequest {
  readonly domainId?: number
  readonly codeLength?: number
  readonly readableCodeOnly?: boolean
  readonly groupTag?: string
  readonly redirectCode?: number
  readonly passQueryParams?: boolean
  readonly utmSource?: string
  readonly utmMedium?: string
  readonly utmCampaign?: string
  readonly expiresAt?: string | null
  readonly maxClicks?: number | null
  readonly items: ReadonlyArray<{
    readonly targetUrl: string
    readonly title?: string
    readonly customCode?: string
  }>
}

export interface UpdateShortLinkRequest {
  readonly targetUrl?: string
  readonly title?: string
  readonly groupTag?: string
  readonly redirectCode?: number
  readonly passQueryParams?: boolean
  readonly utmSource?: string
  readonly utmMedium?: string
  readonly utmCampaign?: string
  readonly status?: 'ACTIVE' | 'DISABLED'
  readonly expiresAt?: string | null
  readonly clearExpiresAt?: boolean
  readonly maxClicks?: number | null
  readonly clearMaxClicks?: boolean
}

export interface DailyClickItem {
  readonly date: string
  readonly pv: number
  readonly uv: number
}

export interface TopShortLinkView {
  readonly id: string
  readonly domainHost: string
  readonly shortCode: string
  readonly shortUrl: string
  readonly title: string
  readonly targetUrl: string
  readonly totalClicks: number
  readonly uniqueVisitors: number
  readonly lastClickedAt?: string | null
}

export interface ShortLinkOverviewView {
  readonly totalLinks: number
  readonly activeLinks: number
  readonly activeDomains: number
  readonly totalPv: number
  readonly totalUv: number
  readonly todayPv: number
  readonly todayUv: number
  readonly windowDays: number
  readonly dailyTrends: readonly DailyClickItem[]
  readonly domainBreakdown: readonly MetricCountItem[]
  readonly deviceBreakdown: readonly MetricCountItem[]
  readonly refererBreakdown: readonly MetricCountItem[]
  readonly topLinks: readonly TopShortLinkView[]
}

export interface ShortLinkDetailStatsView {
  readonly linkId: string
  readonly totalPv: number
  readonly totalUv: number
  readonly windowPv: number
  readonly windowUv: number
  readonly windowDays: number
  readonly dailyTrends: readonly DailyClickItem[]
  readonly deviceBreakdown: readonly MetricCountItem[]
  readonly browserBreakdown: readonly MetricCountItem[]
  readonly osBreakdown: readonly MetricCountItem[]
  readonly refererBreakdown: readonly MetricCountItem[]
}

export interface ShortLinkClickLogView {
  readonly id: string
  readonly linkId: string
  readonly shortCode: string
  readonly ipHash: string
  readonly refererHost: string
  readonly deviceType: string
  readonly osName: string
  readonly browserName: string
  readonly bot: boolean
  readonly httpStatus: number
  readonly clickedAt: string
}

export function fetchShortLinkDomains(status?: string): Promise<readonly ShortLinkDomainView[]> {
  return chuansheApiClient.get<readonly ShortLinkDomainView[]>('/short-link-domains', { status })
}

export function createShortLinkDomain(
  body: SaveShortLinkDomainRequest,
): Promise<ShortLinkDomainView> {
  return chuansheApiClient.post<ShortLinkDomainView>('/short-link-domains', body)
}

export function updateShortLinkDomain(
  id: string,
  body: SaveShortLinkDomainRequest,
): Promise<ShortLinkDomainView> {
  return chuansheApiClient.put<ShortLinkDomainView>(
    `/short-link-domains/${encodeURIComponent(id)}`,
    body,
  )
}

export function verifyShortLinkDomain(
  id: string,
  forceApprove = false,
): Promise<ShortLinkDomainView> {
  return chuansheApiClient.post<ShortLinkDomainView>(
    `/short-link-domains/${encodeURIComponent(id)}/verify`,
    { forceApprove },
  )
}

export function updateShortLinkDomainStatus(
  id: string,
  status: 'ACTIVE' | 'DISABLED',
): Promise<ShortLinkDomainView> {
  return chuansheApiClient.post<ShortLinkDomainView>(
    `/short-link-domains/${encodeURIComponent(id)}/status`,
    { status },
  )
}

export function deleteShortLinkDomain(id: string): Promise<void> {
  return chuansheApiClient.delete<void>(`/short-link-domains/${encodeURIComponent(id)}`)
}

export function fetchShortLinkOverview(params?: {
  readonly domainId?: string
  readonly days?: number
}): Promise<ShortLinkOverviewView> {
  return chuansheApiClient.get<ShortLinkOverviewView>('/short-links/overview', {
    domainId: params?.domainId,
    days: params?.days ?? 14,
  })
}

export function fetchShortLinks(params: {
  readonly domainId?: string
  readonly groupTag?: string
  readonly status?: string
  readonly keyword?: string
  readonly pageNo?: number
  readonly pageSize?: number
}): Promise<ChuanshePageData<ShortLinkView>> {
  return chuansheApiClient.get<ChuanshePageData<ShortLinkView>>('/short-links', {
    domainId: params.domainId,
    groupTag: params.groupTag,
    status: params.status,
    keyword: params.keyword,
    pageNo: params.pageNo ?? 1,
    pageSize: params.pageSize ?? DEFAULT_WORKSPACE_PAGE_SIZE,
  })
}

export function createShortLink(body: CreateShortLinkRequest): Promise<ShortLinkView> {
  return chuansheApiClient.post<ShortLinkView>('/short-links', body)
}

export function batchCreateShortLinks(
  body: BatchCreateShortLinkRequest,
): Promise<readonly ShortLinkView[]> {
  return chuansheApiClient.post<readonly ShortLinkView[]>('/short-links/batch', body)
}

export function updateShortLink(id: string, body: UpdateShortLinkRequest): Promise<ShortLinkView> {
  return chuansheApiClient.put<ShortLinkView>(`/short-links/${encodeURIComponent(id)}`, body)
}

export function updateShortLinkStatus(
  id: string,
  status: 'ACTIVE' | 'DISABLED',
): Promise<ShortLinkView> {
  return chuansheApiClient.post<ShortLinkView>(
    `/short-links/${encodeURIComponent(id)}/status`,
    { status },
  )
}

export function deleteShortLink(id: string): Promise<void> {
  return chuansheApiClient.delete<void>(`/short-links/${encodeURIComponent(id)}`)
}

export function fetchShortLinkStats(id: string, days = 14): Promise<ShortLinkDetailStatsView> {
  return chuansheApiClient.get<ShortLinkDetailStatsView>(
    `/short-links/${encodeURIComponent(id)}/stats`,
    { days },
  )
}

export function fetchShortLinkClicks(
  id: string,
  pageNo = 1,
  pageSize = 20,
): Promise<ChuanshePageData<ShortLinkClickLogView>> {
  return chuansheApiClient.get<ChuanshePageData<ShortLinkClickLogView>>(
    `/short-links/${encodeURIComponent(id)}/clicks`,
    { pageNo, pageSize },
  )
}
