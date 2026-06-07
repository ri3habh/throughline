'use client'
import { ThemeSwitcher } from './ThemeSwitcher'

interface Props {
  title: string
  onTitleChange: (t: string) => void
  onUploadClick: () => void
  wordCount: number
}

export function TopBar({ title, onTitleChange, onUploadClick, wordCount }: Props) {
  return (
    <header style={{
      height: 44, background: 'var(--surface)', borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', padding: '0 20px', gap: 16, flexShrink: 0,
    }}>
      <span style={{ fontSize: 14, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
        Throughline
      </span>
      <input
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        style={{
          background: 'none', border: 'none', outline: 'none',
          fontSize: 13, color: 'var(--text-muted)', letterSpacing: 0.5,
          fontFamily: 'inherit',
        }}
        placeholder="Untitled"
      />
      <div style={{ flex: 1 }} />
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{wordCount} words</span>
      <button
        onClick={onUploadClick}
        style={{
          fontSize: 11, color: 'var(--text-muted)', letterSpacing: 1,
          textTransform: 'uppercase', padding: '3px 8px',
          border: '1px solid var(--border)', borderRadius: 4,
        }}
      >
        + Archive
      </button>
      <ThemeSwitcher />
    </header>
  )
}
