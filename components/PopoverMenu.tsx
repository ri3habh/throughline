'use client'

import { BubbleMenu } from '@tiptap/react/menus'
import type { Editor } from '@tiptap/react'
import type { CSSProperties } from 'react'

interface Props {
  editor: Editor
  onAction: (text: string, action: 'echoes' | 'expand' | 'theme') => void
}

export function PopoverMenu({ editor, onAction }: Props) {
  function getSelection() {
    const { from, to } = editor.state.selection
    return editor.state.doc.textBetween(from, to, ' ')
  }

  const btn: CSSProperties = {
    fontSize: 11, color: 'var(--text-primary)', padding: '4px 9px',
    borderRadius: 5, cursor: 'pointer', letterSpacing: 0.2,
    transition: 'background 0.15s',
  }

  return (
    <BubbleMenu
      editor={editor}
      options={{ placement: 'top-start' }}
    >
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 8, boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
        padding: '4px', display: 'flex', alignItems: 'center', gap: 2,
        whiteSpace: 'nowrap',
      }}>
        <button style={btn} onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-light)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')} onClick={() => onAction(getSelection(), 'echoes')}>✦ Find echoes</button>
        <span style={{ color: 'var(--border)', padding: '0 2px' }}>·</span>
        <button style={btn} onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-light)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')} onClick={() => onAction(getSelection(), 'expand')}>↗ Expand</button>
        <span style={{ color: 'var(--border)', padding: '0 2px' }}>·</span>
        <button style={btn} onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-light)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')} onClick={() => onAction(getSelection(), 'theme')}>◎ Explore theme</button>
      </div>
    </BubbleMenu>
  )
}
