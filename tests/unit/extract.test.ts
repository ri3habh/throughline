import { describe, it, expect } from 'vitest'
import { extractLastWords, chunkText } from '@/lib/editor/extract'

describe('extractLastWords', () => {
  it('returns the last N words of a string', () => {
    const text = 'one two three four five six seven eight nine ten'
    expect(extractLastWords(text, 5)).toBe('six seven eight nine ten')
  })

  it('returns full text if fewer than N words', () => {
    expect(extractLastWords('hello world', 100)).toBe('hello world')
  })

  it('strips excess whitespace', () => {
    expect(extractLastWords('  a   b   c  ', 2)).toBe('b c')
  })
})

describe('chunkText', () => {
  it('splits text into chunks of chunkSize words with overlap', () => {
    const words = Array.from({ length: 10 }, (_, i) => `w${i}`).join(' ')
    const chunks = chunkText(words, 4, 2)
    expect(chunks[0]).toBe('w0 w1 w2 w3')
    expect(chunks[1]).toBe('w2 w3 w4 w5')
  })

  it('returns the full text if shorter than chunkSize', () => {
    expect(chunkText('hello world', 100, 10)).toEqual(['hello world'])
  })
})
