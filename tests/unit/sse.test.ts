import { describe, it, expect } from 'vitest'
import { formatSSEEvent, parseSSELine } from '@/lib/sse'

describe('SSE helpers', () => {
  it('formatSSEEvent serialises an event to data: JSON\\n\\n', () => {
    const result = formatSSEEvent({ type: 'done', data: null })
    expect(result).toBe('data: {"type":"done","data":null}\n\n')
  })

  it('parseSSELine deserialises a data: line', () => {
    const line = 'data: {"type":"done","data":null}'
    const result = parseSSELine(line)
    expect(result).toEqual({ type: 'done', data: null })
  })

  it('parseSSELine returns null for non-data lines', () => {
    expect(parseSSELine('')).toBeNull()
    expect(parseSSELine('event: ping')).toBeNull()
  })
})
