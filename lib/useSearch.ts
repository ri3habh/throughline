'use client'

import { useCallback, useReducer, useRef } from 'react'
import { parseSSELine } from './sse'
import { ConceptMapData, Passage, ImageResult, MoodPalette, StatusUpdate, SSEEvent } from './types'

export interface SearchState {
  conceptMap: ConceptMapData | null
  passages: Passage[]
  images: ImageResult[]
  mood: MoodPalette | null
  status: StatusUpdate
  syncing: boolean
  lockedIds: Set<string>
}

type Action =
  | { type: 'START' }
  | { type: 'SSE'; event: SSEEvent }
  | { type: 'DONE' }
  | { type: 'ERROR' }
  | { type: 'LOCK'; id: string }
  | { type: 'UNLOCK'; id: string }

const initial: SearchState = {
  conceptMap: null, passages: [], images: [], mood: null,
  status: { sourcesActive: 0, sourcesTotal: 0, searchTerms: [] },
  syncing: false, lockedIds: new Set(),
}

function reducer(state: SearchState, action: Action): SearchState {
  switch (action.type) {
    case 'START': return { ...state, syncing: true }
    case 'SSE': {
      const e = action.event
      if (e.type === 'concept_map') return { ...state, conceptMap: e.data as ConceptMapData }
      if (e.type === 'passages') {
        const incoming = e.data as Passage[]
        const locked = state.passages.filter(p => state.lockedIds.has(p.id))
        const fresh = incoming.filter(p => !state.lockedIds.has(p.id))
        return { ...state, passages: [...locked, ...fresh] }
      }
      if (e.type === 'imagery') return { ...state, images: e.data as ImageResult[] }
      if (e.type === 'mood') return { ...state, mood: e.data as MoodPalette }
      if (e.type === 'status') return { ...state, status: e.data as StatusUpdate }
      return state
    }
    case 'DONE': return { ...state, syncing: false }
    case 'ERROR': return { ...state, syncing: false }
    case 'LOCK': {
      const s = new Set(state.lockedIds); s.add(action.id)
      return { ...state, lockedIds: s }
    }
    case 'UNLOCK': {
      const s = new Set(state.lockedIds); s.delete(action.id)
      return { ...state, lockedIds: s }
    }
    default: return state
  }
}

export function useSearch() {
  const [state, dispatch] = useReducer(reducer, initial)
  const abortRef = useRef<AbortController | null>(null)

  const search = useCallback(async (endpoint: string, body: object) => {
    abortRef.current?.abort()
    abortRef.current = new AbortController()
    dispatch({ type: 'START' })
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: abortRef.current.signal,
      })
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const parts = buffer.split('\n\n')
        buffer = parts.pop() ?? ''
        for (const part of parts) {
          const event = parseSSELine(part.trim())
          if (event) {
            if (event.type === 'done') dispatch({ type: 'DONE' })
            else dispatch({ type: 'SSE', event })
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') dispatch({ type: 'ERROR' })
    }
  }, [])

  const toggleLock = useCallback((id: string) => {
    dispatch(state.lockedIds.has(id) ? { type: 'UNLOCK', id } : { type: 'LOCK', id })
  }, [state.lockedIds])

  return { state, search, toggleLock }
}
