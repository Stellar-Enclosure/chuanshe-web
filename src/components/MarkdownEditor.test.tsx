import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { MarkdownEditor } from './MarkdownEditor'

function ControlledEditor({ initial = '' }: { readonly initial?: string }) {
  const [val, setVal] = useState(initial)
  return <MarkdownEditor value={val} onChange={setVal} isEn={false} />
}

describe('MarkdownEditor', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders live Markdown preview with GFM table/lists and blocks unsafe javascript links', () => {
    render(
      <ControlledEditor
        initial={
          '## 维护通知\n\n- 状态：**进行中**\n- 代码：`release-01`\n\n| 模块 | 结果 |\n| --- | --- |\n| 传舍 | 正常 |\n\n[官网](https://example.org) [危险](javascript:alert(1))'
        }
      />,
    )

    const preview = screen.getByTestId('markdown-editor-preview')
    expect(within(preview).getByRole('heading', { name: '维护通知', level: 2 })).toBeInTheDocument()
    expect(within(preview).getByText('进行中').tagName).toBe('STRONG')
    expect(within(preview).getByText('release-01').tagName).toBe('CODE')
    expect(within(preview).getByText('传舍')).toBeInTheDocument()
    expect(within(preview).getByRole('link', { name: '官网' })).toHaveAttribute('href', 'https://example.org')
    expect(within(preview).queryByRole('link', { name: '危险' })).not.toBeInTheDocument()
  })

  it('inserts bold Markdown via toolbar button and updates preview', () => {
    render(<ControlledEditor initial="" />)

    fireEvent.click(screen.getByRole('button', { name: '加粗' }))
    const preview = screen.getByTestId('markdown-editor-preview')
    expect(within(preview).getByText('加粗文本').tagName).toBe('STRONG')
  })
})
