import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/agents/sources/claude', () => ({
  claudeSource: vi.fn().mockResolvedValue({
    themes: ['solitude'],
    conceptMap: { nodes: [{ id: 'n1', label: 'Solitude', weight: 0.9 }], edges: [] },
    passages: [{ id: 'p1', quote: 'test', author: 'A', work: 'B', tags: [], source: 'ai' }],
    moodPalette: { colors: ['#000'], emotion: 'dark' },
    imageQuery: 'solitude sea',
  }),
}))

vi.mock('@/lib/agents/sources/tavily', () => ({
  tavilySource: vi.fn().mockResolvedValue({ passages: [] }),
}))

vi.mock('@/lib/agents/sources/vector', () => ({
  vectorSource: vi.fn().mockResolvedValue({ passages: [] }),
}))

vi.mock('@/lib/agents/sources/unsplash', () => ({
  fetchImages: vi.fn().mockResolvedValue([]),
}))

import { orchestrate } from '@/lib/agents/orchestrator'

describe('orchestrate', () => {
  it('yields concept_map before passages', async () => {
    const events = []
    for await (const e of orchestrate({ content: 'test content' })) {
      events.push(e.type)
    }
    const mapIdx = events.indexOf('concept_map')
    const passIdx = events.indexOf('passages')
    expect(mapIdx).toBeGreaterThanOrEqual(0)
    expect(passIdx).toBeGreaterThan(mapIdx)
  })

  it('always yields done as the last event', async () => {
    const events = []
    for await (const e of orchestrate({ content: 'test' })) {
      events.push(e.type)
    }
    expect(events[events.length - 1]).toBe('done')
  })

  it('deduplicates passages by quote content', async () => {
    const { claudeSource } = await import('@/lib/agents/sources/claude')
    vi.mocked(claudeSource).mockResolvedValueOnce({
      themes: ['t'],
      conceptMap: { nodes: [], edges: [] },
      passages: [
        { id: 'a', quote: 'same quote', author: 'A', work: 'W', tags: [], source: 'ai' },
        { id: 'b', quote: 'same quote', author: 'A', work: 'W', tags: [], source: 'ai' },
      ],
      moodPalette: { colors: [], emotion: '' },
      imageQuery: '',
    })
    const events = []
    for await (const e of orchestrate({ content: 'test' })) {
      events.push(e)
    }
    const passagesEvent = events.find(e => e.type === 'passages')
    expect((passagesEvent?.data as any[]).length).toBe(1)
  })
})
