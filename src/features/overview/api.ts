import { chuansheApiClient, type MetricCountItem } from '../shared/apiClient'

export type { MetricCountItem }

export interface DailyTrendItem {
  readonly date: string
  readonly delivered: number
  readonly sandboxed: number
  readonly failed: number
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

export function fetchOverview(days = 14): Promise<AdminOverviewView> {
  return chuansheApiClient.get<AdminOverviewView>('/overview', { days })
}

export function fetchChannelStatus(): Promise<ChannelStatusView> {
  return chuansheApiClient.get<ChannelStatusView>('/channels/status')
}
