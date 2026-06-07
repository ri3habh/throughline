import { describe, it, expect, vi, beforeAll } from 'vitest'

// Mock all external services so the test is fast and offline
vi.mock('@/lib/agents/sources/claude', () => ({
  claudeSource: vi.fn().mockResolvedValue({
    themes: ['isolation', 'vigil'],
    conceptMap: {
      nodes: [
        { id: 'n1', label: 'Isolation', weight: 0.9 },
        { id: 'n2', label: 'Vigil', weight: 0.6 },
      ],
      edges: [{ source: 'n1', target: 'n2', label: 'leads to' }],
    },
    passages: [{ id: 'p1', quote: 'I am alone', author: 'de Beauvoir', work: 'The Woman Destroyed', year: 1967, tags: ['isolation'], source: 'ai' }],
    moodPalette: { colors: ['#4A6070', '#7A8C9A'], emotion: 'melancholic' },
    imageQuery: 'isolation solitude',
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

describe('search pipeline integration', () => {
  it('returns concept_map, passages, mood, done in order', async () => {
    const types: string[] = []
    for await (const event of orchestrate({ content: 'The lighthouse keeper watched the storm.' })) {
      types.push(event.type)
    }
    const mapIdx = types.indexOf('concept_map')
    const passIdx = types.indexOf('passages')
    const moodIdx = types.indexOf('mood')
    const doneIdx = types.indexOf('done')
    expect(mapIdx).toBeLessThan(passIdx)
    expect(passIdx).toBeLessThan(doneIdx)
    expect(moodIdx).toBeLessThan(doneIdx)
    expect(types[types.length - 1]).toBe('done')
  })

  it('concept_map data matches Claude output', async () => {
    const events = []
    for await (const event of orchestrate({ content: 'test' })) events.push(event)
    const mapEvent = events.find(e => e.type === 'concept_map')
    expect((mapEvent?.data as any).nodes[0].label).toBe('Isolation')
  })
})
