import { Area, Bar, Column, Pie } from '@ant-design/charts'
import { CopyOutlined, ReloadOutlined } from '@ant-design/icons'
import { DashboardLoading, WorkspaceTable } from '@stellar-enclosure/stellar-enclosure-web-shared'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Col, Empty, Row, Segmented, Select, Space, Statistic, Tag, Typography, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo, useState } from 'react'
import {
  fetchShortLinkDomains,
  fetchShortLinkOverview,
  type TopShortLinkView,
} from '../api/chuansheApi'
import { useChuansheLocale } from '../i18n/locale'

const DEVICE_LABELS_ZH: Record<string, string> = {
  DESKTOP: '桌面端',
  MOBILE: '手机端',
  TABLET: '平板端',
  BOT: '爬虫 / Bot',
  UNKNOWN: '未知终端',
}

export function ShortLinkOverviewPage() {
  const { isEn } = useChuansheLocale()
  const [domainId, setDomainId] = useState<string | undefined>(undefined)
  const [days, setDays] = useState<number>(14)

  const domainsQuery = useQuery({
    queryKey: ['chuanshe', 'shortlink-domains'],
    queryFn: () => fetchShortLinkDomains(),
  })

  const overviewQuery = useQuery({
    queryKey: ['chuanshe', 'shortlink-overview', domainId ?? 'all', days],
    queryFn: () => fetchShortLinkOverview({ domainId, days }),
  })

  const data = overviewQuery.data

  const trendSeries = useMemo(() => {
    if (!data?.dailyTrends) return []
    return data.dailyTrends.flatMap((p) => [
      { date: p.date, metric: isEn ? 'Clicks (PV)' : '点击量 (PV)', value: p.pv },
      { date: p.date, metric: isEn ? 'Unique Visitors (UV)' : '独立访客 (UV)', value: p.uv },
    ])
  }, [data, isEn])

  const domainPieData = useMemo(
    () =>
      (data?.domainBreakdown ?? [])
        .filter((d) => d.count > 0)
        .map((d) => ({ domain: d.code, value: d.count })),
    [data],
  )

  const deviceData = useMemo(
    () =>
      (data?.deviceBreakdown ?? []).map((item) => ({
        device: isEn ? item.code : (DEVICE_LABELS_ZH[item.code] ?? item.code),
        count: item.count,
      })),
    [data, isEn],
  )

  const refererData = useMemo(
    () =>
      (data?.refererBreakdown ?? []).map((item) => ({
        referer: item.code === 'direct' ? (isEn ? 'Direct' : '直接访问') : item.code,
        count: item.count,
      })),
    [data, isEn],
  )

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
          <Select
            allowClear
            style={{ width: 240 }}
            placeholder={isEn ? 'All Short-Link Domains' : '全部短链域名'}
            aria-label={isEn ? 'Short-Link Domain' : '短链域名'}
            value={domainId}
            options={(domainsQuery.data ?? []).map((d) => ({
              value: d.id,
              label: `${d.domainHost} (${d.scope === 'PLATFORM' ? (isEn ? 'Shared' : '共享') : (isEn ? 'Custom' : '自有')})`,
            }))}
            onChange={(val) => setDomainId(val)}
          />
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
            loading={overviewQuery.isFetching}
            onClick={() => void overviewQuery.refetch()}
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
          title={isEn ? 'Failed to load short-link analytics' : '短链统计加载失败'}
          description={
            overviewQuery.error instanceof Error
              ? overviewQuery.error.message
              : String(overviewQuery.error)
          }
          action={
            <Button size="small" onClick={() => void overviewQuery.refetch()}>
              {isEn ? 'Retry' : '重试'}
            </Button>
          }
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
        ) : (
          data && (
            <>
              <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
                <Col xs={12} sm={8} lg={4}>
                  <Card size="small">
                    <Statistic title={isEn ? 'Total Clicks (PV)' : '累计点击 (PV)'} value={data.totalPv} />
                  </Card>
                </Col>
                <Col xs={12} sm={8} lg={4}>
                  <Card size="small">
                    <Statistic title={isEn ? 'Unique Visitors (UV)' : '累计访客 (UV)'} value={data.totalUv} />
                  </Card>
                </Col>
                <Col xs={12} sm={8} lg={4}>
                  <Card size="small">
                    <Statistic title={isEn ? 'Today PV' : '今日点击 (PV)'} value={data.todayPv} />
                  </Card>
                </Col>
                <Col xs={12} sm={8} lg={4}>
                  <Card size="small">
                    <Statistic title={isEn ? 'Today UV' : '今日访客 (UV)'} value={data.todayUv} />
                  </Card>
                </Col>
                <Col xs={12} sm={8} lg={4}>
                  <Card size="small">
                    <Statistic title={isEn ? 'Active Links' : '启用短链'} value={data.activeLinks} suffix={`/ ${data.totalLinks}`} />
                  </Card>
                </Col>
                <Col xs={12} sm={8} lg={4}>
                  <Card size="small">
                    <Statistic title={isEn ? 'Active Domains' : '活跃域名'} value={data.activeDomains} />
                  </Card>
                </Col>
              </Row>

              <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
                <Col xs={24} lg={15}>
                  <Card size="small" title={isEn ? `PV / UV Trend (${days}D)` : `近 ${days} 天点击趋势`}>
                    {trendSeries.length > 0 ? (
                      <Area
                        data={trendSeries}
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
                <Col xs={24} lg={9}>
                  <Card size="small" title={isEn ? 'Traffic by Domain' : '短链域名流量分布'}>
                    {domainPieData.length > 0 ? (
                      <Pie
                        data={domainPieData}
                        angleField="value"
                        colorField="domain"
                        innerRadius={0.58}
                        height={250}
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
                  <Card size="small" title={isEn ? 'Device Distribution' : '访问终端分布'}>
                    {deviceData.length > 0 ? (
                      <Column
                        data={deviceData}
                        xField="device"
                        yField="count"
                        colorField="device"
                        height={220}
                      />
                    ) : (
                      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                    )}
                  </Card>
                </Col>
                <Col xs={24} lg={12}>
                  <Card size="small" title={isEn ? 'Top Referer Hosts' : '来源域名排行'}>
                    {refererData.length > 0 ? (
                      <Bar
                        data={refererData}
                        xField="referer"
                        yField="count"
                        colorField="referer"
                        height={220}
                      />
                    ) : (
                      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                    )}
                  </Card>
                </Col>
              </Row>

              <Card size="small" title={isEn ? 'Top 10 Popular Short Links' : '热门短链 Top 10'}>
                <WorkspaceTable<TopShortLinkView>
                  rowKey="id"
                  columns={topColumns}
                  dataSource={[...data.topLinks]}
                  scroll={{ x: 960 }}
                />
              </Card>
            </>
          )
        )}
      </DashboardLoading>
    </div>
  )
}
