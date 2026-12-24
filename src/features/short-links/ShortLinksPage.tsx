import { Area } from '@ant-design/charts'
import {
  BarChartOutlined,
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  OrderedListOutlined,
  PlusOutlined,
  QrcodeOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import {
  DEFAULT_WORKSPACE_PAGE_SIZE,
  DEFAULT_WORKSPACE_PAGE_SIZE_OPTIONS,
  useTianquanSession,
  WorkspaceList,
  WorkspaceSearchField,
  WorkspaceTable,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  Card,
  Col,
  Descriptions,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Popconfirm,
  QRCode,
  Row,
  Select,
  Space,
  Statistic,
  Switch,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo, useState } from 'react'
import { useChuansheLocale } from '../../i18n'
import { CHUANSHE_ACTION_CODES } from '../../permissions/codes'
import {
  batchCreateShortLinks,
  createShortLink,
  deleteShortLink,
  fetchShortLinkClicks,
  fetchShortLinkDomains,
  fetchShortLinks,
  fetchShortLinkStats,
  updateShortLink,
  updateShortLinkStatus,
  type ShortLinkClickLogView,
  type ShortLinkView,
} from './api'

const GROUP_OPTIONS = [
  { value: 'GENERAL', zh: '通用', en: 'General' },
  { value: 'MARKETING', zh: '营销活动', en: 'Marketing' },
  { value: 'SMS', zh: '短信触达', en: 'SMS' },
  { value: 'EMAIL', zh: '邮件触达', en: 'Email' },
  { value: 'REFERRAL', zh: '邀请裂变', en: 'Referral' },
]

const STATE_META: Record<
  string,
  { readonly zh: string; readonly en: string; readonly color: string }
> = {
  AVAILABLE: { zh: '生效中', en: 'Active', color: 'green' },
  DISABLED: { zh: '已停用', en: 'Disabled', color: 'default' },
  NOT_STARTED: { zh: '待生效', en: 'Scheduled', color: 'blue' },
  EXPIRED: { zh: '已过期', en: 'Expired', color: 'orange' },
  LIMIT_REACHED: { zh: '已达上限', en: 'Cap Reached', color: 'gold' },
}

interface LinkFormValues {
  domainId?: string
  targetUrl: string
  title?: string
  customCode?: string
  codeLength?: number
  readableCodeOnly?: boolean
  groupTag?: string
  redirectCode?: number
  passQueryParams?: boolean
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  expiresAtIso?: string
  maxClicks?: number | null
}

interface BatchFormValues {
  domainId?: string
  groupTag?: string
  rawLines: string
  passQueryParams?: boolean
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
}

export function ShortLinksPage() {
  const { isEn } = useChuansheLocale()
  const { allowsAction } = useTianquanSession()
  const canWrite = allowsAction(CHUANSHE_ACTION_CODES.shortLinkWrite)
  const queryClient = useQueryClient()

  const [domainFilter, setDomainFilter] = useState<string | undefined>(undefined)
  const [groupFilter, setGroupFilter] = useState<string | undefined>(undefined)
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [pageNo, setPageNo] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_WORKSPACE_PAGE_SIZE)

  const [modalOpen, setModalOpen] = useState(false)
  const [batchOpen, setBatchOpen] = useState(false)
  const [editing, setEditing] = useState<ShortLinkView | null>(null)
  const [qrTarget, setQrTarget] = useState<ShortLinkView | null>(null)
  const [statsTarget, setStatsTarget] = useState<ShortLinkView | null>(null)
  const [clicksPageNo, setClicksPageNo] = useState(1)

  const [form] = Form.useForm<LinkFormValues>()
  const [batchForm] = Form.useForm<BatchFormValues>()

  const domainsQuery = useQuery({
    queryKey: ['chuanshe', 'shortlink-domains'],
    queryFn: () => fetchShortLinkDomains(),
  })

  const activeDomains = useMemo(
    () => (domainsQuery.data ?? []).filter((d) => d.status === 'ACTIVE'),
    [domainsQuery.data],
  )

  const defaultDomainId = useMemo(() => {
    const tenantDefault = activeDomains.find((d) => d.scope === 'TENANT' && d.defaultDomain)
    if (tenantDefault) return tenantDefault.id
    const anyDefault = activeDomains.find((d) => d.defaultDomain)
    return anyDefault?.id ?? activeDomains[0]?.id
  }, [activeDomains])

  const linksQuery = useQuery({
    queryKey: [
      'chuanshe',
      'shortlinks',
      domainFilter,
      groupFilter,
      statusFilter,
      keyword,
      pageNo,
      pageSize,
    ],
    queryFn: () =>
      fetchShortLinks({
        domainId: domainFilter,
        groupTag: groupFilter,
        status: statusFilter,
        keyword,
        pageNo,
        pageSize,
      }),
  })

  const detailStatsQuery = useQuery({
    queryKey: ['chuanshe', 'shortlink-stats', statsTarget?.id],
    queryFn: () => fetchShortLinkStats(statsTarget!.id, 14),
    enabled: statsTarget !== null,
  })

  const detailClicksQuery = useQuery({
    queryKey: ['chuanshe', 'shortlink-clicks', statsTarget?.id, clicksPageNo],
    queryFn: () => fetchShortLinkClicks(statsTarget!.id, clicksPageNo, 15),
    enabled: statsTarget !== null,
  })

  const saveMutation = useMutation({
    mutationFn: async (vals: LinkFormValues) => {
      const expiresAt = vals.expiresAtIso?.trim()
        ? new Date(vals.expiresAtIso.trim()).toISOString()
        : undefined
      if (editing) {
        return updateShortLink(editing.id, {
          targetUrl: vals.targetUrl.trim(),
          title: vals.title?.trim() ?? '',
          groupTag: vals.groupTag,
          redirectCode: vals.redirectCode,
          passQueryParams: Boolean(vals.passQueryParams),
          utmSource: vals.utmSource?.trim() ?? '',
          utmMedium: vals.utmMedium?.trim() ?? '',
          utmCampaign: vals.utmCampaign?.trim() ?? '',
          expiresAt: expiresAt ?? null,
          clearExpiresAt: !expiresAt,
          maxClicks: vals.maxClicks ?? null,
          clearMaxClicks: vals.maxClicks === null || vals.maxClicks === undefined,
        })
      }
      return createShortLink({
        domainId: vals.domainId ? Number(vals.domainId) : undefined,
        targetUrl: vals.targetUrl.trim(),
        title: vals.title?.trim(),
        customCode: vals.customCode?.trim() || undefined,
        codeLength: vals.codeLength,
        readableCodeOnly: Boolean(vals.readableCodeOnly),
        groupTag: vals.groupTag,
        redirectCode: vals.redirectCode,
        passQueryParams: Boolean(vals.passQueryParams),
        utmSource: vals.utmSource?.trim(),
        utmMedium: vals.utmMedium?.trim(),
        utmCampaign: vals.utmCampaign?.trim(),
        expiresAt,
        maxClicks: vals.maxClicks ?? undefined,
      })
    },
    onSuccess: (res) => {
      message.success(isEn ? `Saved: ${res.shortUrl}` : `短链已保存：${res.shortUrl}`)
      setModalOpen(false)
      setEditing(null)
      form.resetFields()
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlinks'] })
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-overview'] })
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-domains'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const batchMutation = useMutation({
    mutationFn: async (vals: BatchFormValues) => {
      const lines = vals.rawLines
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
      if (lines.length === 0) {
        throw new Error(isEn ? 'Enter at least one target URL' : '请至少输入一行目标长链接')
      }
      const items = lines.map((line) => {
        const parts = line.split(/\s+\|\s+|\t/)
        return {
          targetUrl: parts[0]?.trim() ?? '',
          title: parts[1]?.trim(),
          customCode: parts[2]?.trim() || undefined,
        }
      })
      return batchCreateShortLinks({
        domainId: vals.domainId ? Number(vals.domainId) : undefined,
        groupTag: vals.groupTag,
        passQueryParams: Boolean(vals.passQueryParams),
        utmSource: vals.utmSource?.trim(),
        utmMedium: vals.utmMedium?.trim(),
        utmCampaign: vals.utmCampaign?.trim(),
        items,
      })
    },
    onSuccess: (created) => {
      message.success(
        isEn ? `Created ${created.length} short links` : `已批量生成 ${created.length} 条短链`,
      )
      setBatchOpen(false)
      batchForm.resetFields()
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlinks'] })
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-overview'] })
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-domains'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'DISABLED' }) =>
      updateShortLinkStatus(id, status),
    onSuccess: () => {
      message.success(isEn ? 'Status updated' : '短链状态已更新')
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlinks'] })
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-overview'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteShortLink(id),
    onSuccess: () => {
      message.success(isEn ? 'Short link deleted' : '短链已删除')
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlinks'] })
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-overview'] })
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-domains'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({
      domainId: defaultDomainId,
      groupTag: 'GENERAL',
      redirectCode: 302,
      codeLength: 7,
      readableCodeOnly: false,
      passQueryParams: false,
    })
    setModalOpen(true)
  }

  const openEdit = (row: ShortLinkView) => {
    setEditing(row)
    form.setFieldsValue({
      domainId: row.domainId,
      targetUrl: row.targetUrl,
      title: row.title,
      customCode: row.shortCode,
      groupTag: row.groupTag,
      redirectCode: row.redirectCode,
      passQueryParams: row.passQueryParams,
      utmSource: row.utmSource,
      utmMedium: row.utmMedium,
      utmCampaign: row.utmCampaign,
      expiresAtIso: row.expiresAt ? row.expiresAt.slice(0, 16) : '',
      maxClicks: row.maxClicks ?? undefined,
    })
    setModalOpen(true)
  }

  const copyText = (val: string) => {
    void navigator.clipboard?.writeText(val)
    message.success(isEn ? 'Copied to clipboard' : '已复制到剪贴板')
  }

  const downloadQrPng = () => {
    const canvas = document.querySelector<HTMLCanvasElement>('#chuanshe-shortlink-qr canvas')
    if (!canvas || !qrTarget) return
    const url = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.download = `shortlink-${qrTarget.domainHost}-${qrTarget.shortCode}.png`
    a.href = url
    a.click()
  }

  const columns: ColumnsType<ShortLinkView> = [
    {
      title: isEn ? 'Short Link' : '短链地址',
      dataIndex: 'shortUrl',
      width: 280,
      ellipsis: true,
      render: (url: string, row) => (
        <Space size={4}>
          <Typography.Text code>{url}</Typography.Text>
          <Tooltip title={isEn ? 'Copy' : '复制短链'}>
            <Button
              type="text"
              size="small"
              icon={<CopyOutlined />}
              aria-label={isEn ? 'Copy short link' : '复制短链'}
              onClick={() => copyText(url)}
            />
          </Tooltip>
          <Tooltip title={isEn ? 'QR Code' : '二维码'}>
            <Button
              type="text"
              size="small"
              icon={<QrcodeOutlined />}
              aria-label={isEn ? 'Show QR code' : '查看二维码'}
              onClick={() => setQrTarget(row)}
            />
          </Tooltip>
        </Space>
      ),
    },
    {
      title: isEn ? 'Title' : '名称 / 备注',
      dataIndex: 'title',
      width: 170,
      ellipsis: true,
      render: (v: string) => v || '-',
    },
    {
      title: isEn ? 'Target URL' : '目标长链',
      dataIndex: 'targetUrl',
      width: 280,
      ellipsis: true,
    },
    {
      title: isEn ? 'Group' : '分组',
      dataIndex: 'groupTag',
      width: 110,
      render: (v: string) => <Tag color="geekblue">{v}</Tag>,
    },
    {
      title: 'PV / UV',
      key: 'pvuv',
      width: 120,
      render: (_, row) => (
        <Space size={4}>
          <Tag color="blue">{row.totalClicks}</Tag>
          <Tag color="cyan">{row.uniqueVisitors}</Tag>
        </Space>
      ),
    },
    {
      title: isEn ? 'State' : '状态',
      dataIndex: 'effectiveState',
      width: 115,
      render: (v: string) => {
        const meta = STATE_META[v]
        return <Tag color={meta?.color ?? 'default'}>{meta ? (isEn ? meta.en : meta.zh) : v}</Tag>
      },
    },
    {
      title: isEn ? 'Enabled' : '启停',
      key: 'enabled',
      width: 85,
      render: (_, row) => (
        <Switch
          size="small"
          disabled={!canWrite}
          checked={row.status === 'ACTIVE'}
          loading={statusMutation.isPending}
          onChange={(checked) =>
            statusMutation.mutate({ id: row.id, status: checked ? 'ACTIVE' : 'DISABLED' })
          }
        />
      ),
    },
    {
      title: isEn ? 'Validity / Cap' : '有效期 / 限次',
      key: 'limits',
      width: 185,
      ellipsis: true,
      render: (_, row) => {
        const exp = row.expiresAt
          ? new Date(row.expiresAt).toLocaleDateString()
          : isEn
            ? 'Permanent'
            : '长期有效'
        const cap = row.maxClicks ? ` · ≤${row.maxClicks}` : ''
        return `${exp}${cap}`
      },
    },
    {
      title: isEn ? 'Actions' : '操作',
      key: 'actions',
      width: 210,
      fixed: 'right',
      render: (_, row) => (
        <Space size={2}>
          <Button
            type="link"
            size="small"
            icon={<BarChartOutlined />}
            onClick={() => {
              setClicksPageNo(1)
              setStatsTarget(row)
            }}
          >
            {isEn ? 'Stats' : '统计'}
          </Button>
          {canWrite && (
            <>
              <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(row)}>
                {isEn ? 'Edit' : '编辑'}
              </Button>
              <Popconfirm
                title={
                  isEn
                    ? 'Delete this short link?'
                    : '确认删除该短链？删除后短码将被永久保留不可复用。'
                }
                onConfirm={() => deleteMutation.mutate(row.id)}
              >
                <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                  {isEn ? 'Delete' : '删除'}
                </Button>
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ]

  const clickLogColumns: ColumnsType<ShortLinkClickLogView> = [
    {
      title: isEn ? 'Time' : '访问时间',
      dataIndex: 'clickedAt',
      width: 175,
      render: (v: string) => new Date(v).toLocaleString(),
    },
    {
      title: isEn ? 'Device' : '终端',
      dataIndex: 'deviceType',
      width: 95,
      render: (v: string) => <Tag>{v}</Tag>,
    },
    {
      title: 'OS / Browser',
      key: 'ua',
      width: 150,
      render: (_, row) => `${row.osName} / ${row.browserName}`,
    },
    {
      title: 'Referer',
      dataIndex: 'refererHost',
      ellipsis: true,
    },
    {
      title: isEn ? 'Visitor Hash' : '脱敏访客标识',
      dataIndex: 'ipHash',
      width: 140,
      ellipsis: true,
      render: (v: string) => <Typography.Text code>{v.slice(0, 12)}</Typography.Text>,
    },
  ]

  const detailTrendData = useMemo(() => {
    const trends = detailStatsQuery.data?.dailyTrends ?? []
    return trends.flatMap((p) => [
      { date: p.date, metric: 'PV', value: p.pv },
      { date: p.date, metric: 'UV', value: p.uv },
    ])
  }, [detailStatsQuery.data])

  return (
    <>
      <WorkspaceList
        filters={
          <Space wrap size={8}>
            <WorkspaceSearchField label={isEn ? 'Domain' : '短链域名'}>
              <Select
                allowClear
                style={{ width: 200 }}
                placeholder={isEn ? 'All Domains' : '全部域名'}
                aria-label={isEn ? 'Domain' : '短链域名'}
                value={domainFilter}
                options={(domainsQuery.data ?? []).map((d) => ({
                  value: d.id,
                  label: d.domainHost,
                }))}
                onChange={(v) => {
                  setDomainFilter(v)
                  setPageNo(1)
                }}
              />
            </WorkspaceSearchField>
            <WorkspaceSearchField label={isEn ? 'Group' : '分组'}>
              <Select
                allowClear
                style={{ width: 135 }}
                placeholder={isEn ? 'All' : '全部'}
                aria-label={isEn ? 'Group' : '分组'}
                value={groupFilter}
                options={GROUP_OPTIONS.map((g) => ({
                  value: g.value,
                  label: isEn ? g.en : g.zh,
                }))}
                onChange={(v) => {
                  setGroupFilter(v)
                  setPageNo(1)
                }}
              />
            </WorkspaceSearchField>
            <WorkspaceSearchField label={isEn ? 'Status' : '状态'}>
              <Select
                allowClear
                style={{ width: 120 }}
                placeholder={isEn ? 'All' : '全部'}
                aria-label={isEn ? 'Status' : '状态'}
                value={statusFilter}
                options={[
                  { value: 'ACTIVE', label: isEn ? 'Active' : '已启用' },
                  { value: 'DISABLED', label: isEn ? 'Disabled' : '已停用' },
                ]}
                onChange={(v) => {
                  setStatusFilter(v)
                  setPageNo(1)
                }}
              />
            </WorkspaceSearchField>
            <WorkspaceSearchField label={isEn ? 'Keyword' : '关键词'}>
              <Input
                allowClear
                style={{ width: 230 }}
                placeholder={isEn ? 'Short code / Title / Target URL' : '短码 / 名称 / 目标长链'}
                aria-label={isEn ? 'Keyword' : '关键词'}
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onPressEnter={() => {
                  setKeyword(keywordInput.trim())
                  setPageNo(1)
                }}
              />
            </WorkspaceSearchField>
            <Button
              type="primary"
              onClick={() => {
                setKeyword(keywordInput.trim())
                setPageNo(1)
              }}
            >
              {isEn ? 'Search' : '查询'}
            </Button>
            <Button
              onClick={() => {
                setDomainFilter(undefined)
                setGroupFilter(undefined)
                setStatusFilter(undefined)
                setKeywordInput('')
                setKeyword('')
                setPageNo(1)
              }}
            >
              {isEn ? 'Reset' : '重置'}
            </Button>
          </Space>
        }
        toolbar={
          <Space size={8}>
            {canWrite && (
              <>
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                  {isEn ? 'New Short Link' : '新建短链'}
                </Button>
                <Button
                  icon={<OrderedListOutlined />}
                  onClick={() => {
                    batchForm.resetFields()
                    batchForm.setFieldsValue({ domainId: defaultDomainId, groupTag: 'GENERAL' })
                    setBatchOpen(true)
                  }}
                >
                  {isEn ? 'Batch Generate' : '批量生成'}
                </Button>
              </>
            )}
            <Button icon={<ReloadOutlined />} onClick={() => void linksQuery.refetch()}>
              {isEn ? 'Refresh' : '刷新'}
            </Button>
          </Space>
        }
        pagination={{
          mode: 'page',
          current: pageNo,
          pageSize,
          total: linksQuery.data?.total ?? 0,
          showSizeChanger: true,
          pageSizeOptions: DEFAULT_WORKSPACE_PAGE_SIZE_OPTIONS,
          onChange: (p, ps) => {
            setPageNo(ps !== pageSize ? 1 : p)
            setPageSize(ps)
          },
        }}
        pageState={{
          loading: linksQuery.isLoading,
          error: linksQuery.error,
          empty: !linksQuery.isLoading && (linksQuery.data?.records.length ?? 0) === 0,
          onRetry: () => void linksQuery.refetch(),
        }}
        table={
          <WorkspaceTable<ShortLinkView>
            rowKey="id"
            loading={linksQuery.isLoading}
            columns={columns}
            dataSource={[...(linksQuery.data?.records ?? [])]}
            scroll={{ x: 1420 }}
          />
        }
      />

      <Modal
        open={modalOpen}
        width={680}
        title={
          editing
            ? isEn
              ? 'Edit Short Link'
              : '编辑短链'
            : isEn
              ? 'Create Short Link'
              : '新建短链'
        }
        confirmLoading={saveMutation.isPending}
        onCancel={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onOk={() => void form.validateFields().then((vals) => saveMutation.mutate(vals))}
      >
        <Form form={form} layout="vertical">
          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item
              name="domainId"
              label={isEn ? 'Short-Link Domain' : '短链域名'}
              rules={[{ required: true }]}
              style={{ flex: 2 }}
            >
              <Select
                disabled={editing !== null}
                placeholder={isEn ? 'Select active domain' : '选择已激活的短链域名'}
                options={activeDomains.map((d) => ({
                  value: d.id,
                  label: `${d.baseUrl} (${d.scope === 'PLATFORM' ? (isEn ? 'Shared' : '平台共享') : (isEn ? 'Custom' : '自有域名')})`,
                }))}
              />
            </Form.Item>
            <Form.Item
              name="customCode"
              label={isEn ? 'Custom Code (Optional)' : '自定义短码（留空随机生成）'}
              style={{ flex: 1 }}
            >
              <Input disabled={editing !== null} placeholder="vip-2026" maxLength={32} />
            </Form.Item>
          </Space>

          <Form.Item
            name="targetUrl"
            label={isEn ? 'Target Long URL' : '目标长链接'}
            rules={[{ required: true, message: isEn ? 'Enter target URL' : '请输入目标长链接' }]}
          >
            <Input placeholder="https://www.example.com/campaign/2026?sku=100" />
          </Form.Item>

          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item
              name="title"
              label={isEn ? 'Title / Note' : '名称 / 备注'}
              style={{ flex: 2 }}
            >
              <Input
                placeholder={isEn ? 'Spring launch SMS link' : '春季活动短信短链'}
                maxLength={128}
              />
            </Form.Item>
            <Form.Item name="groupTag" label={isEn ? 'Group' : '业务分组'} style={{ flex: 1 }}>
              <Select
                options={GROUP_OPTIONS.map((g) => ({
                  value: g.value,
                  label: isEn ? g.en : g.zh,
                }))}
              />
            </Form.Item>
            <Form.Item
              name="redirectCode"
              label={isEn ? 'Redirect HTTP Code' : '跳转方式'}
              style={{ flex: 1 }}
            >
              <Select
                options={[
                  { value: 302, label: '302 (Found)' },
                  { value: 307, label: '307 (Temporary)' },
                  { value: 301, label: '301 (Permanent)' },
                ]}
              />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item
              name="expiresAtIso"
              label={isEn ? 'Expires At (Optional)' : '过期时间（可选，留空长期有效）'}
              style={{ flex: 1 }}
            >
              <Input type="datetime-local" />
            </Form.Item>
            <Form.Item
              name="maxClicks"
              label={isEn ? 'Max Visits Cap (Optional)' : '最大访问次数上限（可选）'}
              style={{ flex: 1 }}
            >
              <InputNumber
                min={1}
                style={{ width: '100%' }}
                placeholder={isEn ? 'Unlimited' : '不限次数'}
              />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item name="utmSource" label="utm_source" style={{ flex: 1 }}>
              <Input placeholder="sms" />
            </Form.Item>
            <Form.Item name="utmMedium" label="utm_medium" style={{ flex: 1 }}>
              <Input placeholder="shortlink" />
            </Form.Item>
            <Form.Item name="utmCampaign" label="utm_campaign" style={{ flex: 1 }}>
              <Input placeholder="launch_2026" />
            </Form.Item>
          </Space>

          <Space size={24}>
            <Form.Item
              name="passQueryParams"
              label={isEn ? 'Passthrough Query Params' : '透传短链 URL 查询参数'}
              valuePropName="checked"
              style={{ marginBottom: 0 }}
            >
              <Switch />
            </Form.Item>
            {!editing && (
              <Form.Item
                name="readableCodeOnly"
                label={isEn ? 'Avoid Confusing Chars (0/O/I/l/1)' : '剔除易混淆字符（适合短信）'}
                valuePropName="checked"
                style={{ marginBottom: 0 }}
              >
                <Switch />
              </Form.Item>
            )}
          </Space>
        </Form>
      </Modal>

      <Modal
        open={batchOpen}
        width={660}
        title={isEn ? 'Batch Generate Short Links' : '批量生成短链'}
        confirmLoading={batchMutation.isPending}
        onCancel={() => setBatchOpen(false)}
        onOk={() => void batchForm.validateFields().then((vals) => batchMutation.mutate(vals))}
      >
        <Form form={batchForm} layout="vertical">
          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item
              name="domainId"
              label={isEn ? 'Short-Link Domain' : '短链域名'}
              rules={[{ required: true }]}
              style={{ flex: 2 }}
            >
              <Select
                options={activeDomains.map((d) => ({
                  value: d.id,
                  label: d.baseUrl,
                }))}
              />
            </Form.Item>
            <Form.Item name="groupTag" label={isEn ? 'Group' : '业务分组'} style={{ flex: 1 }}>
              <Select
                options={GROUP_OPTIONS.map((g) => ({
                  value: g.value,
                  label: isEn ? g.en : g.zh,
                }))}
              />
            </Form.Item>
          </Space>
          <Form.Item
            name="rawLines"
            label={
              isEn
                ? 'One per line: TargetURL | Optional Title | Optional CustomCode'
                : '每行一条：目标长链接 | 可选名称 | 可选自定义短码'
            }
            rules={[{ required: true }]}
          >
            <Input.TextArea
              rows={7}
              placeholder={
                'https://www.brand.com/offer/1 | 渠道 A 投放\nhttps://www.brand.com/offer/2 | 渠道 B 投放 | ch-b'
              }
            />
          </Form.Item>
          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item name="utmSource" label="utm_source" style={{ flex: 1 }}>
              <Input placeholder="batch" />
            </Form.Item>
            <Form.Item name="utmMedium" label="utm_medium" style={{ flex: 1 }}>
              <Input placeholder="shortlink" />
            </Form.Item>
            <Form.Item
              name="passQueryParams"
              label={isEn ? 'Passthrough Query' : '透传参数'}
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
          </Space>
        </Form>
      </Modal>

      <Modal
        open={qrTarget !== null}
        width={360}
        title={isEn ? 'Short Link QR Code' : '短链二维码'}
        onCancel={() => setQrTarget(null)}
        footer={[
          <Button
            key="copy"
            icon={<CopyOutlined />}
            onClick={() => qrTarget && copyText(qrTarget.shortUrl)}
          >
            {isEn ? 'Copy Link' : '复制短链'}
          </Button>,
          <Button key="download" type="primary" onClick={downloadQrPng}>
            {isEn ? 'Download PNG' : '下载 PNG'}
          </Button>,
        ]}
      >
        {qrTarget && (
          <div
            id="chuanshe-shortlink-qr"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              padding: '8px 0',
            }}
          >
            <QRCode value={qrTarget.shortUrl} size={220} />
            <Typography.Text code>{qrTarget.shortUrl}</Typography.Text>
          </div>
        )}
      </Modal>

      <Drawer
        open={statsTarget !== null}
        size={740}
        title={statsTarget ? `${statsTarget.shortUrl}` : ''}
        onClose={() => setStatsTarget(null)}
      >
        {statsTarget && (
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label={isEn ? 'Target URL' : '目标长链'} span={2}>
                <Typography.Text ellipsis={{ tooltip: statsTarget.targetUrl }}>
                  {statsTarget.targetUrl}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label={isEn ? 'Total PV' : '累计点击 (PV)'}>
                {detailStatsQuery.data?.totalPv ?? statsTarget.totalClicks}
              </Descriptions.Item>
              <Descriptions.Item label={isEn ? 'Total UV' : '累计访客 (UV)'}>
                {detailStatsQuery.data?.totalUv ?? statsTarget.uniqueVisitors}
              </Descriptions.Item>
            </Descriptions>

            <Row gutter={[12, 12]}>
              <Col span={12}>
                <Card size="small">
                  <Statistic
                    title={isEn ? '14D Clicks (PV)' : '近 14 天点击 (PV)'}
                    value={detailStatsQuery.data?.windowPv ?? 0}
                  />
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small">
                  <Statistic
                    title={isEn ? '14D Visitors (UV)' : '近 14 天访客 (UV)'}
                    value={detailStatsQuery.data?.windowUv ?? 0}
                  />
                </Card>
              </Col>
            </Row>

            <Card size="small" title={isEn ? '14D Click Trend' : '近 14 天点击趋势'}>
              {detailTrendData.length > 0 ? (
                <Area
                  data={detailTrendData}
                  xField="date"
                  yField="value"
                  colorField="metric"
                  height={200}
                  axis={{ x: { labelAutoHide: true } }}
                />
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
              )}
            </Card>

            <Card
              size="small"
              title={isEn ? 'Recent Click Logs' : '最近点击明细流水'}
              extra={
                (detailClicksQuery.data?.total ?? 0) > 15 ? (
                  <Pagination
                    size="small"
                    simple
                    current={clicksPageNo}
                    pageSize={15}
                    total={detailClicksQuery.data?.total ?? 0}
                    onChange={(p: number) => setClicksPageNo(p)}
                  />
                ) : null
              }
            >
              <WorkspaceTable<ShortLinkClickLogView>
                rowKey="id"
                loading={detailClicksQuery.isLoading}
                columns={clickLogColumns}
                dataSource={[...(detailClicksQuery.data?.records ?? [])]}
                scroll={{ x: 640 }}
              />
            </Card>
          </Space>
        )}
      </Drawer>
    </>
  )
}
