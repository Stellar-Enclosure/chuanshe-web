import { Area, Bar, Column, Pie } from '@ant-design/charts'
import { ReloadOutlined } from '@ant-design/icons'
import { DashboardLoading } from '@stellar-enclosure/stellar-enclosure-web-shared'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Col, Empty, Row, Segmented, Space, Statistic, Tag } from 'antd'
import { useMemo, useState } from 'react'
import { fetchChannelStatus, fetchOverview } from '../api/chuansheApi'
import { useChuansheLocale } from '../i18n/locale'

const CHANNEL_LABELS_ZH: Record<string, string> = {
  IN_APP: '站内信 / SSE',
  EMAIL: '邮件',
  SMS: '短信（模拟）',
  WEBHOOK: 'Webhook',
}

const SOURCE_LABELS_ZH: Record<string, string> = {
  AUTH_OTP: '验证码',
  ENTERPRISE: '企业通知',
  SCHEDULE: '定时任务',
  RULE_ENGINE: '规则引擎',
  AGENT: '智能体',
  BUSINESS: '业务事件',
}

export function OverviewPage() {
  const { isEn } = useChuansheLocale()
  const [days, setDays] = useState<number>(14)

  const overviewQuery = useQuery({
    queryKey: ['chuanshe', 'overview', days],
    queryFn: () => fetchOverview(days),
  })

  const channelStatusQuery = useQuery({
    queryKey: ['chuanshe', 'channel-status'],
    queryFn: fetchChannelStatus,
  })

  const data = overviewQuery.data
  const status = channelStatusQuery.data

  const trendSeries = useMemo(() => {
    if (!data?.dailyTrends) return []
    return data.dailyTrends.flatMap((p) => [
      { date: p.date, series: isEn ? 'Delivered' : '已投递', value: p.delivered },
      { date: p.date, series: isEn ? 'Sandboxed' : '沙箱模拟', value: p.sandboxed },
      { date: p.date, series: isEn ? 'Failed' : '失败', value: p.failed },
    ])
  }, [data, isEn])

  const channelData = useMemo(
    () =>
      (data?.channelBreakdown ?? []).map((item) => ({
        type: isEn ? item.code : (CHANNEL_LABELS_ZH[item.code] ?? item.code),
        value: item.count,
      })),
    [data, isEn],
  )

  const sourceData = useMemo(
    () =>
      (data?.sourceBreakdown ?? []).map((item) => ({
        source: isEn ? item.code : (SOURCE_LABELS_ZH[item.code] ?? item.code),
        count: item.count,
      })),
    [data, isEn],
  )

  const recipientData = useMemo(
    () =>
      (data?.recipientTypeBreakdown ?? []).map((item) => ({
        recipient:
          item.code === 'WORKFORCE'
            ? isEn
              ? 'Workforce Staff'
              : '企业职员'
            : item.code === 'CONSUMER'
              ? isEn
                ? 'ToC Member'
                : 'C 端会员'
              : item.code,
        count: item.count,
      })),
    [data, isEn],
  )

  const successRate =
    data && data.totalDeliveries > 0
      ? Math.round(((data.deliveredCount + data.sandboxedCount) / data.totalDeliveries) * 1000) / 10
      : 100

  return (
    <div style={{ flex: '1 1 0%', minHeight: 0, overflowY: 'auto', paddingBottom: 16 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 12,
        }}
      >
        <Space wrap size={8}>
          {status && (
            <>
              <Tag color={status.externalEmailConfigured ? 'green' : 'gold'}>
                {isEn ? 'Email' : '邮件'}: {status.emailMode}
              </Tag>
              <Tag color="cyan">{isEn ? 'SMS' : '短信'}: {status.smsMode}</Tag>
              <Tag color={status.sseEnabled ? 'blue' : 'default'}>
                SSE: {status.sseEnabled ? 'ON' : 'OFF'}
              </Tag>
              <Tag color={status.mqEnabled ? 'purple' : 'default'}>
                RabbitMQ: {status.mqEnabled ? 'ON' : 'OFF'}
              </Tag>
            </>
          )}
        </Space>
        <Space size={8}>
          <Segmented
            value={days}
            onChange={(val) => setDays(Number(val))}
            options={[
              { label: isEn ? '7D' : '近 7 天', value: 7 },
              { label: isEn ? '14D' : '近 14 天', value: 14 },
              { label: isEn ? '30D' : '近 30 天', value: 30 },
            ]}
          />
          <Button
            icon={<ReloadOutlined />}
            loading={overviewQuery.isFetching || channelStatusQuery.isFetching}
            onClick={() => {
              void overviewQuery.refetch()
              void channelStatusQuery.refetch()
            }}
          >
            {isEn ? 'Refresh' : '刷新'}
          </Button>
        </Space>
      </div>

      {overviewQuery.error && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
          title={isEn ? 'Failed to load overview report' : '报表加载失败'}
          description={overviewQuery.error instanceof Error ? overviewQuery.error.message : String(overviewQuery.error)}
          action={(
            <Button size="small" onClick={() => void overviewQuery.refetch()}>
              {isEn ? 'Retry' : '重试'}
            </Button>
          )}
        />
      )}

      <DashboardLoading
        loading={overviewQuery.isLoading && !data}
        refreshing={overviewQuery.isFetching && Boolean(data)}
        kpiCount={6}
        chartColumns={[15, 9]}
        tableColumns={[12, 12]}
      >
      {!data && !overviewQuery.error ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={isEn ? 'No data' : '暂无数据'} />
      ) : data && (
      <>

      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic title={isEn ? 'Total Deliveries' : '累计投递'} value={data.totalDeliveries} />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic title={isEn ? 'Today' : '今日投递'} value={data.todayDeliveries} />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic title={isEn ? 'Success Rate' : '送达率'} value={successRate} suffix="%" />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic title={isEn ? 'Sandboxed' : '沙箱拦截'} value={data.sandboxedCount} />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic
              title={isEn ? 'Failed' : '投递失败'}
              value={data.failedCount}
              styles={{ content: data.failedCount > 0 ? { color: '#cf1322' } : undefined }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic title={isEn ? 'Active Templates' : '启用模板'} value={data.activeTemplates} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={24} lg={15}>
          <Card size="small" title={isEn ? `Daily Delivery Trend (${days}D)` : `近 ${days} 天投递趋势`}>
            {trendSeries.length > 0 ? (
              <Area
                data={trendSeries}
                xField="date"
                yField="value"
                colorField="series"
                stack
                height={260}
                axis={{ x: { labelAutoHide: true } }}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={9}>
          <Card size="small" title={isEn ? 'Channel Distribution' : '渠道分布'}>
            {channelData.length > 0 ? (
              <Pie
                data={channelData}
                angleField="value"
                colorField="type"
                innerRadius={0.58}
                height={260}
                legend={{ color: { position: 'bottom' } }}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[12, 12]}>
        <Col xs={24} lg={14}>
          <Card size="small" title={isEn ? 'Deliveries by Producer Source' : '触发源分布'}>
            {sourceData.length > 0 ? (
              <Column
                data={sourceData}
                xField="source"
                yField="count"
                colorField="source"
                legend={false}
                height={240}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card size="small" title={isEn ? 'Recipient Plane Breakdown' : '接收主体分布'}>
            {recipientData.length > 0 ? (
              <Bar
                data={recipientData}
                xField="recipient"
                yField="count"
                colorField="recipient"
                legend={false}
                height={240}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>
      </Row>
      </>
      )}
      </DashboardLoading>
    </div>
  )
}
