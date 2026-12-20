import { DEFAULT_WORKSPACE_PAGE_SIZE } from '@stellar-enclosure/stellar-enclosure-web-shared'
import i18next from 'i18next'
import { buildChuansheAuthHeaders } from '../auth/chuansheAuth'

export interface ChuansheApiEnvelope<T> {
  readonly success: boolean
  readonly code: number
  readonly message: string
  readonly data: T
}

export interface ChuanshePageData<T> {
  readonly records: readonly T[]
  readonly total: number
  readonly pageNo: number
  readonly pageSize: number
}

export interface DailyTrendItem {
  readonly date: string
  readonly delivered: number
  readonly sandboxed: number
  readonly failed: number
}

export interface MetricCountItem {
  readonly code: string
  readonly count: number
}

export interface AdminOverviewView {
  readonly totalTasks: number
  readonly totalDeliveries: number
  readonly deliveredCount: number
  readonly sandboxedCount: number
  readonly failedCount: number
  readonly todayDeliveries: number
  readonly activeTemplates: number
  readonly unreadWorkforceInbox: number
  readonly unreadConsumerInbox: number
  readonly windowDays: number
  readonly dailyTrends: readonly DailyTrendItem[]
  readonly channelBreakdown: readonly MetricCountItem[]
  readonly sourceBreakdown: readonly MetricCountItem[]
  readonly recipientTypeBreakdown: readonly MetricCountItem[]
  readonly statusBreakdown: readonly MetricCountItem[]
}

export interface ChannelStatusView {
  readonly emailMode: string
  readonly externalEmailConfigured: boolean
  readonly smsMode: string
  readonly sseEnabled: boolean
  readonly mqEnabled: boolean
  readonly sandboxEmailSuffixes: readonly string[]
}

export interface MessageTemplateView {
  readonly id: number
  readonly tenantId: number
  readonly templateCode: string
  readonly nameZh: string
  readonly nameEn: string
  readonly sourceType: string
  readonly recipientType: string
  readonly channels: readonly string[]
  readonly category: string
  readonly severity: string
  readonly subjectZh: string
  readonly subjectEn: string
  readonly bodyZh: string
  readonly bodyEn: string
  readonly htmlZh: string
  readonly htmlEn: string
  readonly actionUrlTemplate: string
  readonly status: string
  readonly createdAt: string
  readonly updatedAt: string
}

export interface SaveMessageTemplateRequest {
  readonly templateCode: string
  readonly nameZh: string
  readonly nameEn?: string
  readonly sourceType: string
  readonly recipientType: string
  readonly channels: readonly string[]
  readonly category?: string
  readonly severity?: string
  readonly subjectZh: string
  readonly subjectEn?: string
  readonly bodyZh: string
  readonly bodyEn?: string
  readonly htmlZh?: string
  readonly htmlEn?: string
  readonly actionUrlTemplate?: string
  readonly status?: string
}

export interface DispatchTaskView {
  readonly taskId: string
  readonly tenantId: number
  readonly idempotencyKey: string
  readonly sourceType: string
  readonly sourceRefId: string
  readonly recipientType: string
  readonly targetMode: string
  readonly channels: readonly string[]
  readonly templateCode: string
  readonly title: string
  readonly category: string
  readonly severity: string
  readonly status: string
  readonly totalCount: number
  readonly deliveredCount: number
  readonly sandboxedCount: number
  readonly failedCount: number
  readonly triggeredBy: string
  readonly createdAt: string
  readonly completedAt?: string | null
}

export interface DeliveryLogView {
  readonly id: number
  readonly tenantId: number
  readonly taskId: string
  readonly sourceType: string
  readonly recipientType: string
  readonly recipientId: string
  readonly channel: string
  readonly destination: string
  readonly providerCode: string
  readonly status: string
  readonly providerMessageId: string
  readonly errorCode: string
  readonly errorMessage: string
  readonly sandboxMessageId?: number | null
  readonly createdAt: string
  readonly deliveredAt?: string | null
}

export interface SandboxMessageView {
  readonly id: number
  readonly tenantId: number
  readonly taskId: string
  readonly sourceType: string
  readonly channel: string
  readonly recipientType: string
  readonly recipientId: string
  readonly destination: string
  readonly subject: string
  readonly contentText: string
  readonly contentHtml: string
  readonly extractedOtp: string
  readonly routeReason: string
  readonly createdAt: string
}

