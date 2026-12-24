import { DEFAULT_WORKSPACE_PAGE_SIZE } from '@stellar-enclosure/stellar-enclosure-web-shared'
import { chuansheApiClient, type ChuanshePageData } from '../shared/apiClient'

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

export function fetchTemplates(params: {
  readonly keyword?: string
  readonly sourceType?: string
  readonly recipientType?: string
  readonly status?: string
  readonly pageNo?: number
  readonly pageSize?: number
}): Promise<ChuanshePageData<MessageTemplateView>> {
  return chuansheApiClient.get<ChuanshePageData<MessageTemplateView>>('/templates', {
    keyword: params.keyword,
    sourceType: params.sourceType,
    recipientType: params.recipientType,
    status: params.status,
    pageNo: params.pageNo ?? 1,
    pageSize: params.pageSize ?? DEFAULT_WORKSPACE_PAGE_SIZE,
  })
}

export function createTemplate(body: SaveMessageTemplateRequest): Promise<MessageTemplateView> {
  return chuansheApiClient.post<MessageTemplateView>('/templates', body)
}

export function updateTemplate(
  id: number,
  body: SaveMessageTemplateRequest,
): Promise<MessageTemplateView> {
  return chuansheApiClient.put<MessageTemplateView>(`/templates/${id}`, body)
}

export function deleteTemplate(id: number): Promise<void> {
  return chuansheApiClient.delete<void>(`/templates/${id}`)
}
