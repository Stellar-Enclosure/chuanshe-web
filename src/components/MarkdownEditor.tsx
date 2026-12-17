import {
  BoldOutlined,
  CodeOutlined,
  ItalicOutlined,
  LinkOutlined,
  OrderedListOutlined,
  TableOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import { Button, Input, Segmented, Space, Tooltip } from 'antd'
import type { TextAreaRef } from 'antd/es/input/TextArea'
import { useRef, useState } from 'react'
import { MarkdownContent } from './MarkdownContent'

export interface MarkdownEditorProps {
  readonly value?: string
  readonly onChange?: (next: string) => void
  readonly isEn?: boolean
  readonly rows?: number
  readonly placeholder?: string
  readonly id?: string
}

type EditorMode = 'write' | 'split' | 'preview'

export function MarkdownEditor({
  value = '',
  onChange,
  isEn = false,
  rows = 6,
  placeholder,
  id,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<EditorMode>('split')
  const textAreaRef = useRef<TextAreaRef | null>(null)

  const applyFormat = (prefix: string, suffix = '', fallbackText = '') => {
    const el = textAreaRef.current?.resizableTextArea?.textArea
    const current = value ?? ''
    if (!el) {
      onChange?.(`${current}${current && !current.endsWith('\n') ? '\n' : ''}${prefix}${fallbackText}${suffix}`)
      return
    }
    const start = el.selectionStart ?? current.length
    const end = el.selectionEnd ?? current.length
    const selected = current.slice(start, end) || fallbackText
    const next = `${current.slice(0, start)}${prefix}${selected}${suffix}${current.slice(end)}`
    onChange?.(next)
    requestAnimationFrame(() => {
      el.focus()
      const cursorStart = start + prefix.length
      el.setSelectionRange(cursorStart, cursorStart + selected.length)
    })
  }

  const insertBlock = (snippet: string) => {
    const el = textAreaRef.current?.resizableTextArea?.textArea
    const current = value ?? ''
    const start = el?.selectionStart ?? current.length
    const end = el?.selectionEnd ?? current.length
    const needsLeadingNewline = start > 0 && current[start - 1] !== '\n'
    const prefix = needsLeadingNewline ? '\n' : ''
    const next = `${current.slice(0, start)}${prefix}${snippet}${current.slice(end)}`
    onChange?.(next)
    requestAnimationFrame(() => {
      if (!el) return
      el.focus()
      const pos = start + prefix.length + snippet.length
      el.setSelectionRange(pos, pos)
    })
  }

  const minHeight = Math.max(132, rows * 22 + 16)

  return (
    <div
      style={{
        border: '1px solid #d9d9d9',
        borderRadius: 8,
        overflow: 'hidden',
        background: '#ffffff',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          padding: '6px 10px',
          background: '#fafafa',
          borderBottom: '1px solid #f0f0f0',
        }}
      >
        <Space size={2} wrap>
          <Tooltip title={isEn ? 'Heading' : '标题'}>
            <Button
              size="small"
              type="text"
              disabled={mode === 'preview'}
              aria-label={isEn ? 'Heading' : '标题'}
              onClick={() => insertBlock(isEn ? '## Heading\n' : '## 标题\n')}
            >
              H2
            </Button>
          </Tooltip>
          <Tooltip title={isEn ? 'Bold' : '加粗'}>
            <Button
              size="small"
              type="text"
              icon={<BoldOutlined />}
              disabled={mode === 'preview'}
              aria-label={isEn ? 'Bold' : '加粗'}
              onClick={() => applyFormat('**', '**', isEn ? 'bold text' : '加粗文本')}
            />
          </Tooltip>
          <Tooltip title={isEn ? 'Italic' : '斜体'}>
            <Button
              size="small"
              type="text"
              icon={<ItalicOutlined />}
              disabled={mode === 'preview'}
              aria-label={isEn ? 'Italic' : '斜体'}
              onClick={() => applyFormat('*', '*', isEn ? 'italic text' : '斜体文本')}
            />
          </Tooltip>
          <Tooltip title={isEn ? 'Bullet List' : '无序列表'}>
            <Button
              size="small"
              type="text"
              icon={<UnorderedListOutlined />}
              disabled={mode === 'preview'}
              aria-label={isEn ? 'Bullet List' : '无序列表'}
              onClick={() => insertBlock(isEn ? '- Item 1\n- Item 2\n' : '- 列表项 1\n- 列表项 2\n')}
            />
          </Tooltip>
          <Tooltip title={isEn ? 'Numbered List' : '有序列表'}>
            <Button
              size="small"
              type="text"
              icon={<OrderedListOutlined />}
              disabled={mode === 'preview'}
              aria-label={isEn ? 'Numbered List' : '有序列表'}
              onClick={() => insertBlock(isEn ? '1. Step 1\n2. Step 2\n' : '1. 步骤一\n2. 步骤二\n')}
            />
          </Tooltip>
          <Tooltip title={isEn ? 'Code' : '代码'}>
            <Button
              size="small"
              type="text"
              icon={<CodeOutlined />}
              disabled={mode === 'preview'}
              aria-label={isEn ? 'Code' : '代码'}
              onClick={() => applyFormat('`', '`', 'code')}
            />
          </Tooltip>
          <Tooltip title={isEn ? 'Link' : '链接'}>
            <Button
              size="small"
              type="text"
              icon={<LinkOutlined />}
              disabled={mode === 'preview'}
              aria-label={isEn ? 'Link' : '链接'}
              onClick={() => applyFormat('[', '](https://example.org)', isEn ? 'link text' : '链接文字')}
            />
          </Tooltip>
          <Tooltip title={isEn ? 'Table' : '表格'}>
            <Button
              size="small"
              type="text"
              icon={<TableOutlined />}
              disabled={mode === 'preview'}
              aria-label={isEn ? 'Table' : '表格'}
              onClick={() =>
                insertBlock(
                  isEn
                    ? '| Item | Value |\n| --- | --- |\n| Key | Val |\n'
                    : '| 项目 | 说明 |\n| --- | --- |\n| 示例 | 内容 |\n',
                )
              }
            />
          </Tooltip>
        </Space>

        <Segmented<EditorMode>
          size="small"
          value={mode}
          onChange={setMode}
          options={[
            { label: isEn ? 'Edit' : '编辑', value: 'write' },
            { label: isEn ? 'Split' : '分栏', value: 'split' },
            { label: isEn ? 'Preview' : '预览', value: 'preview' },
          ]}
        />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: mode === 'split' ? '1fr 1fr' : '1fr',
        }}
      >
        {mode !== 'preview' && (
          <Input.TextArea
            ref={textAreaRef}
            id={id}
            variant="borderless"
            rows={rows}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            placeholder={
              placeholder ??
              (isEn
                ? 'Supports Markdown (# heading, **bold**, - list, `code`, [link](https://...))'
                : '支持 Markdown 格式（# 标题、**加粗**、- 列表、`代码`、[链接](https://...)）')
            }
            style={{
              minHeight,
              resize: 'vertical',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontSize: 13,
              lineHeight: 1.6,
              padding: '10px 12px',
              ...(mode === 'split' ? { borderRight: '1px solid #f0f0f0' } : {}),
            }}
          />
        )}

        {mode !== 'write' && (
          <div
            data-testid="markdown-editor-preview"
            style={{
              minHeight,
              maxHeight: 280,
              overflowY: 'auto',
              padding: '10px 12px',
              background: '#fcfcfc',
            }}
          >
            <MarkdownContent
              content={value}
              emptyText={isEn ? 'Markdown preview' : 'Markdown 实时预览'}
            />
          </div>
        )}
      </div>
    </div>
  )
}
