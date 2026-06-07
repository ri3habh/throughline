interface Props {
  syncing: boolean
  searchTerms: string[]
  sourcesActive: number
  sourcesTotal: number
}

export function StatusBar({ syncing, searchTerms, sourcesActive, sourcesTotal }: Props) {
  return (
    <footer style={{
      height: 26, background: 'var(--surface)', borderTop: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', padding: '0 20px', gap: 16, flexShrink: 0,
    }}>
      <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
        <span style={{
          width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
          background: syncing ? '#A8B890' : 'var(--border)',
          transition: 'background 0.3s',
        }} />
        {syncing ? 'Searching...' : 'Up to date'}
      </span>
      {searchTerms.length > 0 && (
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
          {searchTerms.join(' · ')}
        </span>
      )}
      <div style={{ flex: 1 }} />
      {sourcesTotal > 0 && (
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
          {sourcesActive} of {sourcesTotal} sources
        </span>
      )}
    </footer>
  )
}
