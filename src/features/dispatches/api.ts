import { DEFAULT_WORKSPACE_PAGE_SIZE } from '@stellar-enclosure/stellar-enclosure-web-shared'
import { chuansheApiClient, type ChuanshePageData } from '../shared/apiClient'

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

export function sendTestEmail(payload: {
  readonly toEmail: string
  readonly subject?: string
  readonly bodyText?: string
}): Promise<SendTestEmailResponse> {
  return chuansheApiClient.post<SendTestEmailResponse>('/channels/email/test', payload)
}

export function fetchTasks(params: {
  readonly keyword?: string
  readonly sourceType?: string
  readonly recipientType?: string
  readonly status?: string
  readonly pageNo?: number
  readonly pageSize?: number
}): Promise<ChuanshePageData<DispatchTaskView>> {
  return chuansheApiClient.get<ChuanshePageData<DispatchTaskView>>('/tasks', {
    keyword: params.keyword,
    sourceType: params.sourceType,
    recipientType: params.recipientType,
    status: params.status,
    pageNo: params.pageNo ?? 1,
    pageSize: params.pageSize ?? DEFAULT_WORKSPACE_PAGE_SIZE,
  })
}

export function fetchAudienceOptions(): Promise<AudienceOptionsView> {
  return chuansheApiClient.get<AudienceOptionsView>('/audience/options')
}

export function previewAudience(scope: TargetScopeRequest): Promise<AudiencePreviewView> {
  return chuansheApiClient.post<AudiencePreviewView>('/audience/preview', scope)
}

export function manualDispatch(
  body: ManualDispatchRequest,
): Promise<{ readonly taskId: string; readonly status: string }> {
  return chuansheApiClient.post<{ readonly taskId: string; readonly status: string }>(
    '/dispatch',
    body,
  )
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
  return chuansheApiClient.get<ChuanshePageData<DeliveryLogView>>('/deliveries', {
    taskId: params.taskId,
    channel: params.channel,
    sourceType: params.sourceType,
    status: params.status,
    keyword: params.keyword,
    pageNo: params.pageNo ?? 1,
    pageSize: params.pageSize ?? DEFAULT_WORKSPACE_PAGE_SIZE,
  })
}
