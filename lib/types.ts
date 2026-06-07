export interface SearchRequest {
  content: string
  selection?: string
  actionType?: 'echoes' | 'expand' | 'theme'
}

export interface ConceptNode {
  id: string
  label: string
  weight: number   // 0–1, controls node size
}

export interface ConceptEdge {
  source: string
  target: string
  label?: string
}

export interface ConceptMapData {
  nodes: ConceptNode[]
  edges: ConceptEdge[]
}

export interface Passage {
  id: string
  quote: string
  author: string
  work: string
  year?: number
  tags: string[]
  source: 'curated' | 'personal' | 'ai' | 'web'
  similarity?: number
}

export interface ImageResult {
  id: string
  url: string          // full-size
  thumb: string        // thumbnail
  description: string
  artist?: string
}

export interface MoodPalette {
  colors: string[]     // 4–6 hex values
  emotion: string      // e.g. "melancholic solitude"
}

export interface StatusUpdate {
  sourcesActive: number
  sourcesTotal: number
  searchTerms: string[]
}

export type SSEEventType = 'concept_map' | 'passages' | 'imagery' | 'mood' | 'status' | 'done' | 'error'

export interface SSEEvent {
  type: SSEEventType
  data: ConceptMapData | Passage[] | ImageResult[] | MoodPalette | StatusUpdate | null
}

// What Claude returns from its source call
export interface ClaudeSourceResult {
  themes: string[]
  conceptMap: ConceptMapData
  passages: Passage[]
  moodPalette: MoodPalette
  imageQuery: string
}
