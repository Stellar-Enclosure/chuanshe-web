import { CopyOutlined, EyeOutlined, ReloadOutlined } from '@ant-design/icons'
import {
  DEFAULT_WORKSPACE_PAGE_SIZE,
  DEFAULT_WORKSPACE_PAGE_SIZE_OPTIONS,
  WorkspaceList,
  WorkspaceSearchField,
  WorkspaceTable,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { useQuery } from '@tanstack/react-query'
import {
  Button,
  Descriptions,
  Drawer,
  Input,
  Select,
  Space,
  Tag,
  Typography,
  message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { useChuansheLocale } from '../../i18n'
import { fetchSandboxMessages, type SandboxMessageView } from './api'

export function SandboxPage() {
  const { isEn } = useChuansheLocale()
  const [channel, setChannel] = useState<string | undefined>(undefined)
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [pageNo, setPageNo] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_WORKSPACE_PAGE_SIZE)
  const [selected, setSelected] = useState<SandboxMessageView | null>(null)

  const query = useQuery({
    queryKey: ['chuanshe', 'sandbox', channel, keyword, pageNo, pageSize],
    queryFn: () => fetchSandboxMessages({ channel, keyword, pageNo, pageSize }),
  })

  const copyOtp = (code: string) => {
    void navigator.clipboard?.writeText(code)
    message.success(isEn ? `Copied OTP: ${code}` : `已复制验证码：${code}`)
  }

  const columns: ColumnsType<SandboxMessageView> = [
    { title: 'ID', dataIndex: 'id', width: 76 },
    {
      title: isEn ? 'Channel' : '渠道',
      dataIndex: 'channel',
      width: 100,
      render: (v: string) => <Tag color={v === 'SMS' ? 'cyan' : 'gold'}>{v}</Tag>,
    },
    {
      title: isEn ? 'Destination' : '目标号码 / 邮箱',
      dataIndex: 'destination',
      width: 220,
      ellipsis: true,
    },
    {
      title: isEn ? 'OTP' : '验证码',
      dataIndex: 'extractedOtp',
      width: 130,
      render: (v: string) =>
        v ? (
          <Space size={4}>
            <Tag color="blue">{v}</Tag>
            <Button
              type="text"
              size="small"
              icon={<CopyOutlined />}
              aria-label={isEn ? 'Copy OTP' : '复制验证码'}
              onClick={() => copyOtp(v)}
            />
          </Space>
        ) : (
          '-'
        ),
    },
    { title: isEn ? 'Subject' : '主题', dataIndex: 'subject', width: 220, ellipsis: true },
    { title: isEn ? 'Content' : '内容', dataIndex: 'contentText', ellipsis: true },
    {
      title: isEn ? 'Reason' : '路由原因',
      dataIndex: 'routeReason',
      width: 170,
      render: (v: string) => <Tag>{v}</Tag>,
    },
    {
      title: isEn ? 'Created At' : '时间',
      dataIndex: 'createdAt',
      width: 185,
      render: (v: string) => (v ? new Date(v).toLocaleString() : '-'),
    },
    {
      title: isEn ? 'Actions' : '操作',
      key: 'actions',
      width: 90,
      fixed: 'right',
      render: (_, row) => (
        <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setSelected(row)}>
          {isEn ? 'View' : '详情'}
        </Button>
      ),
    },
  ]

  return (
    <>
      <WorkspaceList
        filters={
          <Space wrap size={8}>
            <WorkspaceSearchField label={isEn ? 'Channel' : '渠道'}>
              <Select
                allowClear
                style={{ width: 150 }}
                placeholder={isEn ? 'Select' : '请选择'}
                aria-label={isEn ? 'Channel' : '渠道'}
                options={[
                  { value: 'SMS', label: isEn ? 'SMS (Simulated)' : '模拟短信 (SMS)' },
                  { value: 'EMAIL', label: isEn ? 'Email (Sandbox)' : '沙箱邮件 (EMAIL)' },
                ]}
                value={channel}
                onChange={(v) => {
                  setChannel(v)
                  setPageNo(1)
                }}
              />
            </WorkspaceSearchField>
            <WorkspaceSearchField label={isEn ? 'Keyword' : '关键词'}>
              <Input
                allowClear
                style={{ width: 240 }}
                placeholder={isEn ? 'Phone / Email / OTP / Content' : '手机号 / 邮箱 / 验证码 / 内容'}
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
                setChannel(undefined)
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
          <Button icon={<ReloadOutlined />} onClick={() => void query.refetch()}>
            {isEn ? 'Refresh' : '刷新'}
          </Button>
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
          <WorkspaceTable<SandboxMessageView>
            rowKey="id"
            loading={query.isLoading}
            columns={columns}
            dataSource={[...(query.data?.records ?? [])]}
            scroll={{ x: 1220 }}
          />
        }
      />

      <Drawer
        open={selected !== null}
        size={560}
        title={selected?.subject || (isEn ? 'Sandbox Message' : '沙箱消息详情')}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label={isEn ? 'Channel' : '渠道'}>
                <Tag color={selected.channel === 'SMS' ? 'cyan' : 'gold'}>{selected.channel}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label={isEn ? 'Destination' : '目标地址'}>
                {selected.destination}
              </Descriptions.Item>
              {selected.extractedOtp && (
                <Descriptions.Item label={isEn ? 'Extracted OTP' : '验证码'}>
                  <Space>
                    <Typography.Text strong copyable>
                      {selected.extractedOtp}
                    </Typography.Text>
                  </Space>
                </Descriptions.Item>
              )}
              <Descriptions.Item label={isEn ? 'Route Reason' : '路由原因'}>
                {selected.routeReason}
              </Descriptions.Item>
              <Descriptions.Item label="Task ID">{selected.taskId}</Descriptions.Item>
              <Descriptions.Item label={isEn ? 'Created At' : '时间'}>
                {new Date(selected.createdAt).toLocaleString()}
              </Descriptions.Item>
            </Descriptions>

            <div>
              <Typography.Text strong>{isEn ? 'Plain Text' : '纯文本内容'}</Typography.Text>
              <pre
                style={{
                  marginTop: 8,
                  padding: 12,
                  background: '#f8fafc',
                  borderRadius: 8,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {selected.contentText}
              </pre>
            </div>

            {selected.contentHtml && (
              <div>
                <Typography.Text strong>
                  {isEn ? 'HTML Preview' : 'HTML 邮件预览'}
                </Typography.Text>
                <iframe
                  title="sandbox-email-preview"
                  sandbox=""
                  srcDoc={selected.contentHtml}
                  style={{
                    width: '100%',
                    height: 300,
                    marginTop: 8,
                    border: '1px solid #e5e7eb',
                    borderRadius: 8,
                  }}
                />
              </div>
            )}
          </Space>
        )}
      </Drawer>
    </>
  )
}
