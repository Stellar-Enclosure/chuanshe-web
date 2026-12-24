import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Form } from 'antd'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../features/dispatches/api'
import { AudienceScopePicker, buildHierarchyTree } from './AudienceScopePicker'

vi.mock('../features/dispatches/api', async () => {
  const actual = await vi.importActual<typeof import('../features/dispatches/api')>(
    '../features/dispatches/api',
  )
  return {
    ...actual,
    fetchAudienceOptions: vi.fn(),
    previewAudience: vi.fn(),
  }
})

describe('AudienceScopePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('builds nested hierarchy tree safely and prevents cycle infinite recursion', () => {
    const tree = buildHierarchyTree([
      { id: 1, parentId: null, label: '华东大区' },
      { id: 2, parentId: 1, label: '上海市' },
      { id: 3, parentId: 1, label: '杭州市' },
      { id: 4, parentId: 5, label: '环节点A' },
      { id: 5, parentId: 4, label: '环节点B' },
    ])
    expect(tree).toHaveLength(2)
    expect(tree[0].title).toBe('华东大区')
    expect(tree[0].children?.map((c) => c.title)).toEqual(['上海市', '杭州市'])
  })

  it('fetches options and renders live preview count and matched staff samples', async () => {
    vi.mocked(api.fetchAudienceOptions).mockResolvedValue({
      regions: [{ id: 101, parentId: null, code: 'CN-SH', name: '上海市', levelNo: 1 }],
      orgs: [{ id: 201, parentId: null, regionId: 101, code: 'HQ', name: '星垣总部' }],
      depts: [{ id: 301, orgId: 201, parentId: null, code: 'PLAT', name: '平台治理部' }],
      staff: [
        {
          userId: '1001',
          username: 'stellar-tester',
          realName: '星垣超管',
          empNo: 'SE001',
          email: 'admin@example.com',
          mobile: '+8613800000001',
          orgId: 201,
          deptId: 301,
          extraDeptIds: [],
        },
      ],
    })
    vi.mocked(api.previewAudience).mockResolvedValue({
      resolvedTargetMode: 'SCOPED_INTERSECTION',
      matchMode: 'INTERSECTION',
      includeChildren: true,
      matchedCount: 1,
      withEmailCount: 1,
      withPhoneCount: 1,
      samples: [
        {
          userId: '1001',
          username: 'stellar-tester',
          realName: '星垣超管',
          empNo: 'SE001',
          orgName: '星垣总部',
          deptName: '平台治理部',
          hasEmail: true,
          hasPhone: true,
        },
      ],
    })

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const onCount = vi.fn()

    function Harness() {
      const [form] = Form.useForm()
      return (
        <QueryClientProvider client={queryClient}>
          <Form form={form}>
            <AudienceScopePicker
              open
              isEn={false}
              selectedChannels={['IN_APP', 'EMAIL']}
              regionIds={[101]}
              orgIds={[]}
              deptIds={[301]}
              userIds={[]}
              matchMode="INTERSECTION"
              includeChildren
              onPreviewCountChange={onCount}
            />
          </Form>
        </QueryClientProvider>
      )
    }

    render(<Harness />)

    await waitFor(() => {
      expect(screen.getByText('预计命中 1 人')).toBeInTheDocument()
    })
    expect(screen.getByText('组合交集')).toBeInTheDocument()
    expect(screen.getByText('含邮箱 1 人')).toBeInTheDocument()
    expect(screen.getByText('星垣超管 · 平台治理部')).toBeInTheDocument()
    expect(onCount).toHaveBeenCalledWith(1)
  })

  it('displays error alert with retry when directory loading fails', async () => {
    vi.mocked(api.fetchAudienceOptions).mockRejectedValueOnce(new Error('目录服务不可用'))
    vi.mocked(api.fetchAudienceOptions).mockResolvedValueOnce({
      regions: [],
      orgs: [],
      depts: [],
      staff: [],
    })

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    function Harness() {
      const [form] = Form.useForm()
      return (
        <QueryClientProvider client={queryClient}>
          <Form form={form}>
            <AudienceScopePicker
              open
              isEn={false}
              selectedChannels={['IN_APP']}
              regionIds={[]}
              orgIds={[]}
              deptIds={[]}
              userIds={[]}
              matchMode="INTERSECTION"
              includeChildren
            />
          </Form>
        </QueryClientProvider>
      )
    }

    render(<Harness />)

    await waitFor(() => {
      expect(screen.getByText('目录服务不可用')).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /重试/ }))
    await waitFor(() => {
      expect(api.fetchAudienceOptions).toHaveBeenCalledTimes(2)
    })
  })
})
