import { MailOutlined, ReloadOutlined, SendOutlined } from '@ant-design/icons'
import {
  WorkspaceList,
  WorkspaceOverflowTags,
  WorkspaceTable,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  Form,
  Input,
  Modal,
  Segmented,
  Select,
  Space,
  Switch,
  Tag,
  message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { MarkdownEditor } from '../components/MarkdownEditor'
import {
  fetchDeliveryLogs,
  fetchTasks,
  manualDispatch,
  sendTestEmail,
  type DeliveryLogView,
  type DispatchTaskView,
  type ManualDispatchRequest,
} from '../api/chuansheApi'
import { useChuansheLocale } from '../i18n/locale'

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: 'green',
  DELIVERED: 'green',
  SANDBOXED: 'gold',
  PARTIAL: 'orange',
  FAILED: 'red',
  PROCESSING: 'blue',
  ACCEPTED: 'processing',
}

interface ManualFormValues {
  sourceType: string
  recipientType: string
  targetMode: 'SINGLE' | 'BROADCAST'
  recipientId?: string
  email?: string
  phone?: string
  channels: string[]
  severity: string
  title: string
  bodyText: string
  actionUrl?: string
  async?: boolean
}

export function DispatchesPage() {
  const { isEn } = useChuansheLocale()
  const queryClient = useQueryClient()
  const [viewMode, setViewMode] = useState<'tasks' | 'logs'>('tasks')
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [channel, setChannel] = useState<string | undefined>(undefined)
  const [status, setStatus] = useState<string | undefined>(undefined)
  const [pageNo, setPageNo] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sendOpen, setSendOpen] = useState(false)
  const [testEmailOpen, setTestEmailOpen] = useState(false)
  const [sendForm] = Form.useForm<ManualFormValues>()
  const [emailForm] = Form.useForm<{ toEmail: string; subject?: string; bodyText?: string }>()
  const targetModeWatch = Form.useWatch('targetMode', sendForm)

  const tasksQuery = useQuery({
    queryKey: ['chuanshe', 'tasks', keyword, status, pageNo, pageSize],
    queryFn: () => fetchTasks({ keyword, status, pageNo, pageSize }),
    enabled: viewMode === 'tasks',
  })

  const logsQuery = useQuery({
    queryKey: ['chuanshe', 'deliveries', keyword, channel, status, pageNo, pageSize],
    queryFn: () => fetchDeliveryLogs({ keyword, channel, status, pageNo, pageSize }),
    enabled: viewMode === 'logs',
  })

  const dispatchMutation = useMutation({
    mutationFn: (vals: ManualFormValues) => {
      const req: ManualDispatchRequest = {
        sourceType: vals.sourceType,
        recipientType: vals.recipientType,
        targetMode: vals.targetMode,
        channels: vals.channels,
        severity: vals.severity,
        title: vals.title,
        bodyText: vals.bodyText,
        actionUrl: vals.actionUrl,
        async: Boolean(vals.async),
        ...(vals.targetMode === 'SINGLE'
          ? {
              recipients: [
                {
                  recipientId: vals.recipientId?.trim(),
                  email: vals.email?.trim(),
                  phone: vals.phone?.trim(),
                },
              ],
            }
          : {}),
      }
      return manualDispatch(req)
    },
    onSuccess: (res) => {
      message.success(
        res.status === 'ACCEPTED'
          ? (isEn ? 'Enqueued for RabbitMQ async delivery (ACCEPTED)' : '已入队 RabbitMQ 异步投递（ACCEPTED）')
          : (isEn ? `Dispatched (${res.status})` : `消息已投递（${res.status}）`),
      )
      setSendOpen(false)
      sendForm.resetFields()
      void queryClient.invalidateQueries({ queryKey: ['chuanshe'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const testEmailMutation = useMutation({
    mutationFn: sendTestEmail,
    onSuccess: (res) => {
      message.success(
        isEn
          ? `Test email: ${res.status} (${res.providerCode})`
          : `测试邮件结果：${res.status}（${res.providerCode}）`,
      )
      setTestEmailOpen(false)
      emailForm.resetFields()
      void queryClient.invalidateQueries({ queryKey: ['chuanshe'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const taskColumns: ColumnsType<DispatchTaskView> = [
    { title: 'Task ID', dataIndex: 'taskId', width: 220, ellipsis: true },
    {
      title: isEn ? 'Title' : '标题',
      dataIndex: 'title',
      ellipsis: true,
    },
    {
      title: isEn ? 'Source' : '触发源',
      dataIndex: 'sourceType',
      width: 120,
      render: (v: string) => <Tag>{v}</Tag>,
    },
    {
      title: isEn ? 'Audience' : '主体',
      dataIndex: 'recipientType',
      width: 110,
      render: (v: string) => <Tag color={v === 'WORKFORCE' ? 'blue' : 'purple'}>{v}</Tag>,
    },
    {
      title: isEn ? 'Mode' : '模式',
      dataIndex: 'targetMode',
      width: 110,
    },
    {
      title: isEn ? 'Channels' : '渠道',
      dataIndex: 'channels',
      width: 180,
      render: (chs: readonly string[]) => (
        <WorkspaceOverflowTags
          items={chs.map((c) => ({ key: c, label: c, color: 'cyan' }))}
          maxVisible={3}
        />
      ),
    },
    {
      title: isEn ? 'Status' : '状态',
      dataIndex: 'status',
      width: 110,
      render: (v: string) => <Tag color={STATUS_COLORS[v] ?? 'default'}>{v}</Tag>,
    },
    {
      title: isEn ? 'Result' : '结果',
      key: 'counts',
      width: 150,
      render: (_, r) => `${r.deliveredCount}/${r.sandboxedCount}/${r.failedCount}`,
    },
    {
      title: isEn ? 'Created At' : '创建时间',
      dataIndex: 'createdAt',
      width: 185,
      render: (v: string) => (v ? new Date(v).toLocaleString() : '-'),
    },
  ]

  const logColumns: ColumnsType<DeliveryLogView> = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: 'Task ID', dataIndex: 'taskId', width: 200, ellipsis: true },
    {
      title: isEn ? 'Channel' : '渠道',
      dataIndex: 'channel',
      width: 100,
      render: (v: string) => <Tag color="cyan">{v}</Tag>,
    },
    {
      title: isEn ? 'Destination' : '目标地址',
      dataIndex: 'destination',
      width: 220,
      ellipsis: true,
    },
    { title: isEn ? 'Provider' : '提供方', dataIndex: 'providerCode', width: 140 },
    {
      title: isEn ? 'Status' : '状态',
      dataIndex: 'status',
      width: 110,
      render: (v: string) => <Tag color={STATUS_COLORS[v] ?? 'default'}>{v}</Tag>,
    },
    {
      title: isEn ? 'Error / Note' : '说明',
      dataIndex: 'errorMessage',
      ellipsis: true,
      render: (v: string) => v || '-',
    },
    {
      title: isEn ? 'Delivered At' : '完成时间',
      dataIndex: 'deliveredAt',
      width: 185,
      render: (v?: string | null) => (v ? new Date(v).toLocaleString() : '-'),
    },
  ]

  const activeQuery = viewMode === 'tasks' ? tasksQuery : logsQuery

  return (
    <>
      <WorkspaceList
        filters={
          <Space wrap size={8}>
            <Segmented
              value={viewMode}
              onChange={(v) => {
                setViewMode(v as 'tasks' | 'logs')
                setPageNo(1)
              }}
              options={[
                { label: isEn ? 'Tasks' : '投递任务', value: 'tasks' },
                { label: isEn ? 'Channel Logs' : '渠道日志', value: 'logs' },
              ]}
            />
            <Input
              allowClear
              style={{ width: 220 }}
              placeholder={isEn ? 'Task ID / Title / Destination' : '任务 ID / 标题 / 目标地址'}
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onPressEnter={() => {
                setKeyword(keywordInput.trim())
                setPageNo(1)
              }}
            />
            {viewMode === 'logs' && (
              <Select
                allowClear
                style={{ width: 130 }}
                placeholder={isEn ? 'Channel' : '渠道'}
                options={[
                  { value: 'IN_APP', label: 'IN_APP' },
                  { value: 'EMAIL', label: 'EMAIL' },
                  { value: 'SMS', label: 'SMS' },
                  { value: 'WEBHOOK', label: 'WEBHOOK' },
                ]}
                value={channel}
                onChange={(v) => {
                  setChannel(v)
                  setPageNo(1)
                }}
              />
            )}
            <Select
              allowClear
              style={{ width: 130 }}
              placeholder={isEn ? 'Status' : '状态'}
              options={[
                { value: 'ACCEPTED', label: 'ACCEPTED' },
                { value: 'COMPLETED', label: 'COMPLETED' },
                { value: 'DELIVERED', label: 'DELIVERED' },
                { value: 'SANDBOXED', label: 'SANDBOXED' },
                { value: 'FAILED', label: 'FAILED' },
              ]}
              value={status}
              onChange={(v) => {
                setStatus(v)
                setPageNo(1)
              }}
            />
            <Button
              type="primary"
              onClick={() => {
                setKeyword(keywordInput.trim())
                setPageNo(1)
              }}
            >
              {isEn ? 'Search' : '查询'}
            </Button>
          </Space>
        }
        toolbar={
          <Space size={8}>
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={() => {
                sendForm.setFieldsValue({
                  sourceType: 'ENTERPRISE',
                  recipientType: 'WORKFORCE',
                  targetMode: 'BROADCAST',
                  channels: ['IN_APP'],
                  severity: 'INFO',
                  async: true,
                })
                setSendOpen(true)
              }}
            >
              {isEn ? 'Send Message' : '发送消息'}
            </Button>
            <Button icon={<MailOutlined />} onClick={() => setTestEmailOpen(true)}>
              {isEn ? 'Test Email' : '测试外发邮件'}
            </Button>
            <Button icon={<ReloadOutlined />} onClick={() => void activeQuery.refetch()}>
              {isEn ? 'Refresh' : '刷新'}
            </Button>
          </Space>
        }
        pagination={{
          mode: 'page',
          current: pageNo,
          pageSize,
          total: activeQuery.data?.total ?? 0,
          showSizeChanger: true,
          onChange: (p, ps) => {
            setPageNo(p)
            setPageSize(ps)
          },
        }}
        pageState={{
          loading: activeQuery.isLoading,
          error: activeQuery.error,
          empty: !activeQuery.isLoading && (activeQuery.data?.records.length ?? 0) === 0,
          onRetry: () => void activeQuery.refetch(),
        }}
        table={
          viewMode === 'tasks' ? (
            <WorkspaceTable<DispatchTaskView>
              rowKey="taskId"
              loading={tasksQuery.isLoading}
              columns={taskColumns}
              dataSource={[...(tasksQuery.data?.records ?? [])]}
              scroll={{ x: 1180 }}
            />
          ) : (
            <WorkspaceTable<DeliveryLogView>
              rowKey="id"
              loading={logsQuery.isLoading}
              columns={logColumns}
              dataSource={[...(logsQuery.data?.records ?? [])]}
              scroll={{ x: 1180 }}
            />
          )
        }
      />

      <Modal
        open={sendOpen}
        width={820}
        title={isEn ? 'Manual Dispatch' : '手动发送消息'}
        confirmLoading={dispatchMutation.isPending}
        onCancel={() => setSendOpen(false)}
        onOk={() => void sendForm.validateFields().then((vals) => dispatchMutation.mutate(vals))}
      >
        <Form form={sendForm} layout="vertical">
          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item name="sourceType" label={isEn ? 'Source' : '触发源'} style={{ flex: 1 }}>
              <Select
                options={[
                  { value: 'ENTERPRISE', label: 'ENTERPRISE' },
                  { value: 'SCHEDULE', label: 'SCHEDULE' },
                  { value: 'RULE_ENGINE', label: 'RULE_ENGINE' },
                  { value: 'AGENT', label: 'AGENT' },
                ]}
              />
            </Form.Item>
            <Form.Item name="recipientType" label={isEn ? 'Audience' : '接收主体'} style={{ flex: 1 }}>
              <Select
                options={[
                  { value: 'WORKFORCE', label: isEn ? 'Workforce Staff' : '企业职员' },
                  { value: 'CONSUMER', label: isEn ? 'ToC Member' : 'C 端会员' },
                ]}
              />
            </Form.Item>
            <Form.Item name="targetMode" label={isEn ? 'Target Mode' : '投递范围'} style={{ flex: 1 }}>
              <Select
                options={[
                  { value: 'BROADCAST', label: isEn ? 'Broadcast' : '全员广播' },
                  { value: 'SINGLE', label: isEn ? 'Single Target' : '指定用户' },
                ]}
              />
            </Form.Item>
          </Space>
          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item
              name="channels"
              label={isEn ? 'Channels' : '发送渠道'}
              rules={[{ required: true }]}
              style={{ flex: 2 }}
            >
              <Select
                mode="multiple"
                options={[
                  { value: 'IN_APP', label: 'IN_APP' },
                  { value: 'EMAIL', label: 'EMAIL' },
                  { value: 'SMS', label: 'SMS（模拟）' },
                ]}
              />
            </Form.Item>
            <Form.Item name="severity" label={isEn ? 'Severity' : '级别'} style={{ flex: 1 }}>
              <Select
                options={[
                  { value: 'INFO', label: 'INFO' },
                  { value: 'WARNING', label: 'WARNING' },
                  { value: 'URGENT', label: 'URGENT' },
                ]}
              />
            </Form.Item>
          </Space>
          {targetModeWatch === 'SINGLE' && (
            <Space style={{ display: 'flex' }} size={12}>
              <Form.Item name="recipientId" label={isEn ? 'Recipient ID' : '用户 ID'} style={{ flex: 1 }}>
                <Input placeholder="1001" />
              </Form.Item>
              <Form.Item name="email" label={isEn ? 'Email' : '邮箱'} style={{ flex: 1 }}>
                <Input placeholder="user@gmail.com" />
              </Form.Item>
              <Form.Item name="phone" label={isEn ? 'Phone (E.164)' : '手机号'} style={{ flex: 1 }}>
                <Input placeholder="+8613800138000" />
              </Form.Item>
            </Space>
          )}
          <Form.Item name="title" label={isEn ? 'Title' : '标题'} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="bodyText"
            label={isEn ? 'Body (Markdown)' : '正文（支持 Markdown）'}
            rules={[{ required: true }]}
          >
            <MarkdownEditor isEn={isEn} rows={7} />
          </Form.Item>
          <Form.Item name="actionUrl" label={isEn ? 'Action URL (Optional)' : '跳转路径（可选）'}>
            <Input placeholder="/xingyuan/tianji/tasks" />
          </Form.Item>
          <Form.Item
            name="async"
            label={isEn ? 'Async via RabbitMQ' : 'RabbitMQ 异步投递'}
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={testEmailOpen}
        width={480}
        title={isEn ? 'External Email Delivery Test' : '测试外发邮件'}
        confirmLoading={testEmailMutation.isPending}
        onCancel={() => setTestEmailOpen(false)}
        onOk={() => void emailForm.validateFields().then((vals) => testEmailMutation.mutate(vals))}
      >
        <Form form={emailForm} layout="vertical">
          <Form.Item
            name="toEmail"
            label={isEn ? 'Recipient Email' : '收件人邮箱'}
            rules={[{ required: true, type: 'email' }]}
          >
            <Input placeholder="name@gmail.com" />
          </Form.Item>
          <Form.Item name="subject" label={isEn ? 'Subject' : '主题'}>
            <Input placeholder="【传舍消息中心】外部邮件投递测试" />
          </Form.Item>
          <Form.Item name="bodyText" label={isEn ? 'Body' : '正文'}>
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
