import { MoodPalette as MoodPaletteData } from '@/lib/types'

interface Props { data: MoodPaletteData }

export function MoodPalette({ data }: Props) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 14px' }}>
      <div style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
        Mood Palette — <span style={{ fontStyle: 'italic', textTransform: 'none', letterSpacing: 0 }}>{data.emotion}</span>
      </div>
      <div style={{ display: 'flex', height: 28, borderRadius: 4, overflow: 'hidden', gap: 2 }}>
        {data.colors.map((color, i) => (
          <div key={i} style={{ flex: 1, background: color, borderRadius: 3 }} title={color} />
        ))}
      </div>
    </div>
  )
}
