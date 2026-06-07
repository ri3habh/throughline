'use client'

import { useEffect, useState } from 'react'

type Theme = 'ivory' | 'mist' | 'dusk'

const THEMES: { id: Theme; title: string; bg: string; border: string }[] = [
  { id: 'ivory', title: 'Warm Ivory', bg: '#F5F0E8', border: '#9B8B7A' },
  { id: 'mist',  title: 'Cool Mist',  bg: '#EDEEF2', border: '#8A8FA8' },
  { id: 'dusk',  title: 'Midnight Dusk', bg: '#1C1A24', border: '#7A7490' },
]

export function ThemeSwitcher() {
  const [active, setActive] = useState<Theme>('ivory')

  useEffect(() => {
    const saved = localStorage.getItem('theme') as Theme | null
    if (saved) apply(saved)
  }, [])

  function apply(theme: Theme) {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
    setActive(theme)
  }

  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      {THEMES.map((t) => (
        <button
          key={t.id}
          title={t.title}
          onClick={() => apply(t.id)}
          style={{
            width: 12, height: 12, borderRadius: '50%',
            background: t.bg,
            border: `1.5px solid ${active === t.id ? t.border : 'transparent'}`,
            outline: active === t.id ? `2px solid ${t.border}` : 'none',
            outlineOffset: 1,
            cursor: 'pointer',
            padding: 0,
          }}
        />
      ))}
    </div>
  )
}