export interface TargetScopeRequest {
  readonly regionIds?: readonly number[]
  readonly orgIds?: readonly number[]
  readonly deptIds?: readonly number[]
  readonly userIds?: readonly string[]
  readonly matchMode?: 'INTERSECTION' | 'UNION'
  readonly includeChildren?: boolean
}

export interface AudienceRegionOption {
  readonly id: number
  readonly parentId?: number | null
  readonly code: string
  readonly name: string
  readonly levelNo: number
}

export interface AudienceOrgOption {
  readonly id: number
  readonly parentId?: number | null
  readonly regionId?: number | null
  readonly code: string
  readonly name: string
}

export interface AudienceDeptOption {
  readonly id: number
  readonly orgId?: number | null
  readonly parentId?: number | null
  readonly code: string
  readonly name: string
}

export interface AudienceStaffOption {
  readonly userId: string
  readonly username: string
  readonly realName: string
  readonly empNo: string
  readonly email: string
  readonly mobile: string
  readonly orgId?: number | null
  readonly deptId?: number | null
  readonly extraDeptIds: readonly number[]
}

export interface AudienceOptionsView {
  readonly regions: readonly AudienceRegionOption[]
  readonly orgs: readonly AudienceOrgOption[]
  readonly depts: readonly AudienceDeptOption[]
  readonly staff: readonly AudienceStaffOption[]
}

export interface AudiencePreviewSample {
  readonly userId: string
  readonly username: string
  readonly realName: string
  readonly empNo: string
  readonly orgName: string
  readonly deptName: string
  readonly hasEmail: boolean
  readonly hasPhone: boolean
}

export interface AudiencePreviewView {
  readonly resolvedTargetMode: string
  readonly matchMode: 'INTERSECTION' | 'UNION'
  readonly includeChildren: boolean
  readonly matchedCount: number
  readonly withEmailCount: number
  readonly withPhoneCount: number
  readonly samples: readonly AudiencePreviewSample[]
}

export interface ManualDispatchRequest {
  readonly sourceType: string
  readonly recipientType: string
  readonly targetMode: 'SINGLE' | 'BATCH' | 'BROADCAST' | 'SCOPED'
  readonly recipients?: ReadonlyArray<{
    readonly recipientId?: string
    readonly email?: string
    readonly phone?: string
    readonly webhookUrl?: string
  }>
  readonly targetScope?: TargetScopeRequest
  readonly channels: readonly string[]
  readonly templateCode?: string
  readonly category?: string
  readonly severity?: string
  readonly title?: string
  readonly bodyText?: string
  readonly actionUrl?: string
  readonly async?: boolean
}

export interface SendTestEmailResponse {
  readonly taskId: string
  readonly toEmail: string
  readonly status: string
  readonly providerCode: string
  readonly providerMessageId: string
  readonly errorMessage: string
  readonly sandboxMessageId?: number | null
}

function apiPrefix(): string {
  const base = import.meta.env.BASE_URL || '/chuanshe/'
  return base.endsWith('/') ? `${base}api/v1/chuanshe/admin` : `${base}/api/v1/chuanshe/admin`
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const authHeaders = await buildChuansheAuthHeaders(init?.signal ?? undefined)
  const lang = i18next.language?.startsWith('en') ? 'en-US' : 'zh-CN'
  const resp = await globalThis.fetch(`${apiPrefix()}${path}`, {
    ...init,
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      'Accept-Language': lang,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...authHeaders,
      ...init?.headers,
    },
  })
  const text = await resp.text()
  let parsed: ChuansheApiEnvelope<T> | undefined
  try {
    parsed = text ? (JSON.parse(text) as ChuansheApiEnvelope<T>) : undefined
  } catch {
    parsed = undefined
  }
  if (!resp.ok || !parsed?.success) {
    throw new Error(parsed?.message || `HTTP ${resp.status}`)
  }
  return parsed.data
}

export function fetchOverview(days = 14): Promise<AdminOverviewView> {
  return request<AdminOverviewView>(`/overview?days=${days}`)
}

export function fetchChannelStatus(): Promise<ChannelStatusView> {
  return request<ChannelStatusView>('/channels/status')
}

