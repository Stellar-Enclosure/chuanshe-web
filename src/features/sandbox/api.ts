import { DEFAULT_WORKSPACE_PAGE_SIZE } from '@stellar-enclosure/stellar-enclosure-web-shared'
import { chuansheApiClient, type ChuanshePageData } from '../shared/apiClient'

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

export function fetchSandboxMessages(params: {
  readonly channel?: string
  readonly destination?: string
  readonly keyword?: string
  readonly pageNo?: number
  readonly pageSize?: number
}): Promise<ChuanshePageData<SandboxMessageView>> {
  return chuansheApiClient.get<ChuanshePageData<SandboxMessageView>>('/sandbox', {
    channel: params.channel,
    destination: params.destination,
    keyword: params.keyword,
    pageNo: params.pageNo ?? 1,
    pageSize: params.pageSize ?? DEFAULT_WORKSPACE_PAGE_SIZE,
  })
}
