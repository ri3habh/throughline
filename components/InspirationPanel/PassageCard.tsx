'use client'

import { useState } from 'react'
import { Passage } from '@/lib/types'

interface Props { passage: Passage; locked: boolean; onLockToggle: () => void }

export function PassageCard({ passage, locked, onLockToggle }: Props) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 8, padding: '12px 14px', position: 'relative',
    }}>
      <button
        onClick={onLockToggle}
        title={locked ? 'Unpin' : 'Pin this card'}
        style={{
          position: 'absolute', top: 10, right: 10,
          fontSize: 11, color: locked ? 'var(--accent)' : 'var(--border)',
          padding: 2,
        }}
      >
        {locked ? '⊙' : '○'}
      </button>
      <blockquote
        onClick={() => setExpanded(!expanded)}
        style={{
          fontSize: 12, lineHeight: 1.7, color: 'var(--text-primary)',
          fontStyle: 'italic', borderLeft: '2px solid var(--accent)',
          paddingLeft: 10, marginBottom: 8, cursor: 'pointer',
          display: '-webkit-box', WebkitBoxOrient: 'vertical',
          WebkitLineClamp: expanded ? 'unset' : 3, overflow: 'hidden',
        }}
      >
        "{passage.quote}"
      </blockquote>
      <p style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: 0.3 }}>
        {passage.author}{passage.work ? ` — ${passage.work}` : ''}{passage.year ? `, ${passage.year}` : ''}
      </p>
      {passage.tags.length > 0 && (
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 7 }}>
          {passage.tags.map(tag => (
            <span key={tag} style={{
              fontSize: 9, letterSpacing: 1, textTransform: 'uppercase',
              background: 'var(--accent-light)', color: 'var(--text-muted)',
              padding: '2px 6px', borderRadius: 10,
            }}>{tag}</span>
          ))}
        </div>
      )}
    </div>
  )
}
