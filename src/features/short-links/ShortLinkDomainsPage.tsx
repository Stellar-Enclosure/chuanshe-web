import {
  CheckCircleOutlined,
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  InfoCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import {
  useTianquanSession,
  WorkspaceList,
  WorkspaceOverflowTags,
  WorkspaceSearchField,
  WorkspaceTable,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  Descriptions,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
  message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { useChuansheLocale } from '../../i18n'
import { CHUANSHE_ACTION_CODES } from '../../permissions/codes'
import {
  createShortLinkDomain,
  deleteShortLinkDomain,
  fetchShortLinkDomains,
  updateShortLinkDomain,
  updateShortLinkDomainStatus,
  verifyShortLinkDomain,
  type SaveShortLinkDomainRequest,
  type ShortLinkDomainView,
} from './api'

interface DomainFormValues {
  domainHost?: string
  scope: 'PLATFORM' | 'TENANT'
  defaultDomain: boolean
  scheme: 'https' | 'http'
  indexRedirectUrl?: string
  notFoundRedirectUrl?: string
  allowedTargetHostsCsv?: string
  remark?: string
}

export function ShortLinkDomainsPage() {
  const { isEn } = useChuansheLocale()
  const { superAdmin, allowsAction } = useTianquanSession()
  const canWrite = allowsAction(CHUANSHE_ACTION_CODES.shortLinkDomainWrite)
  const queryClient = useQueryClient()

  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ShortLinkDomainView | null>(null)
  const [dnsGuideTarget, setDnsGuideTarget] = useState<ShortLinkDomainView | null>(null)
  const [form] = Form.useForm<DomainFormValues>()

  const domainsQuery = useQuery({
    queryKey: ['chuanshe', 'shortlink-domains', statusFilter ?? 'all'],
    queryFn: () => fetchShortLinkDomains(statusFilter),
  })

  const saveMutation = useMutation({
    mutationFn: async (vals: DomainFormValues) => {
      const allowedTargetHosts = (vals.allowedTargetHostsCsv ?? '')
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
      const payload: SaveShortLinkDomainRequest = {
        domainHost: vals.domainHost?.trim(),
        scope: vals.scope,
        defaultDomain: Boolean(vals.defaultDomain),
        scheme: vals.scheme,
        indexRedirectUrl: vals.indexRedirectUrl?.trim() ?? '',
        notFoundRedirectUrl: vals.notFoundRedirectUrl?.trim() ?? '',
        allowedTargetHosts,
        remark: vals.remark?.trim() ?? '',
      }
      return editing ? updateShortLinkDomain(editing.id, payload) : createShortLinkDomain(payload)
    },
    onSuccess: (saved) => {
      message.success(isEn ? 'Domain saved' : '短链域名已保存')
      const wasCreate = editing === null
      setModalOpen(false)
      setEditing(null)
      form.resetFields()
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-domains'] })
      if (wasCreate && saved.verifyStatus !== 'VERIFIED') {
        setDnsGuideTarget(saved)
      }
    },
    onError: (err: Error) => message.error(err.message),
  })

  const verifyMutation = useMutation({
    mutationFn: ({ id, forceApprove }: { id: string; forceApprove: boolean }) =>
      verifyShortLinkDomain(id, forceApprove),
    onSuccess: (res) => {
      message.success(
        isEn
          ? `Domain ${res.domainHost} verified and activated`
          : `域名 ${res.domainHost} 校验通过并已激活`,
      )
      setDnsGuideTarget(res)
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-domains'] })
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-overview'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'DISABLED' }) =>
      updateShortLinkDomainStatus(id, status),
    onSuccess: () => {
      message.success(isEn ? 'Domain status updated' : '域名状态已更新')
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-domains'] })
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-overview'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteShortLinkDomain(id),
    onSuccess: () => {
      message.success(isEn ? 'Domain deleted' : '短链域名已删除')
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'shortlink-domains'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const canMutateRow = (row: ShortLinkDomainView): boolean => {
    if (!canWrite) return false
    if (row.scope === 'PLATFORM' && !superAdmin) return false
    return true
  }

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({
      scope: 'TENANT',
      scheme: 'https',
      defaultDomain: false,
    })
    setModalOpen(true)
  }

  const openEdit = (row: ShortLinkDomainView) => {
    setEditing(row)
    form.setFieldsValue({
      domainHost: row.domainHost,
      scope: row.scope,
      defaultDomain: row.defaultDomain,
      scheme: row.scheme,
      indexRedirectUrl: row.indexRedirectUrl,
      notFoundRedirectUrl: row.notFoundRedirectUrl,
      allowedTargetHostsCsv: row.allowedTargetHosts.join(', '),
      remark: row.remark,
    })
    setModalOpen(true)
  }

  const copyValue = (val: string) => {
    void navigator.clipboard?.writeText(val)
    message.success(isEn ? 'Copied' : '已复制')
  }

  const columns: ColumnsType<ShortLinkDomainView> = [
    {
      title: isEn ? 'Short-Link Domain' : '短链域名',
      dataIndex: 'domainHost',
      width: 230,
      render: (_host: string, row) => (
        <Space size={6}>
          <Typography.Text strong>{row.baseUrl}</Typography.Text>
          {row.defaultDomain && <Tag color="blue">{isEn ? 'Default' : '默认'}</Tag>}
        </Space>
      ),
    },
    {
      title: isEn ? 'Scope' : '归属范围',
      dataIndex: 'scope',
      width: 120,
      render: (v: string) => (
        <Tag color={v === 'PLATFORM' ? 'purple' : 'geekblue'}>
          {v === 'PLATFORM'
            ? isEn
              ? 'Platform Shared'
              : '平台共享'
            : isEn
              ? 'Tenant Custom'
              : '租户自有'}
        </Tag>
      ),
    },
    {
      title: isEn ? 'DNS Verification' : 'DNS 校验',
      dataIndex: 'verifyStatus',
      width: 130,
      render: (v: string) => (
        <Tag color={v === 'VERIFIED' ? 'green' : v === 'FAILED' ? 'red' : 'gold'}>{v}</Tag>
      ),
    },
    {
      title: isEn ? 'Status' : '状态',
      dataIndex: 'status',
      width: 110,
      render: (v: string, row) =>
        row.verifyStatus === 'VERIFIED' && canMutateRow(row) ? (
          <Switch
            size="small"
            checked={v === 'ACTIVE'}
            loading={statusMutation.isPending}
            onChange={(checked) =>
              statusMutation.mutate({ id: row.id, status: checked ? 'ACTIVE' : 'DISABLED' })
            }
          />
        ) : (
          <Tag color={v === 'ACTIVE' ? 'green' : 'default'}>{v}</Tag>
        ),
    },
    {
      title: isEn ? 'Target Allowlist' : '目标域名白名单',
      dataIndex: 'allowedTargetHosts',
      width: 210,
      render: (hosts: readonly string[]) =>
        hosts.length > 0 ? (
          <WorkspaceOverflowTags
            items={hosts.map((h) => ({ key: h, label: h, color: 'cyan' }))}
            maxVisible={2}
          />
        ) : (
          <Typography.Text type="secondary">
            {isEn ? 'Unrestricted' : '不限公网域名'}
          </Typography.Text>
        ),
    },
    {
      title: isEn ? 'Active Links' : '关联短链数',
      dataIndex: 'activeLinkCount',
      width: 110,
    },
    {
      title: isEn ? 'Remark' : '备注',
      dataIndex: 'remark',
      ellipsis: true,
      render: (v: string) => v || '-',
    },
    {
      title: isEn ? 'Actions' : '操作',
      key: 'actions',
      width: 230,
      fixed: 'right',
      render: (_, row) => (
        <Space size={2}>
          <Button
            type="link"
            size="small"
            icon={<InfoCircleOutlined />}
            onClick={() => setDnsGuideTarget(row)}
          >
            DNS
          </Button>
          {canMutateRow(row) && (
            <>
              <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(row)}>
                {isEn ? 'Edit' : '编辑'}
              </Button>
              <Popconfirm
                title={isEn ? 'Delete this domain?' : '确认删除该短链域名？'}
                onConfirm={() => deleteMutation.mutate(row.id)}
              >
                <Button
                  type="link"
                  size="small"
                  danger
                  disabled={row.activeLinkCount > 0}
                  icon={<DeleteOutlined />}
                >
                  {isEn ? 'Delete' : '删除'}
                </Button>
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ]

  const records = domainsQuery.data ?? []

  return (
    <>
      <WorkspaceList
        filters={
          <Space wrap size={8}>
            <WorkspaceSearchField label={isEn ? 'Status' : '状态'}>
              <Select
                allowClear
                style={{ width: 140 }}
                placeholder={isEn ? 'All' : '全部'}
                aria-label={isEn ? 'Status' : '状态'}
                value={statusFilter}
                options={[
                  { value: 'ACTIVE', label: 'ACTIVE' },
                  { value: 'PENDING', label: 'PENDING' },
                  { value: 'DISABLED', label: 'DISABLED' },
                ]}
                onChange={(v) => setStatusFilter(v)}
              />
            </WorkspaceSearchField>
          </Space>
        }
        toolbar={
          <Space size={8}>
            {canWrite && (
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                {isEn ? 'Add Custom Domain' : '接入短链域名'}
              </Button>
            )}
            <Button icon={<ReloadOutlined />} onClick={() => void domainsQuery.refetch()}>
              {isEn ? 'Refresh' : '刷新'}
            </Button>
          </Space>
        }
        pageState={{
          loading: domainsQuery.isLoading,
          error: domainsQuery.error,
          empty: !domainsQuery.isLoading && records.length === 0,
          onRetry: () => void domainsQuery.refetch(),
        }}
        table={
          <WorkspaceTable<ShortLinkDomainView>
            rowKey="id"
            loading={domainsQuery.isLoading}
            columns={columns}
            dataSource={[...records]}
            scroll={{ x: 1200 }}
          />
        }
      />

      <Modal
        open={modalOpen}
        width={620}
        title={
          editing
            ? isEn
              ? `Configure Domain: ${editing.domainHost}`
              : `配置短链域名：${editing.domainHost}`
            : isEn
              ? 'Add Short-Link Domain'
              : '接入独立短链域名'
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
              name="domainHost"
              label={isEn ? 'Domain Host (No http:// or path)' : '独立短链域名（不含协议与路径）'}
              rules={[{ required: !editing }]}
              style={{ flex: 2 }}
            >
              <Input disabled={editing !== null} placeholder="go.mybrand.com" />
            </Form.Item>
            <Form.Item name="scheme" label={isEn ? 'Scheme' : '外部访问协议'} style={{ flex: 1 }}>
              <Select
                options={[
                  { value: 'https', label: 'https://' },
                  { value: 'http', label: 'http://' },
                ]}
              />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item
              name="scope"
              label={isEn ? 'Ownership Scope' : '域名归属范围'}
              style={{ flex: 1 }}
            >
              <Select
                disabled={editing !== null || !superAdmin}
                options={[
                  { value: 'TENANT', label: isEn ? 'Tenant Dedicated' : '当前租户专属' },
                  ...(superAdmin
                    ? [{ value: 'PLATFORM', label: isEn ? 'Platform Shared' : '平台全局共享' }]
                    : []),
                ]}
              />
            </Form.Item>
            <Form.Item
              name="defaultDomain"
              label={isEn ? 'Set as Default Domain' : '设为默认发链域名'}
              valuePropName="checked"
              style={{ flex: 1 }}
            >
              <Switch />
            </Form.Item>
          </Space>

          <Form.Item
            name="indexRedirectUrl"
            label={
              isEn
                ? 'Root Path "/" Redirect URL (Optional)'
                : '根路径 "/" 默认跳转地址（可选）'
            }
          >
            <Input placeholder="https://www.mybrand.com/" />
          </Form.Item>

          <Form.Item
            name="notFoundRedirectUrl"
            label={
              isEn
                ? '404 / Expired Fallback URL (Optional)'
                : '失效 / 404 兜底跳转地址（可选）'
            }
          >
            <Input placeholder="https://www.mybrand.com/404" />
          </Form.Item>

          <Form.Item
            name="allowedTargetHostsCsv"
            label={
              isEn
                ? 'Target Host Allowlist (Optional, comma-separated, supports *.brand.com)'
                : '允许跳转的目标域名白名单（可选，逗号分隔，支持 *.mybrand.com）'
            }
          >
            <Input placeholder="*.mybrand.com, mybrand.com" />
          </Form.Item>

          <Form.Item name="remark" label={isEn ? 'Remark' : '备注'}>
            <Input maxLength={200} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={dnsGuideTarget !== null}
        width={640}
        title={
          dnsGuideTarget
            ? isEn
              ? `DNS Setup & Verification: ${dnsGuideTarget.domainHost}`
              : `DNS 解析与所有权校验：${dnsGuideTarget.domainHost}`
            : ''
        }
        onCancel={() => setDnsGuideTarget(null)}
        footer={[
          <Button key="close" onClick={() => setDnsGuideTarget(null)}>
            {isEn ? 'Close' : '关闭'}
          </Button>,
          ...(dnsGuideTarget && superAdmin && dnsGuideTarget.status !== 'ACTIVE'
            ? [
                <Button
                  key="force"
                  icon={<ThunderboltOutlined />}
                  loading={verifyMutation.isPending}
                  onClick={() =>
                    verifyMutation.mutate({ id: dnsGuideTarget.id, forceApprove: true })
                  }
                >
                  {isEn ? 'Admin Force Activate (Test/Internal)' : '超管免验直接激活（内网/测试）'}
                </Button>,
              ]
            : []),
          ...(dnsGuideTarget && canMutateRow(dnsGuideTarget)
            ? [
                <Button
                  key="verify"
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  loading={verifyMutation.isPending}
                  onClick={() =>
                    verifyMutation.mutate({ id: dnsGuideTarget.id, forceApprove: false })
                  }
                >
                  {isEn ? 'Verify DNS Records' : '校验 DNS 解析'}
                </Button>,
              ]
            : []),
        ]}
      >
        {dnsGuideTarget && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={isEn ? 'Verification Status' : '当前状态'}>
              <Space size={8}>
                <Tag color={dnsGuideTarget.verifyStatus === 'VERIFIED' ? 'green' : 'gold'}>
                  {dnsGuideTarget.verifyStatus}
                </Tag>
                <Tag color={dnsGuideTarget.status === 'ACTIVE' ? 'green' : 'default'}>
                  {dnsGuideTarget.status}
                </Tag>
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="CNAME">
              <Space size={6} wrap>
                <Typography.Text code>{dnsGuideTarget.domainHost}</Typography.Text>
                <span>→</span>
                <Typography.Text code>{dnsGuideTarget.cnameTarget}</Typography.Text>
                <Button
                  type="text"
                  size="small"
                  icon={<CopyOutlined />}
                  onClick={() => copyValue(dnsGuideTarget.cnameTarget)}
                />
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="TXT (Ownership)">
              <Space orientation="vertical" size={4}>
                <Space size={6}>
                  <Typography.Text type="secondary">Host:</Typography.Text>
                  <Typography.Text code>{dnsGuideTarget.txtRecordHost}</Typography.Text>
                  <Button
                    type="text"
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={() => copyValue(dnsGuideTarget.txtRecordHost)}
                  />
                </Space>
                <Space size={6}>
                  <Typography.Text type="secondary">Value:</Typography.Text>
                  <Typography.Text code>{dnsGuideTarget.txtRecordValue}</Typography.Text>
                  <Button
                    type="text"
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={() => copyValue(dnsGuideTarget.txtRecordValue)}
                  />
                </Space>
              </Space>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </>
  )
}
