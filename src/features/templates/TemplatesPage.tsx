import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import {
  DEFAULT_WORKSPACE_PAGE_SIZE,
  DEFAULT_WORKSPACE_PAGE_SIZE_OPTIONS,
  WorkspaceList,
  WorkspaceOverflowTags,
  WorkspaceSearchField,
  WorkspaceTable,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Form, Input, Modal, Popconfirm, Select, Space, Tag, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { MarkdownEditor } from '../../components/MarkdownEditor'
import { useChuansheLocale } from '../../i18n'
import {
  createTemplate,
  deleteTemplate,
  fetchTemplates,
  updateTemplate,
  type MessageTemplateView,
  type SaveMessageTemplateRequest,
} from './api'

const SOURCE_OPTIONS = [
  { value: 'AUTH_OTP', label: 'AUTH_OTP' },
  { value: 'ENTERPRISE', label: 'ENTERPRISE' },
  { value: 'SCHEDULE', label: 'SCHEDULE' },
  { value: 'RULE_ENGINE', label: 'RULE_ENGINE' },
  { value: 'AGENT', label: 'AGENT' },
  { value: 'BUSINESS', label: 'BUSINESS' },
]

const CHANNEL_OPTIONS = [
  { value: 'IN_APP', label: 'IN_APP' },
  { value: 'EMAIL', label: 'EMAIL' },
  { value: 'SMS', label: 'SMS' },
  { value: 'WEBHOOK', label: 'WEBHOOK' },
]

export function TemplatesPage() {
  const { isEn } = useChuansheLocale()
  const queryClient = useQueryClient()
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [sourceType, setSourceType] = useState<string | undefined>(undefined)
  const [recipientType, setRecipientType] = useState<string | undefined>(undefined)
  const [pageNo, setPageNo] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_WORKSPACE_PAGE_SIZE)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<MessageTemplateView | null>(null)
  const [form] = Form.useForm<SaveMessageTemplateRequest>()

  const query = useQuery({
    queryKey: ['chuanshe', 'templates', keyword, sourceType, recipientType, pageNo, pageSize],
    queryFn: () => fetchTemplates({ keyword, sourceType, recipientType, pageNo, pageSize }),
  })

  const saveMutation = useMutation({
    mutationFn: (values: SaveMessageTemplateRequest) =>
      editing ? updateTemplate(editing.id, values) : createTemplate(values),
    onSuccess: () => {
      message.success(isEn ? 'Template saved' : '模板已保存')
      setModalOpen(false)
      setEditing(null)
      form.resetFields()
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'templates'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteTemplate(id),
    onSuccess: () => {
      message.success(isEn ? 'Template deleted' : '模板已删除')
      void queryClient.invalidateQueries({ queryKey: ['chuanshe', 'templates'] })
    },
    onError: (err: Error) => message.error(err.message),
  })

  const openCreate = () => {
    setEditing(null)
    form.setFieldsValue({
      sourceType: 'ENTERPRISE',
      recipientType: 'WORKFORCE',
      channels: ['IN_APP'],
      category: 'GENERAL',
      severity: 'INFO',
      status: 'ACTIVE',
    })
    setModalOpen(true)
  }

  const openEdit = (row: MessageTemplateView) => {
    setEditing(row)
    form.setFieldsValue({
      templateCode: row.templateCode,
      nameZh: row.nameZh,
      nameEn: row.nameEn,
      sourceType: row.sourceType,
      recipientType: row.recipientType,
      channels: [...row.channels],
      category: row.category,
      severity: row.severity,
      subjectZh: row.subjectZh,
      subjectEn: row.subjectEn,
      bodyZh: row.bodyZh,
      bodyEn: row.bodyEn,
      htmlZh: row.htmlZh,
      htmlEn: row.htmlEn,
      actionUrlTemplate: row.actionUrlTemplate,
      status: row.status,
    })
    setModalOpen(true)
  }

  const columns: ColumnsType<MessageTemplateView> = [
    {
      title: isEn ? 'Code' : '模板编码',
      dataIndex: 'templateCode',
      width: 190,
      render: (val: string) => <Tag color="geekblue">{val}</Tag>,
    },
    {
      title: isEn ? 'Name' : '名称',
      dataIndex: isEn ? 'nameEn' : 'nameZh',
      width: 180,
      render: (_: string, row) => (isEn ? row.nameEn || row.nameZh : row.nameZh),
    },
    {
      title: isEn ? 'Source' : '触发源',
      dataIndex: 'sourceType',
      width: 130,
      render: (val: string) => <Tag>{val}</Tag>,
    },
    {
      title: isEn ? 'Audience' : '接收主体',
      dataIndex: 'recipientType',
      width: 120,
      render: (val: string) => (
        <Tag color={val === 'WORKFORCE' ? 'blue' : 'purple'}>
          {val === 'WORKFORCE'
            ? isEn
              ? 'Workforce'
              : '企业职员'
            : isEn
              ? 'Consumer'
              : 'C 端会员'}
        </Tag>
      ),
    },
    {
      title: isEn ? 'Channels' : '渠道',
      dataIndex: 'channels',
      width: 210,
      render: (channels: readonly string[]) => (
        <WorkspaceOverflowTags
          items={channels.map((ch) => ({ key: ch, label: ch, color: 'cyan' }))}
          maxVisible={3}
        />
      ),
    },
    {
      title: isEn ? 'Subject' : '标题模板',
      dataIndex: isEn ? 'subjectEn' : 'subjectZh',
      ellipsis: true,
      render: (_: string, row) => (isEn ? row.subjectEn || row.subjectZh : row.subjectZh),
    },
    {
      title: isEn ? 'Status' : '状态',
      dataIndex: 'status',
      width: 100,
      render: (val: string) => (
        <Tag color={val === 'ACTIVE' ? 'green' : 'default'}>{val}</Tag>
      ),
    },
    {
      title: isEn ? 'Actions' : '操作',
      key: 'actions',
      width: 130,
      fixed: 'right',
      render: (_, row) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(row)}>
            {isEn ? 'Edit' : '编辑'}
          </Button>
          <Popconfirm
            title={isEn ? 'Delete this template?' : '确认删除该模板？'}
            onConfirm={() => deleteMutation.mutate(row.id)}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              {isEn ? 'Delete' : '删除'}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      <WorkspaceList
        filters={
          <Space wrap size={8}>
            <WorkspaceSearchField label={isEn ? 'Keyword' : '关键词'}>
              <Input
                allowClear
                style={{ width: 220 }}
                placeholder={isEn ? 'Code / Name' : '模板编码或名称'}
                aria-label={isEn ? 'Keyword' : '关键词'}
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onPressEnter={() => {
                  setKeyword(keywordInput.trim())
                  setPageNo(1)
                }}
              />
            </WorkspaceSearchField>
            <WorkspaceSearchField label={isEn ? 'Source' : '触发源'}>
              <Select
                allowClear
                style={{ width: 150 }}
                placeholder={isEn ? 'Select' : '请选择'}
                aria-label={isEn ? 'Source' : '触发源'}
                options={SOURCE_OPTIONS}
                value={sourceType}
                onChange={(val) => {
                  setSourceType(val)
                  setPageNo(1)
                }}
              />
            </WorkspaceSearchField>
            <WorkspaceSearchField label={isEn ? 'Audience' : '接收主体'}>
              <Select
                allowClear
                style={{ width: 140 }}
                placeholder={isEn ? 'Select' : '请选择'}
                aria-label={isEn ? 'Audience' : '接收主体'}
                options={[
                  { value: 'WORKFORCE', label: isEn ? 'Workforce' : '企业职员' },
                  { value: 'CONSUMER', label: isEn ? 'Consumer' : 'C 端会员' },
                ]}
                value={recipientType}
                onChange={(val) => {
                  setRecipientType(val)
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
                setKeywordInput('')
                setKeyword('')
                setSourceType(undefined)
                setRecipientType(undefined)
                setPageNo(1)
              }}
            >
              {isEn ? 'Reset' : '重置'}
            </Button>
          </Space>
        }
        toolbar={
          <Space size={8}>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              {isEn ? 'New Template' : '新建模板'}
            </Button>
            <Button icon={<ReloadOutlined />} onClick={() => void query.refetch()}>
              {isEn ? 'Refresh' : '刷新'}
            </Button>
          </Space>
        }
        pagination={{
          mode: 'page',
          current: pageNo,
          pageSize,
          total: query.data?.total ?? 0,
          showSizeChanger: true,
          pageSizeOptions: DEFAULT_WORKSPACE_PAGE_SIZE_OPTIONS,
          onChange: (p, ps) => {
            setPageNo(ps !== pageSize ? 1 : p)
            setPageSize(ps)
          },
        }}
        pageState={{
          loading: query.isLoading,
          error: query.error,
          empty: !query.isLoading && (query.data?.records.length ?? 0) === 0,
          onRetry: () => void query.refetch(),
        }}
        table={
          <WorkspaceTable<MessageTemplateView>
            rowKey="id"
            loading={query.isLoading}
            columns={columns}
            dataSource={[...(query.data?.records ?? [])]}
            scroll={{ x: 1080 }}
          />
        }
      />

      <Modal
        open={modalOpen}
        width={820}
        title={
          editing
            ? isEn
              ? 'Edit Template'
              : '编辑消息模板'
            : isEn
              ? 'New Template'
              : '新建消息模板'
        }
        confirmLoading={saveMutation.isPending}
        onCancel={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onOk={() => {
          void form.validateFields().then((vals) => saveMutation.mutate(vals))
        }}
      >
        <Form form={form} layout="vertical">
          <Space style={{ display: 'flex' }} size={12} align="start">
            <Form.Item
              name="templateCode"
              label={isEn ? 'Template Code' : '模板编码'}
              rules={[{ required: true }]}
              style={{ flex: 1 }}
            >
              <Input placeholder="ORDER_PAID_NOTICE" />
            </Form.Item>
            <Form.Item
              name="nameZh"
              label={isEn ? 'Name (ZH)' : '中文名称'}
              rules={[{ required: true }]}
              style={{ flex: 1 }}
            >
              <Input />
            </Form.Item>
          </Space>
          <Space style={{ display: 'flex' }} size={12} align="start">
            <Form.Item name="sourceType" label={isEn ? 'Source' : '触发源'} style={{ flex: 1 }}>
              <Select options={SOURCE_OPTIONS} />
            </Form.Item>
            <Form.Item
              name="recipientType"
              label={isEn ? 'Audience' : '接收主体'}
              style={{ flex: 1 }}
            >
              <Select
                options={[
                  { value: 'WORKFORCE', label: 'WORKFORCE' },
                  { value: 'CONSUMER', label: 'CONSUMER' },
                ]}
              />
            </Form.Item>
            <Form.Item name="channels" label={isEn ? 'Channels' : '默认渠道'} style={{ flex: 1 }}>
              <Select mode="multiple" options={CHANNEL_OPTIONS} />
            </Form.Item>
          </Space>
          <Form.Item
            name="subjectZh"
            label={isEn ? 'Subject (ZH)' : '标题模板（支持 {{变量}}）'}
            rules={[{ required: true }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="bodyZh"
            label={isEn ? 'Body (ZH · Markdown & {{var}})' : '正文模板（支持 Markdown 与 {{变量}}）'}
            rules={[{ required: true }]}
          >
            <MarkdownEditor isEn={isEn} rows={6} />
          </Form.Item>
          <Form.Item
            name="htmlZh"
            label={isEn ? 'HTML Body (Optional)' : 'HTML 邮件正文（可选）'}
          >
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item
            name="actionUrlTemplate"
            label={isEn ? 'Action URL (Optional)' : '跳转链接（可选）'}
          >
            <Input placeholder="/xingyuan/tianji/tasks" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
