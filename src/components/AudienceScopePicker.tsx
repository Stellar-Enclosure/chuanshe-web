import { ReloadOutlined } from '@ant-design/icons'
import { WorkspaceOverflowTags } from '@stellar-enclosure/stellar-enclosure-web-shared'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Col, Form, Row, Segmented, Select, Space, Spin, Switch, Tag, TreeSelect } from 'antd'
import type { DefaultOptionType } from 'antd/es/select'
import { useEffect, useMemo } from 'react'
import {
  fetchAudienceOptions,
  previewAudience,
  type AudienceOptionsView,
  type TargetScopeRequest,
} from '../features/dispatches/api'

export interface TreeOptionNode {
  value: number
  title: string
  children?: TreeOptionNode[]
}

interface FlatTreeInput {
  readonly id: number
  readonly parentId?: number | null
  readonly label: string
}

export function buildHierarchyTree(items: readonly FlatTreeInput[]): TreeOptionNode[] {
  const byId = new Map<number, FlatTreeInput>()
  const childrenMap = new Map<number, FlatTreeInput[]>()
  for (const item of items) {
    byId.set(item.id, item)
  }
  const roots: FlatTreeInput[] = []
  for (const item of items) {
    const pid = item.parentId
    if (pid != null && pid !== item.id && byId.has(pid)) {
      const list = childrenMap.get(pid) ?? []
      list.push(item)
      childrenMap.set(pid, list)
    } else {
      roots.push(item)
    }
  }

  const visited = new Set<number>()
  const buildNode = (item: FlatTreeInput): TreeOptionNode => {
    visited.add(item.id)
    const rawChildren = childrenMap.get(item.id) ?? []
    const children = rawChildren.filter((c) => !visited.has(c.id)).map(buildNode)
    return children.length > 0
      ? { value: item.id, title: item.label, children }
      : { value: item.id, title: item.label }
  }

  const result = roots.map(buildNode)
  for (const item of items) {
    if (!visited.has(item.id)) {
      result.push(buildNode(item))
    }
  }
  return result
}

export interface AudienceScopeFormFields {
  scopeRegionIds?: number[]
  scopeOrgIds?: number[]
  scopeDeptIds?: number[]
  scopeUserIds?: string[]
  scopeMatchMode?: 'INTERSECTION' | 'UNION'
  scopeIncludeChildren?: boolean
}

export interface AudienceScopePickerProps {
  readonly open: boolean
  readonly isEn: boolean
  readonly selectedChannels: readonly string[]
  readonly regionIds: readonly number[]
  readonly orgIds: readonly number[]
  readonly deptIds: readonly number[]
  readonly userIds: readonly string[]
  readonly matchMode: 'INTERSECTION' | 'UNION'
  readonly includeChildren: boolean
  readonly onPreviewCountChange?: (count: number | null) => void
}

