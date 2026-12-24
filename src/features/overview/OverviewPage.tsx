import { Area, Bar, Column, Pie } from '@ant-design/charts'
import { CopyOutlined, ReloadOutlined, RightOutlined } from '@ant-design/icons'
import {
  DashboardLoading,
  useTianquanSession,
  WorkspaceTable,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { useQuery } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Row,
  Segmented,
  Select,
  Space,
  Statistic,
  Tag,
  Typography,
  message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useChuansheLocale } from '../../i18n'
import { CHUANSHE_PAGE_CODES } from '../../permissions/codes'
import {
  fetchShortLinkDomains,
  fetchShortLinkOverview,
  type TopShortLinkView,
} from '../short-links/api'
import { fetchChannelStatus, fetchOverview } from './api'

export type DashboardViewMode = 'all' | 'messaging' | 'shortlink'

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

const DEVICE_LABELS_ZH: Record<string, string> = {
  DESKTOP: '桌面端',
  MOBILE: '手机端',
  TABLET: '平板端',
  BOT: '爬虫 / Bot',
  UNKNOWN: '未知终端',
}

export function OverviewPage() {
  const { isEn } = useChuansheLocale()
  const { allowsPage } = useTianquanSession()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const searchKey = searchParams.toString()
  const resolveView = (raw: string | null): DashboardViewMode =>
    raw === 'messaging' || raw === 'shortlink' ? raw : 'all'
  const resolveDays = (raw: string | null): number => {
    const parsed = Number(raw)
    return parsed === 7 || parsed === 14 || parsed === 30 ? parsed : 14
  }

  const [viewOverride, setViewOverride] = useState<{
    readonly searchKey: string
    readonly value: DashboardViewMode
  } | null>(null)
  const [daysOverride, setDaysOverride] = useState<{
    readonly searchKey: string
    readonly value: number
  } | null>(null)
  const [domainOverride, setDomainOverride] = useState<{
    readonly searchKey: string
    readonly value: string | undefined
  } | null>(null)

  const view =
    viewOverride?.searchKey === searchKey
      ? viewOverride.value
      : resolveView(searchParams.get('view'))
  const days =
    daysOverride?.searchKey === searchKey
      ? daysOverride.value
      : resolveDays(searchParams.get('days'))
  const domainId =
    domainOverride?.searchKey === searchKey
      ? domainOverride.value
      : searchParams.get('domainId') || undefined

  const setView = (next: DashboardViewMode) => setViewOverride({ searchKey, value: next })
  const setDays = (next: number) => setDaysOverride({ searchKey, value: next })
  const setDomainId = (next: string | undefined) => setDomainOverride({ searchKey, value: next })
  const [msgDim, setMsgDim] = useState<'channel' | 'source' | 'recipient'>('channel')
  const [slDim, setSlDim] = useState<'device' | 'referer'>('device')

  const showMessaging = view === 'all' || view === 'messaging'
  const showShortLink = view === 'all' || view === 'shortlink'

  const overviewQuery = useQuery({
    queryKey: ['chuanshe', 'overview', days],
    queryFn: () => fetchOverview(days),
    enabled: showMessaging,
  })

  const channelStatusQuery = useQuery({
    queryKey: ['chuanshe', 'channel-status'],
    queryFn: () => fetchChannelStatus(),
    enabled: showMessaging,
  })

  const shortLinkOverviewQuery = useQuery({
    queryKey: ['chuanshe', 'shortlink-overview', domainId ?? 'all', days],
    queryFn: () => fetchShortLinkOverview({ domainId, days }),
    enabled: showShortLink,
  })

  const canListDomains = allowsPage(CHUANSHE_PAGE_CODES.shortLinkDomains)
  const domainsQuery = useQuery({
    queryKey: ['chuanshe', 'shortlink-domains'],
    queryFn: () => fetchShortLinkDomains(),
    enabled: showShortLink && canListDomains,
  })

  const msgData = overviewQuery.data
  const status = channelStatusQuery.data
  const slData = shortLinkOverviewQuery.data

  const msgTrendSeries = useMemo(() => {
    if (!msgData?.dailyTrends) return []
    return msgData.dailyTrends.flatMap((p) => [
      { date: p.date, series: isEn ? 'Delivered' : '已投递', value: p.delivered },
      { date: p.date, series: isEn ? 'Sandboxed' : '沙箱模拟', value: p.sandboxed },
      { date: p.date, series: isEn ? 'Failed' : '失败', value: p.failed },
    ])
  }, [msgData, isEn])

  const channelData = useMemo(
    () =>
      (msgData?.channelBreakdown ?? []).map((item) => ({
        type: isEn ? item.code : (CHANNEL_LABELS_ZH[item.code] ?? item.code),
        value: item.count,
      })),
    [msgData, isEn],
  )

  const sourceData = useMemo(
    () =>
      (msgData?.sourceBreakdown ?? []).map((item) => ({
        source: isEn ? item.code : (SOURCE_LABELS_ZH[item.code] ?? item.code),
        count: item.count,
      })),
    [msgData, isEn],
  )

  const recipientData = useMemo(
    () =>
      (msgData?.recipientTypeBreakdown ?? []).map((item) => ({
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
    [msgData, isEn],
  )

  const slTrendSeries = useMemo(() => {
    if (!slData?.dailyTrends) return []
    return slData.dailyTrends.flatMap((p) => [
      { date: p.date, metric: isEn ? 'Clicks (PV)' : '点击量 (PV)', value: p.pv },
      { date: p.date, metric: isEn ? 'Unique Visitors (UV)' : '独立访客 (UV)', value: p.uv },
    ])
  }, [slData, isEn])

  const domainPieData = useMemo(
    () =>
      (slData?.domainBreakdown ?? [])
        .filter((d) => d.count > 0)
        .map((d) => ({ domain: d.code, value: d.count })),
    [slData],
  )

  const deviceData = useMemo(
    () =>
      (slData?.deviceBreakdown ?? []).map((item) => ({
        device: isEn ? item.code : (DEVICE_LABELS_ZH[item.code] ?? item.code),
        count: item.count,
      })),
    [slData, isEn],
  )

  const refererData = useMemo(
    () =>
      (slData?.refererBreakdown ?? []).map((item) => ({
        referer: item.code === 'direct' ? (isEn ? 'Direct' : '直接访问') : item.code,
        count: item.count,
      })),
    [slData, isEn],
  )

  const successRate =
    msgData && msgData.totalDeliveries > 0
      ? Math.round(
          ((msgData.deliveredCount + msgData.sandboxedCount) / msgData.totalDeliveries) * 1000,
        ) / 10
      : 100

  const copyShortUrl = (url: string) => {
    void navigator.clipboard?.writeText(url)
    message.success(isEn ? 'Copied short link' : '已复制短链')
  }

  const topColumns: ColumnsType<TopShortLinkView> = [
    {
      title: isEn ? 'Short Link' : '短链地址',
      dataIndex: 'shortUrl',
      width: 260,
      ellipsis: true,
      render: (url: string) => (
        <Space size={4}>
          <Typography.Text code>{url}</Typography.Text>
          <Button
            type="text"
            size="small"
            icon={<CopyOutlined />}
            aria-label={isEn ? 'Copy short link' : '复制短链'}
            onClick={() => copyShortUrl(url)}
          />
        </Space>
      ),
    },
    {
      title: isEn ? 'Title' : '名称',
      dataIndex: 'title',
      width: 180,
      ellipsis: true,
      render: (val: string) => val || '-',
    },
    {
      title: isEn ? 'Target URL' : '目标长链',
      dataIndex: 'targetUrl',
      ellipsis: true,
    },
    {
      title: 'PV',
      dataIndex: 'totalClicks',
      width: 90,
      render: (v: number) => <Tag color="blue">{v}</Tag>,
    },
    {
      title: 'UV',
      dataIndex: 'uniqueVisitors',
      width: 90,
      render: (v: number) => <Tag color="cyan">{v}</Tag>,
    },
    {
      title: isEn ? 'Last Click' : '最近点击',
      dataIndex: 'lastClickedAt',
      width: 180,
      render: (v?: string | null) => (v ? new Date(v).toLocaleString() : '-'),
    },
  ]

  const isLoading =
    (showMessaging && overviewQuery.isLoading && !msgData) ||
    (showShortLink && shortLinkOverviewQuery.isLoading && !slData)

  const isRefreshing =
    overviewQuery.isFetching ||
    channelStatusQuery.isFetching ||
    shortLinkOverviewQuery.isFetching ||
    domainsQuery.isFetching

  const activeError =
    (showMessaging && overviewQuery.error) || (showShortLink && shortLinkOverviewQuery.error)

  const handleRefreshAll = () => {
    if (showMessaging) {
      void overviewQuery.refetch()
      void channelStatusQuery.refetch()
    }
    if (showShortLink) {
      void shortLinkOverviewQuery.refetch()
      if (canListDomains) void domainsQuery.refetch()
    }
  }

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
          <Segmented
            aria-label={isEn ? 'Report Domain' : '报表维度'}
            value={view}
            onChange={(val) => setView(val as DashboardViewMode)}
            options={[
              { label: isEn ? 'Unified Overview' : '全链路总览', value: 'all' },
              { label: isEn ? 'Message Delivery' : '消息投递', value: 'messaging' },
              { label: isEn ? 'Short-Link Analytics' : '短链报表', value: 'shortlink' },
            ]}
          />
          {showShortLink && canListDomains && (
            <Select
              allowClear
              style={{ width: 220 }}
              placeholder={isEn ? 'All Short-Link Domains' : '全部短链域名'}
              aria-label={isEn ? 'Short-Link Domain' : '短链域名筛选'}
              value={domainId}
              options={(domainsQuery.data ?? []).map((d) => ({
                value: d.id,
                label: `${d.domainHost} (${d.scope === 'PLATFORM' ? (isEn ? 'Shared' : '共享') : (isEn ? 'Custom' : '自有')})`,
              }))}
              onChange={(val) => setDomainId(val)}
            />
          )}
          {showMessaging && status && (
            <>
              <Tag color={status.externalEmailConfigured ? 'green' : 'gold'}>
                {isEn ? 'Email' : '邮件'}: {status.emailMode}
              </Tag>
              <Tag color="cyan">
                {isEn ? 'SMS' : '短信'}: {status.smsMode}
              </Tag>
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
          <Button icon={<ReloadOutlined />} loading={isRefreshing} onClick={handleRefreshAll}>
            {isEn ? 'Refresh' : '刷新'}
          </Button>
        </Space>
      </div>

      {activeError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
          title={isEn ? 'Failed to load overview report' : '报表加载失败'}
          description={activeError instanceof Error ? activeError.message : String(activeError)}
          action={
            <Button size="small" onClick={handleRefreshAll}>
              {isEn ? 'Retry' : '重试'}
            </Button>
          }
        />
      )}

      <DashboardLoading
        loading={isLoading}
        refreshing={isRefreshing && Boolean(msgData || slData)}
        kpiCount={6}
        chartColumns={[12, 12]}
        tableColumns={[12, 12]}
      >
        {view === 'all' && (
          <>
            <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
              <Col xs={12} sm={8} lg={4}>
                <Card size="small">
                  <Statistic
                    title={isEn ? 'Total Deliveries' : '消息累计投递'}
                    value={msgData?.totalDeliveries ?? 0}
                    suffix={
                      <Tag color="blue" style={{ marginInlineStart: 6, marginInlineEnd: 0 }}>
                        {isEn
                          ? `Today ${msgData?.todayDeliveries ?? 0}`
                          : `今日 ${msgData?.todayDeliveries ?? 0}`}
                      </Tag>
                    }
                  />
                </Card>
              </Col>
              <Col xs={12} sm={8} lg={4}>
                <Card size="small">
                  <Statistic
                    title={isEn ? 'Delivery Success' : '消息送达率'}
                    value={successRate}
                    suffix="%"
                    styles={{
                      content: (msgData?.failedCount ?? 0) > 0 ? { color: '#d46b08' } : undefined,
                    }}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={8} lg={4}>
                <Card size="small">
                  <Statistic
                    title={isEn ? 'Failed / Templates' : '投递失败 / 启用模板'}
                    value={msgData?.failedCount ?? 0}
                    suffix={`/ ${msgData?.activeTemplates ?? 0}`}
                    styles={{
                      content: (msgData?.failedCount ?? 0) > 0 ? { color: '#cf1322' } : undefined,
                    }}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={8} lg={4}>
                <Card size="small">
                  <Statistic
                    title={isEn ? 'Active Links / Domains' : '生效短链 / 域名'}
                    value={slData?.activeLinks ?? 0}
                    suffix={`/ ${slData?.activeDomains ?? 0}`}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={8} lg={4}>
                <Card size="small">
                  <Statistic
                    title={isEn ? 'Short-Link Total PV' : '短链累计点击 (PV)'}
                    value={slData?.totalPv ?? 0}
                    suffix={
                      <Tag color="cyan" style={{ marginInlineStart: 6, marginInlineEnd: 0 }}>
                        UV {slData?.totalUv ?? 0}
                      </Tag>
                    }
                  />
                </Card>
              </Col>
              <Col xs={12} sm={8} lg={4}>
                <Card size="small">
                  <Statistic
                    title={isEn ? 'Short-Link Today PV' : '今日短链点击 (PV)'}
                    value={slData?.todayPv ?? 0}
                    suffix={
                      <Tag color="geekblue" style={{ marginInlineStart: 6, marginInlineEnd: 0 }}>
                        UV {slData?.todayUv ?? 0}
                      </Tag>
                    }
                  />
                </Card>
              </Col>
            </Row>

            <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
              <Col xs={24} lg={12}>
                <Card
                  size="small"
                  title={isEn ? `Message Delivery Trend (${days}D)` : `近 ${days} 天消息投递趋势`}
                  extra={
                    allowsPage(CHUANSHE_PAGE_CODES.dispatches) ? (
                      <Button type="link" size="small" onClick={() => void navigate('/dispatches')}>
                        {isEn ? 'Dispatches' : '投递与日志'} <RightOutlined />
                      </Button>
                    ) : null
                  }
                >
                  {msgTrendSeries.length > 0 ? (
                    <Area
                      data={msgTrendSeries}
                      xField="date"
                      yField="value"
                      colorField="series"
                      stack
                      height={250}
                      axis={{ x: { labelAutoHide: true } }}
                    />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  )}
                </Card>
              </Col>
              <Col xs={24} lg={12}>
                <Card
                  size="small"
                  title={
                    isEn
                      ? `Short-Link Click Trend (${days}D)`
                      : `近 ${days} 天短链点击趋势 (PV / UV)`
                  }
                  extra={
                    allowsPage(CHUANSHE_PAGE_CODES.shortLinks) ? (
                      <Button
                        type="link"
                        size="small"
                        onClick={() => void navigate('/short-links')}
                      >
                        {isEn ? 'Short Links' : '短链管理'} <RightOutlined />
                      </Button>
                    ) : null
                  }
                >
                  {slTrendSeries.length > 0 ? (
                    <Area
                      data={slTrendSeries}
                      xField="date"
                      yField="value"
                      colorField="metric"
                      height={250}
                      axis={{ x: { labelAutoHide: true } }}
                    />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  )}
                </Card>
              </Col>
            </Row>

            <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
              <Col xs={24} lg={8}>
                <Card
                  size="small"
                  title={isEn ? 'Message Breakdown' : '消息投递结构'}
                  extra={
                    <Segmented
                      size="small"
                      value={msgDim}
                      onChange={(val) => setMsgDim(val as 'channel' | 'source' | 'recipient')}
                      options={[
                        { label: isEn ? 'Channel' : '渠道', value: 'channel' },
                        { label: isEn ? 'Source' : '触发源', value: 'source' },
                        { label: isEn ? 'Plane' : '主体', value: 'recipient' },
                      ]}
                    />
                  }
                >
                  {msgDim === 'channel' ? (
                    channelData.length > 0 ? (
                      <Pie
                        data={channelData}
                        angleField="value"
                        colorField="type"
                        innerRadius={0.58}
                        height={240}
                        legend={{ color: { position: 'bottom' } }}
                      />
                    ) : (
                      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                    )
                  ) : msgDim === 'source' ? (
                    sourceData.length > 0 ? (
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
                    )
                  ) : recipientData.length > 0 ? (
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

              <Col xs={24} lg={8}>
                <Card
                  size="small"
                  title={isEn ? 'Clicks by Short-Link Domain' : '短链域名流量占比'}
                  extra={
                    canListDomains ? (
                      <Button
                        type="link"
                        size="small"
                        onClick={() => void navigate('/short-links/domains')}
                      >
                        {isEn ? 'Domains' : '短链域名'} <RightOutlined />
                      </Button>
                    ) : null
                  }
                >
                  {domainPieData.length > 0 ? (
                    <Pie
                      data={domainPieData}
                      angleField="value"
                      colorField="domain"
                      innerRadius={0.58}
                      height={240}
                      legend={{ color: { position: 'bottom' } }}
                    />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  )}
                </Card>
              </Col>

              <Col xs={24} lg={8}>
                <Card
                  size="small"
                  title={isEn ? 'Short-Link Visitors' : '短链终端与来源'}
                  extra={
                    <Segmented
                      size="small"
                      value={slDim}
                      onChange={(val) => setSlDim(val as 'device' | 'referer')}
                      options={[
                        { label: isEn ? 'Device' : '终端', value: 'device' },
                        { label: isEn ? 'Referer' : '来源', value: 'referer' },
                      ]}
                    />
                  }
                >
                  {slDim === 'device' ? (
                    deviceData.length > 0 ? (
                      <Bar
                        data={deviceData}
                        xField="device"
                        yField="count"
                        colorField="device"
                        legend={false}
                        height={240}
                      />
                    ) : (
                      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                    )
                  ) : refererData.length > 0 ? (
                    <Column
                      data={refererData}
                      xField="referer"
                      yField="count"
                      colorField="referer"
                      legend={false}
                      height={240}
                    />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  )}
                </Card>
              </Col>
            </Row>

            <Card
              size="small"
              title={isEn ? 'Top Performing Short Links (Top 10)' : '热门短链排行（Top 10）'}
              extra={
                allowsPage(CHUANSHE_PAGE_CODES.shortLinks) ? (
                  <Button type="link" size="small" onClick={() => void navigate('/short-links')}>
                    {isEn ? 'View All' : '查看全部'} <RightOutlined />
                  </Button>
                ) : null
              }
            >
              <WorkspaceTable<TopShortLinkView>
                rowKey="id"
                columns={topColumns}
                dataSource={slData?.topLinks ?? []}
                size="small"
              />
            </Card>
          </>
        )}

        {view === 'messaging' && (
          <>
            {!msgData && !overviewQuery.error ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={isEn ? 'No data' : '暂无数据'}
              />
            ) : (
              msgData && (
                <>
                  <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Total Deliveries' : '累计投递'}
                          value={msgData.totalDeliveries}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Today' : '今日投递'}
                          value={msgData.todayDeliveries}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Success Rate' : '送达率'}
                          value={successRate}
                          suffix="%"
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Sandboxed' : '沙箱拦截'}
                          value={msgData.sandboxedCount}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Failed' : '投递失败'}
                          value={msgData.failedCount}
                          styles={{
                            content: msgData.failedCount > 0 ? { color: '#cf1322' } : undefined,
                          }}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Active Templates' : '启用模板'}
                          value={msgData.activeTemplates}
                        />
                      </Card>
                    </Col>
                  </Row>

                  <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
                    <Col xs={24} lg={15}>
                      <Card
                        size="small"
                        title={isEn ? `Daily Delivery Trend (${days}D)` : `近 ${days} 天投递趋势`}
                      >
                        {msgTrendSeries.length > 0 ? (
                          <Area
                            data={msgTrendSeries}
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
                      <Card
                        size="small"
                        title={isEn ? 'Deliveries by Producer Source' : '触发源分布'}
                      >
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
                      <Card
                        size="small"
                        title={isEn ? 'Recipient Plane Breakdown' : '接收主体分布'}
                      >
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
              )
            )}
          </>
        )}

        {view === 'shortlink' && (
          <>
            {!slData && !shortLinkOverviewQuery.error ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={isEn ? 'No data' : '暂无数据'}
              />
            ) : (
              slData && (
                <>
                  <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Total Links' : '短链总数'}
                          value={slData.totalLinks}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Active Links' : '生效短链'}
                          value={slData.activeLinks}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Active Domains' : '生效域名'}
                          value={slData.activeDomains}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Total Clicks (PV)' : '累计点击 (PV)'}
                          value={slData.totalPv}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Unique Visitors (UV)' : '累计独立访客 (UV)'}
                          value={slData.totalUv}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={8} lg={4}>
                      <Card size="small">
                        <Statistic
                          title={isEn ? 'Today PV / UV' : '今日 PV / UV'}
                          value={slData.todayPv}
                          suffix={`/ ${slData.todayUv}`}
                        />
                      </Card>
                    </Col>
                  </Row>

                  <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
                    <Col xs={24} lg={15}>
                      <Card
                        size="small"
                        title={isEn ? `Daily Click Trend (${days}D)` : `近 ${days} 天点击趋势`}
                      >
                        {slTrendSeries.length > 0 ? (
                          <Area
                            data={slTrendSeries}
                            xField="date"
                            yField="value"
                            colorField="metric"
                            height={260}
                            axis={{ x: { labelAutoHide: true } }}
                          />
                        ) : (
                          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                        )}
                      </Card>
                    </Col>
                    <Col xs={24} lg={9}>
                      <Card size="small" title={isEn ? 'Clicks by Domain' : '短链域名流量分布'}>
                        {domainPieData.length > 0 ? (
                          <Pie
                            data={domainPieData}
                            angleField="value"
                            colorField="domain"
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

                  <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
                    <Col xs={24} lg={12}>
                      <Card
                        size="small"
                        title={isEn ? 'Visitor Device Breakdown' : '访问终端分布'}
                      >
                        {deviceData.length > 0 ? (
                          <Bar
                            data={deviceData}
                            xField="device"
                            yField="count"
                            colorField="device"
                            legend={false}
                            height={220}
                          />
                        ) : (
                          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                        )}
                      </Card>
                    </Col>
                    <Col xs={24} lg={12}>
                      <Card
                        size="small"
                        title={isEn ? 'Top Referer Sources' : '来源域名分布（Top 10）'}
                      >
                        {refererData.length > 0 ? (
                          <Column
                            data={refererData}
                            xField="referer"
                            yField="count"
                            colorField="referer"
                            legend={false}
                            height={220}
                          />
                        ) : (
                          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                        )}
                      </Card>
                    </Col>
                  </Row>

                  <Card
                    size="small"
                    title={
                      isEn ? 'Top Performing Short Links (Top 10)' : '热门短链排行（Top 10）'
                    }
                  >
                    <WorkspaceTable<TopShortLinkView>
                      rowKey="id"
                      columns={topColumns}
                      dataSource={slData.topLinks ?? []}
                      size="small"
                    />
                  </Card>
                </>
              )
            )}
          </>
        )}
      </DashboardLoading>
    </div>
  )
}