export function sendTestEmail(payload: {
  readonly toEmail: string
  readonly subject?: string
  readonly bodyText?: string
}): Promise<SendTestEmailResponse> {
  return request<SendTestEmailResponse>('/channels/email/test', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchTemplates(params: {
  readonly keyword?: string
  readonly sourceType?: string
  readonly recipientType?: string
  readonly status?: string
  readonly pageNo?: number
  readonly pageSize?: number
}): Promise<ChuanshePageData<MessageTemplateView>> {
  const q = new URLSearchParams()
  if (params.keyword) q.set('keyword', params.keyword)
  if (params.sourceType) q.set('sourceType', params.sourceType)
  if (params.recipientType) q.set('recipientType', params.recipientType)
  if (params.status) q.set('status', params.status)
  q.set('pageNo', String(params.pageNo ?? 1))
  q.set('pageSize', String(params.pageSize ?? DEFAULT_WORKSPACE_PAGE_SIZE))
  return request<ChuanshePageData<MessageTemplateView>>(`/templates?${q.toString()}`)
}

export function createTemplate(body: SaveMessageTemplateRequest): Promise<MessageTemplateView> {
  return request<MessageTemplateView>('/templates', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function updateTemplate(
  id: number,
  body: SaveMessageTemplateRequest,
): Promise<MessageTemplateView> {
  return request<MessageTemplateView>(`/templates/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function deleteTemplate(id: number): Promise<void> {
  return request<void>(`/templates/${id}`, { method: 'DELETE' })
}

export function fetchTasks(params: {
  readonly keyword?: string
  readonly sourceType?: string
  readonly recipientType?: string
  readonly status?: string
  readonly pageNo?: number
  readonly pageSize?: number
}): Promise<ChuanshePageData<DispatchTaskView>> {
  const q = new URLSearchParams()
  if (params.keyword) q.set('keyword', params.keyword)
  if (params.sourceType) q.set('sourceType', params.sourceType)
  if (params.recipientType) q.set('recipientType', params.recipientType)
  if (params.status) q.set('status', params.status)
  q.set('pageNo', String(params.pageNo ?? 1))
  q.set('pageSize', String(params.pageSize ?? DEFAULT_WORKSPACE_PAGE_SIZE))
  return request<ChuanshePageData<DispatchTaskView>>(`/tasks?${q.toString()}`)
}

export function fetchAudienceOptions(): Promise<AudienceOptionsView> {
  return request<AudienceOptionsView>('/audience/options')
}

export function previewAudience(scope: TargetScopeRequest): Promise<AudiencePreviewView> {
  return request<AudiencePreviewView>('/audience/preview', {
    method: 'POST',
    body: JSON.stringify(scope),
  })
}

export function manualDispatch(body: ManualDispatchRequest): Promise<{ readonly taskId: string; readonly status: string }> {
  return request<{ readonly taskId: string; readonly status: string }>('/dispatch', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function fetchDeliveryLogs(params: {
  readonly taskId?: string
  readonly channel?: string
  readonly sourceType?: string
  readonly status?: string
  readonly keyword?: string
  readonly pageNo?: number
  readonly pageSize?: number
}): Promise<ChuanshePageData<DeliveryLogView>> {
  const q = new URLSearchParams()
  if (params.taskId) q.set('taskId', params.taskId)
  if (params.channel) q.set('channel', params.channel)
  if (params.sourceType) q.set('sourceType', params.sourceType)
  if (params.status) q.set('status', params.status)
  if (params.keyword) q.set('keyword', params.keyword)
  q.set('pageNo', String(params.pageNo ?? 1))
  q.set('pageSize', String(params.pageSize ?? DEFAULT_WORKSPACE_PAGE_SIZE))
  return request<ChuanshePageData<DeliveryLogView>>(`/deliveries?${q.toString()}`)
}

export function fetchSandboxMessages(params: {
  readonly channel?: string
  readonly destination?: string
  readonly keyword?: string
  readonly pageNo?: number
  readonly pageSize?: number
}): Promise<ChuanshePageData<SandboxMessageView>> {
  const q = new URLSearchParams()
  if (params.channel) q.set('channel', params.channel)
  if (params.destination) q.set('destination', params.destination)
  if (params.keyword) q.set('keyword', params.keyword)
  q.set('pageNo', String(params.pageNo ?? 1))
  q.set('pageSize', String(params.pageSize ?? DEFAULT_WORKSPACE_PAGE_SIZE))
  return request<ChuanshePageData<SandboxMessageView>>(`/sandbox?${q.toString()}`)
}