export function AudienceScopePicker({
  open,
  isEn,
  selectedChannels,
  regionIds,
  orgIds,
  deptIds,
  userIds,
  matchMode,
  includeChildren,
  onPreviewCountChange,
}: AudienceScopePickerProps) {
  const optionsQuery = useQuery<AudienceOptionsView>({
    queryKey: ['chuanshe', 'audience-options'],
    queryFn: fetchAudienceOptions,
    enabled: open,
    staleTime: 60_000,
  })

  const hasSelection =
    regionIds.length > 0 || orgIds.length > 0 || deptIds.length > 0 || userIds.length > 0

  const scopePayload = useMemo<TargetScopeRequest>(
    () => ({
      regionIds,
      orgIds,
      deptIds,
      userIds,
      matchMode,
      includeChildren,
    }),
    [regionIds, orgIds, deptIds, userIds, matchMode, includeChildren],
  )

  const previewQuery = useQuery({
    queryKey: [
      'chuanshe',
      'audience-preview',
      regionIds.join(','),
      orgIds.join(','),
      deptIds.join(','),
      userIds.join(','),
      matchMode,
      includeChildren,
    ],
    queryFn: () => previewAudience(scopePayload),
    enabled: open && hasSelection,
    staleTime: 10_000,
  })

  useEffect(() => {
    if (!onPreviewCountChange) return
    if (!open || !hasSelection || previewQuery.isLoading || previewQuery.error) {
      onPreviewCountChange(null)
      return
    }
    onPreviewCountChange(previewQuery.data?.matchedCount ?? null)
  }, [open, hasSelection, previewQuery.isLoading, previewQuery.error, previewQuery.data?.matchedCount, onPreviewCountChange])

  const regionTree = useMemo(
    () =>
      buildHierarchyTree(
        (optionsQuery.data?.regions ?? []).map((r) => ({
          id: r.id,
          parentId: r.parentId,
          label: r.code ? `${r.name} (${r.code})` : r.name,
        })),
      ),
    [optionsQuery.data?.regions],
  )

  const orgNameMap = useMemo(() => {
    const map = new Map<number, string>()
    for (const org of optionsQuery.data?.orgs ?? []) {
      map.set(org.id, org.name)
    }
    return map
  }, [optionsQuery.data?.orgs])

  const orgTree = useMemo(
    () =>
      buildHierarchyTree(
        (optionsQuery.data?.orgs ?? []).map((o) => ({
          id: o.id,
          parentId: o.parentId,
          label: o.code ? `${o.name} (${o.code})` : o.name,
        })),
      ),
    [optionsQuery.data?.orgs],
  )

  const deptTree = useMemo(() => {
    const multiOrg = (optionsQuery.data?.orgs.length ?? 0) > 1
    return buildHierarchyTree(
      (optionsQuery.data?.depts ?? []).map((d) => {
        const orgName = d.orgId != null ? orgNameMap.get(d.orgId) : undefined
        const label = multiOrg && orgName ? `${d.name} · ${orgName}` : d.name
        return {
          id: d.id,
          parentId: d.parentId,
          label,
        }
      }),
    )
  }, [optionsQuery.data?.depts, optionsQuery.data?.orgs.length, orgNameMap])

  const staffOptions = useMemo<DefaultOptionType[]>(
    () =>
      (optionsQuery.data?.staff ?? []).map((s) => {
        const primaryName = s.realName || s.username
        const meta = [s.empNo, s.username, s.email].filter(Boolean).join(' / ')
        return {
          value: s.userId,
          label: meta ? `${primaryName} (${meta})` : primaryName,
        }
      }),
    [optionsQuery.data?.staff],
  )

  const activeOrgDimensions =
    (regionIds.length > 0 ? 1 : 0) + (orgIds.length > 0 ? 1 : 0) + (deptIds.length > 0 ? 1 : 0)
  const treeStrategy = includeChildren ? TreeSelect.SHOW_PARENT : TreeSelect.SHOW_ALL

  return (
    <div
      data-testid="audience-scope-picker"
      style={{
        padding: '12px 14px 4px',
        marginBottom: 16,
        borderRadius: 8,
        border: '1px solid var(--ant-color-border-secondary, #f0f0f0)',
        background: 'var(--ant-color-fill-quaternary, #fafafa)',
      }}
    >
      {optionsQuery.error && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
          title={optionsQuery.error instanceof Error ? optionsQuery.error.message : String(optionsQuery.error)}
          action={
            <Button size="small" icon={<ReloadOutlined />} onClick={() => void optionsQuery.refetch()}>
              {isEn ? 'Retry' : '重试'}
            </Button>
          }
        />
      )}

      <Row gutter={12}>
        <Col span={12}>
          <Form.Item name="scopeRegionIds" label={isEn ? 'Regions' : '地区'}>
            <TreeSelect
              treeData={regionTree}
              treeCheckable
              showSearch
              allowClear
              treeDefaultExpandAll
              treeNodeFilterProp="title"
              showCheckedStrategy={treeStrategy}
              maxTagCount="responsive"
              loading={optionsQuery.isLoading}
              placeholder={isEn ? 'Select regions (optional)' : '选择地区（可多选）'}
            />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="scopeOrgIds" label={isEn ? 'Organizations' : '组织'}>
            <TreeSelect
              treeData={orgTree}
              treeCheckable
              showSearch
              allowClear
              treeDefaultExpandAll
              treeNodeFilterProp="title"
              showCheckedStrategy={treeStrategy}
              maxTagCount="responsive"
              loading={optionsQuery.isLoading}
              placeholder={isEn ? 'Select organizations (optional)' : '选择组织（可多选）'}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={12}>
        <Col span={12}>
          <Form.Item name="scopeDeptIds" label={isEn ? 'Departments' : '部门'}>
            <TreeSelect
              treeData={deptTree}
              treeCheckable
              showSearch
              allowClear
              treeDefaultExpandAll
              treeNodeFilterProp="title"
              showCheckedStrategy={treeStrategy}
              maxTagCount="responsive"
              loading={optionsQuery.isLoading}
              placeholder={isEn ? 'Select departments (optional)' : '选择部门（可多选）'}
            />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="scopeUserIds" label={isEn ? 'Specific Staff' : '指定人员'}>
            <Select
              mode="multiple"
              showSearch
              allowClear
              optionFilterProp="label"
              maxTagCount="responsive"
              loading={optionsQuery.isLoading}
              options={staffOptions}
              placeholder={isEn ? 'Select staff (optional)' : '选择指定人员（可多选）'}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={12} align="middle" style={{ marginBottom: 8 }}>
        <Col flex="auto">
          <Form.Item
            name="scopeMatchMode"
            label={isEn ? 'Multi-Dimension Match' : '多维度组合方式'}
            style={{ marginBottom: 8 }}
          >
            <Segmented
              options={[
                {
                  value: 'INTERSECTION',
                  label: isEn ? 'Intersection (AND)' : '交集（同时满足）',
                },
                {
                  value: 'UNION',
                  label: isEn ? 'Union (OR)' : '并集（满足其一）',
                },
              ]}
            />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item
            name="scopeIncludeChildren"
            label={isEn ? 'Include Sub-Units' : '包含下级'}
            valuePropName="checked"
            style={{ marginBottom: 8 }}
          >
            <Switch />
          </Form.Item>
        </Col>
      </Row>

      <div
        data-testid="audience-scope-preview"
        style={{
          padding: '8px 10px',
          marginBottom: 8,
          borderRadius: 6,
          background: 'var(--ant-color-bg-container, #ffffff)',
          border: '1px dashed var(--ant-color-border, #d9d9d9)',
        }}
      >
        {!hasSelection ? (
          <Tag>{isEn ? 'Select at least one region, org, dept, or staff member' : '请至少选择一个地区、组织、部门或人员'}</Tag>
        ) : previewQuery.isLoading ? (
          <Space size={8}>
            <Spin size="small" />
            <span>{isEn ? 'Calculating audience...' : '正在计算命中人员...'}</span>
          </Space>
        ) : previewQuery.error ? (
          <Space size={8}>
            <Tag color="red">
              {previewQuery.error instanceof Error ? previewQuery.error.message : String(previewQuery.error)}
            </Tag>
            <Button size="small" onClick={() => void previewQuery.refetch()}>
              {isEn ? 'Retry' : '重试'}
            </Button>
          </Space>
        ) : previewQuery.data ? (
          <Space orientation="vertical" size={6} style={{ width: '100%' }}>
            <Space wrap size={6}>
              <Tag color={previewQuery.data.matchedCount > 0 ? 'green' : 'warning'}>
                {isEn
                  ? `Matched: ${previewQuery.data.matchedCount}`
                  : `预计命中 ${previewQuery.data.matchedCount} 人`}
              </Tag>
              {activeOrgDimensions >= 2 && (
                <Tag color={matchMode === 'UNION' ? 'cyan' : 'purple'}>
                  {matchMode === 'UNION'
                    ? (isEn ? 'Union' : '组合并集')
                    : (isEn ? 'Intersection' : '组合交集')}
                </Tag>
              )}
              {selectedChannels.includes('EMAIL') && (
                <Tag color={previewQuery.data.withEmailCount > 0 ? 'blue' : 'default'}>
                  {isEn
                    ? `With Email: ${previewQuery.data.withEmailCount}`
                    : `含邮箱 ${previewQuery.data.withEmailCount} 人`}
                </Tag>
              )}
              {selectedChannels.includes('SMS') && (
                <Tag color={previewQuery.data.withPhoneCount > 0 ? 'blue' : 'default'}>
                  {isEn
                    ? `With Phone: ${previewQuery.data.withPhoneCount}`
                    : `含手机 ${previewQuery.data.withPhoneCount} 人`}
                </Tag>
              )}
            </Space>
            {previewQuery.data.samples.length > 0 && (
              <WorkspaceOverflowTags
                items={previewQuery.data.samples.map((s) => ({
                  key: s.userId,
                  label: s.deptName ? `${s.realName} · ${s.deptName}` : s.realName,
                }))}
                maxVisible={6}
              />
            )}
          </Space>
        ) : null}
      </div>
    </div>
  )
}
