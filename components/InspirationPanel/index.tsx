'use client'

import { ConceptMap } from './ConceptMap'
import { PassageCard } from './PassageCard'
import { ImageryGrid } from './ImageryGrid'
import { MoodPalette } from './MoodPalette'
import { SearchState } from '@/lib/useSearch'

interface Props {
  state: SearchState
  onRefresh: () => void
  onNodeClick: (label: string) => void
  onLockToggle: (id: string) => void
}

export function InspirationPanel({ state, onRefresh, onNodeClick, onLockToggle }: Props) {
  return (
    <aside style={{
      width: 360, display: 'flex', flexDirection: 'column',
      borderLeft: '1px solid var(--border)', background: 'var(--bg)', flexShrink: 0,
      overflow: 'hidden',
    }}>
      {/* Panel header */}
      <div style={{
        height: 36, borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', padding: '0 14px', gap: 0, flexShrink: 0,
        background: 'var(--surface)',
      }}>
        <span style={{ fontSize: 10, letterSpacing: 1.8, textTransform: 'uppercase', color: 'var(--text-primary)', borderBottom: '2px solid var(--accent)', paddingBottom: 2 }}>
          Throughlines
        </span>
        <div style={{ flex: 1 }} />
        <button
          onClick={onRefresh}
          style={{
            fontSize: 10, color: 'var(--text-muted)', letterSpacing: 1,
            textTransform: 'uppercase', padding: '3px 8px',
            border: '1px solid var(--border)', borderRadius: 4,
          }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Pinned concept map */}
      <ConceptMap data={state.conceptMap} onNodeClick={onNodeClick} updating={state.syncing} />

      {/* Scrollable cards */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {state.passages.map(p => (
          <PassageCard
            key={p.id}
            passage={p}
            locked={state.lockedIds.has(p.id)}
            onLockToggle={() => onLockToggle(p.id)}
          />
        ))}
        {state.images.length > 0 && <ImageryGrid images={state.images} />}
        {state.mood && <MoodPalette data={state.mood} />}
        {state.passages.length === 0 && !state.syncing && (
          <p style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', marginTop: 24 }}>
            Nothing found this time — try refreshing
          </p>
        )}
      </div>
    </aside>
  )
}
