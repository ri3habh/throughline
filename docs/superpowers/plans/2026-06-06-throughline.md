# Throughline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Throughline — a split-pane creative writing web app where a live inspiration panel surfaces concept maps, parallel passages, imagery, and mood palettes as you write, with highlight-triggered agentic search.

**Architecture:** Next.js 14 app router with TypeScript. The editor (Tiptap) sits left; the inspiration panel sits right. Two SSE-streaming API routes fan out to Claude, Tavily, and pgvector in parallel. Results stream back in priority order: concept map first, then passages, imagery, and mood palette.

**Tech Stack:** Next.js 14, TypeScript, Tiptap, D3.js, Postgres + pgvector, Anthropic SDK (claude-sonnet-4-6), Voyage AI (voyage-3 embeddings), Tavily API, Unsplash API, Vitest, Playwright.

---

## File Map

```
app/
  layout.tsx                        root layout, applies data-theme to <html>
  page.tsx                          main split-pane layout
  globals.css                       base resets
  api/
    search/route.ts                 POST — auto-search SSE endpoint
    search/highlight/route.ts       POST — highlight search SSE endpoint
    upload/route.ts                 POST — personal archive upload

components/
  TopBar.tsx                        logo, doc title (editable), theme switcher, upload trigger
  StatusBar.tsx                     sync dot, active search terms, source count
  ThemeSwitcher.tsx                 three dot switcher, writes data-theme
  Editor/
    index.tsx                       Tiptap editor, debounced onUpdate, PopoverMenu wired in
    extensions.ts                   Scene / Act / Stanza block marks
  PopoverMenu.tsx                   BubbleMenu: Find echoes / Expand / Explore theme
  InspirationPanel/
    index.tsx                       pinned ConceptMap + scrollable card list + Refresh button
    ConceptMap.tsx                  D3 force-directed SVG, cross-fade on update
    PassageCard.tsx                 pull quote + attribution + tags + lock icon
    ImageryGrid.tsx                 3-col Unsplash grid + lightbox
    MoodPalette.tsx                 horizontal colour strip
  UploadModal.tsx                   drag-and-drop file upload modal

lib/
  types.ts                          all shared TS interfaces
  sse.ts                            createSSEStream() helper
  agents/
    orchestrator.ts                 fan-out, timeout, merge, rank, stream
    sources/
      claude.ts                     extract themes, concept map, passages, mood palette
      tavily.ts                     web search adapter
      vector.ts                     pgvector cosine search
      voyage.ts                     embed() helper wrapping Voyage AI
      unsplash.ts                   fetchImages() wrapper
  db/
    client.ts                       pg Pool singleton
    schema.sql                      chunks + documents tables
    migrate.ts                      run schema.sql on startup
    seed.ts                         seed 30 public-domain passages for dev
  editor/
    extract.ts                      extractLastWords(), chunkText()

styles/
  themes.css                        CSS custom properties for ivory / mist / dusk

tests/
  unit/
    extract.test.ts
    orchestrator.test.ts
    sse.test.ts
  integration/
    search.test.ts
  e2e/
    writing-flow.spec.ts
    highlight-flow.spec.ts
    theme.spec.ts
```

---

## Phase 1: Foundation

### Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `.env.local.example`, `.gitignore`

- [ ] **Step 1: Scaffold Next.js app**

```bash
cd /c/Repositories/throughline
npx create-next-app@14 . --typescript --tailwind=false --eslint=false --app --src-dir=false --import-alias="@/*"
```

Expected: Next.js 14 project created with app router.

- [ ] **Step 2: Install dependencies**

```bash
npm install @tiptap/react @tiptap/pm @tiptap/starter-kit @tiptap/extension-bubble-menu \
  @anthropic-ai/sdk voyageai \
  d3 \
  pg \
  pdf-parse mammoth \
  formdata-node
npm install --save-dev @types/pg @types/d3 @types/node \
  vitest @vitejs/plugin-react \
  @playwright/test \
  pdf-parse
```

- [ ] **Step 3: Create `.env.local.example`**

```bash
cat > .env.local.example << 'EOF'
ANTHROPIC_API_KEY=
VOYAGE_API_KEY=
TAVILY_API_KEY=
UNSPLASH_ACCESS_KEY=
DATABASE_URL=postgresql://localhost:5432/throughline
EOF
```

Copy to `.env.local` and fill in your keys.

- [ ] **Step 4: Add vitest config**

Create `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
})
```

- [ ] **Step 5: Add test and e2e scripts to `package.json`**

Add to the `"scripts"` block:

```json
"test": "vitest run",
"test:watch": "vitest",
"test:e2e": "playwright test"
```

- [ ] **Step 6: Add `.gitignore` entries**

Append to `.gitignore`:

```
.env.local
.superpowers/
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js project with dependencies"
```

---

### Task 2: Theme System

**Files:**
- Create: `styles/themes.css`
- Modify: `app/globals.css`, `app/layout.tsx`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/themes.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'

const REQUIRED_VARS = [
  '--bg', '--surface', '--border',
  '--text-primary', '--text-muted', '--accent', '--accent-light',
]

const THEMES = ['ivory', 'mist', 'dusk']

describe('themes.css', () => {
  it('defines all required CSS variables for each theme', async () => {
    const fs = await import('fs')
    const css = fs.readFileSync('styles/themes.css', 'utf-8')
    for (const theme of THEMES) {
      for (const v of REQUIRED_VARS) {
        expect(css).toContain(`[data-theme="${theme}"]`)
        expect(css).toContain(v)
      }
    }
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- tests/unit/themes.test.ts
```

Expected: FAIL — `styles/themes.css` not found.

- [ ] **Step 3: Create `styles/themes.css`**

```css
/* Default (ivory) applied to :root so the page works before JS sets data-theme */
:root,
[data-theme="ivory"] {
  --bg:           #F5F0E8;
  --surface:      #FFFDF7;
  --border:       #DDD4C0;
  --text-primary: #3A2E25;
  --text-muted:   #9B8B7A;
  --accent:       #C4A882;
  --accent-light: #E8D8B8;
  font-family: Georgia, 'Times New Roman', serif;
}

[data-theme="mist"] {
  --bg:           #EDEEF2;
  --surface:      #F7F8FA;
  --border:       #D8DAE4;
  --text-primary: #343A52;
  --text-muted:   #8A8FA8;
  --accent:       #9AA0BF;
  --accent-light: #D8DCF0;
}

[data-theme="dusk"] {
  --bg:           #1C1A24;
  --surface:      #221F2E;
  --border:       #2E2A3A;
  --text-primary: #C8C2D8;
  --text-muted:   #7A7490;
  --accent:       #6B5F90;
  --accent-light: #3A2E50;
}
```

- [ ] **Step 4: Update `app/globals.css`**

Replace the entire file:

```css
@import '../styles/themes.css';

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background: var(--bg);
  color: var(--text-primary);
  font-family: Georgia, 'Times New Roman', serif;
  height: 100vh;
  overflow: hidden;
}

button { font-family: inherit; cursor: pointer; background: none; border: none; }
```

- [ ] **Step 5: Update `app/layout.tsx`**

```typescript
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Throughline',
  description: 'Creative writing with live inspiration',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="ivory" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Step 6: Run test to verify it passes**

```bash
npm test -- tests/unit/themes.test.ts
```

Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add styles/themes.css app/globals.css app/layout.tsx tests/unit/themes.test.ts
git commit -m "feat: add three-theme CSS variable system"
```

---

### Task 3: Database Setup

**Files:**
- Create: `lib/db/client.ts`, `lib/db/schema.sql`, `lib/db/migrate.ts`, `lib/db/seed.ts`

Prerequisites: Postgres running locally with a `throughline` database created (`createdb throughline`), and pgvector extension available.

- [ ] **Step 1: Write `lib/db/schema.sql`**

```sql
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS documents (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename    TEXT NOT NULL,
  content_type TEXT NOT NULL,
  raw_content BYTEA,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chunks (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content          TEXT NOT NULL,
  embedding        vector(1024),
  source           TEXT NOT NULL CHECK (source IN ('curated', 'personal')),
  document_title   TEXT,
  document_author  TEXT,
  document_year    INTEGER,
  document_id      UUID REFERENCES documents(id) ON DELETE CASCADE,
  tags             TEXT[] DEFAULT '{}',
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS chunks_embedding_idx
  ON chunks USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 10);
```

- [ ] **Step 2: Write `lib/db/client.ts`**

```typescript
import { Pool } from 'pg'

let pool: Pool | null = null

export function getDb(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
  }
  return pool
}

export const db = {
  query: (text: string, params?: unknown[]) => getDb().query(text, params),
}
```

- [ ] **Step 3: Write `lib/db/migrate.ts`**

```typescript
import { readFileSync } from 'fs'
import path from 'path'
import { db } from './client'

export async function migrate() {
  const sql = readFileSync(path.join(process.cwd(), 'lib/db/schema.sql'), 'utf-8')
  await db.query(sql)
  console.log('[db] migrations complete')
}
```

- [ ] **Step 4: Write `lib/db/seed.ts`**

This seeds 10 public-domain passages so the app works without a full archive:

```typescript
import { db } from './client'
import { embed } from '../agents/sources/voyage'

const PASSAGES = [
  { content: 'I am alone with the beating of my heart.', author: 'Simone de Beauvoir', title: 'The Woman Destroyed', year: 1967, tags: ['isolation', 'inner monologue'] },
  { content: 'Who, if I cried out, would hear me among the angels\' hierarchies?', author: 'Rainer Maria Rilke', title: 'Duino Elegies', year: 1923, tags: ['unanswered call', 'longing'] },
  { content: 'It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness.', author: 'Charles Dickens', title: 'A Tale of Two Cities', year: 1859, tags: ['duality', 'time', 'contrast'] },
  { content: 'So we beat on, boats against the current, borne back ceaselessly into the past.', author: 'F. Scott Fitzgerald', title: 'The Great Gatsby', year: 1925, tags: ['time', 'longing', 'futility'] },
  { content: 'The cradle rocks above an abyss, and common sense tells us that our existence is but a brief crack of light between two eternities of darkness.', author: 'Vladimir Nabokov', title: 'Speak, Memory', year: 1951, tags: ['existence', 'mortality', 'darkness'] },
  { content: 'In the beginning was the Word, and the Word was with God, and the Word was God.', author: 'John', title: 'The Bible (KJV)', year: 100, tags: ['origin', 'language', 'creation'] },
  { content: 'It was a bright cold day in April, and the clocks were striking thirteen.', author: 'George Orwell', title: 'Nineteen Eighty-Four', year: 1949, tags: ['surveillance', 'dystopia', 'time'] },
  { content: 'Call me Ishmael. Some years ago—never mind how long precisely—having little money in my pocket and nothing particular to interest me on shore, I thought I would sail about a little and see the watery part of the world.', author: 'Herman Melville', title: 'Moby Dick', year: 1851, tags: ['sea', 'wandering', 'identity'] },
  { content: 'Happy families are all alike; every unhappy family is unhappy in its own way.', author: 'Leo Tolstoy', title: 'Anna Karenina', year: 1878, tags: ['family', 'unhappiness', 'universality'] },
  { content: 'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.', author: 'Jane Austen', title: 'Pride and Prejudice', year: 1813, tags: ['irony', 'society', 'marriage'] },
]

export async function seed() {
  console.log('[db] seeding curated passages...')
  for (const p of PASSAGES) {
    const existing = await db.query('SELECT id FROM chunks WHERE content = $1', [p.content])
    if (existing.rows.length > 0) continue
    const [embedding] = await embed([p.content])
    await db.query(
      `INSERT INTO chunks (content, embedding, source, document_title, document_author, document_year, tags)
       VALUES ($1, $2::vector, 'curated', $3, $4, $5, $6)`,
      [p.content, JSON.stringify(embedding), p.title, p.author, p.year, p.tags]
    )
  }
  console.log(`[db] seeded ${PASSAGES.length} passages`)
}
```

- [ ] **Step 5: Run migrations against your local DB**

```bash
npx tsx lib/db/migrate.ts
```

Expected: `[db] migrations complete`

- [ ] **Step 6: Commit**

```bash
git add lib/db/
git commit -m "feat: add database schema, client, migrations, and seed data"
```

---

### Task 4: Shared Types

**Files:**
- Create: `lib/types.ts`

- [ ] **Step 1: Write `lib/types.ts`**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add shared TypeScript types"
```

---

### Task 5: SSE Helpers

**Files:**
- Create: `lib/sse.ts`, `tests/unit/sse.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/sse.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- tests/unit/sse.test.ts
```

Expected: FAIL — `lib/sse` not found.

- [ ] **Step 3: Create `lib/sse.ts`**

```typescript
import { SSEEvent } from './types'

export function formatSSEEvent(event: SSEEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`
}

export function parseSSELine(line: string): SSEEvent | null {
  if (!line.startsWith('data: ')) return null
  try {
    return JSON.parse(line.slice(6)) as SSEEvent
  } catch {
    return null
  }
}

export function createSSEResponse(generator: AsyncGenerator<SSEEvent>): Response {
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of generator) {
          controller.enqueue(encoder.encode(formatSSEEvent(event)))
        }
      } catch {
        controller.enqueue(
          encoder.encode(formatSSEEvent({ type: 'error', data: null }))
        )
      } finally {
        controller.close()
      }
    },
  })
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- tests/unit/sse.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/sse.ts tests/unit/sse.test.ts
git commit -m "feat: add SSE helpers with tests"
```

---

## Phase 2: Agent Pipeline

### Task 6: Content Extraction

**Files:**
- Create: `lib/editor/extract.ts`, `tests/unit/extract.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/extract.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- tests/unit/extract.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Create `lib/editor/extract.ts`**

```typescript
export function extractLastWords(text: string, wordCount: number): string {
  const words = text.trim().replace(/\s+/g, ' ').split(' ')
  return words.slice(-wordCount).join(' ')
}

export function chunkText(text: string, chunkSize: number, overlap: number): string[] {
  const words = text.trim().replace(/\s+/g, ' ').split(' ')
  if (words.length <= chunkSize) return [words.join(' ')]
  const chunks: string[] = []
  let i = 0
  while (i < words.length) {
    chunks.push(words.slice(i, i + chunkSize).join(' '))
    i += chunkSize - overlap
    if (i + overlap >= words.length) break
  }
  return chunks
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- tests/unit/extract.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/editor/extract.ts tests/unit/extract.test.ts
git commit -m "feat: add content extraction utilities with tests"
```

---

### Task 7: Voyage AI Embedding Adapter

**Files:**
- Create: `lib/agents/sources/voyage.ts`

- [ ] **Step 1: Create `lib/agents/sources/voyage.ts`**

```typescript
import Anthropic from 'voyageai'

let client: InstanceType<typeof Anthropic> | null = null

function getClient() {
  if (!client) {
    client = new Anthropic({ apiKey: process.env.VOYAGE_API_KEY! })
  }
  return client
}

export async function embed(texts: string[]): Promise<number[][]> {
  const response = await getClient().embed({
    input: texts,
    model: 'voyage-3',
  })
  return response.data.map((d: { embedding: number[] }) => d.embedding)
}
```

- [ ] **Step 2: Verify the adapter works against the real API**

Create a throwaway script `scripts/test-embed.ts`:

```typescript
import { embed } from '../lib/agents/sources/voyage'
const result = await embed(['solitude at sea'])
console.log('embedding length:', result[0].length)  // expect 1024
```

```bash
npx tsx scripts/test-embed.ts
```

Expected: `embedding length: 1024`

- [ ] **Step 3: Commit**

```bash
git add lib/agents/sources/voyage.ts
git commit -m "feat: add Voyage AI embedding adapter"
```

---

### Task 8: Claude Source Adapter

**Files:**
- Create: `lib/agents/sources/claude.ts`

- [ ] **Step 1: Create `lib/agents/sources/claude.ts`**

```typescript
import Anthropic from '@anthropic-ai/sdk'
import { SearchRequest, ClaudeSourceResult, ConceptNode, ConceptEdge } from '../../types'

let client: Anthropic | null = null
function getClient() {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
  return client
}

const SYSTEM = `You are a literary analysis assistant for a creative writing tool.
Return ONLY valid JSON matching the requested schema. No markdown, no prose.`

export async function claudeSource(req: SearchRequest): Promise<ClaudeSourceResult> {
  const input = req.selection ?? req.content
  const actionHint = req.actionType
    ? `The user's intent is: ${req.actionType}.`
    : ''

  const prompt = `Analyse this creative writing excerpt and return JSON:

${input}

${actionHint}

Return exactly this JSON structure:
{
  "themes": ["theme1", "theme2", "theme3"],
  "conceptMap": {
    "nodes": [{"id": "n1", "label": "Theme Label", "weight": 0.9}],
    "edges": [{"source": "n1", "target": "n2", "label": "relates to"}]
  },
  "passages": [
    {
      "id": "p1",
      "quote": "exact literary quote",
      "author": "Author Name",
      "work": "Work Title",
      "year": 1920,
      "tags": ["tag1", "tag2"],
      "source": "ai"
    }
  ],
  "moodPalette": {
    "colors": ["#4A6070", "#7A8C9A", "#B0A080", "#C8C0A8"],
    "emotion": "melancholic solitude"
  },
  "imageQuery": "lighthouse storm isolation fog"
}

Rules:
- 3–5 nodes in conceptMap, central theme has weight 0.8–1.0, peripheral 0.4–0.7
- 2–4 edges connecting related nodes
- 2–3 passages from real published works
- 4–6 colors in moodPalette matching the emotional register
- imageQuery: 3–5 evocative words for image search`

  const message = await getClient().messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1500,
    system: SYSTEM,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  return JSON.parse(text) as ClaudeSourceResult
}
```

- [ ] **Step 2: Smoke-test against the real API**

Create `scripts/test-claude.ts`:

```typescript
import { claudeSource } from '../lib/agents/sources/claude'
const result = await claudeSource({ content: 'The lighthouse keeper stood at the edge of the world, watching the storm arrive like a slow confession.' })
console.log('themes:', result.themes)
console.log('nodes:', result.conceptMap.nodes.length)
console.log('passages:', result.passages.length)
```

```bash
npx tsx scripts/test-claude.ts
```

Expected: themes array, 3–5 nodes, 2–3 passages — no JSON parse errors.

- [ ] **Step 3: Commit**

```bash
git add lib/agents/sources/claude.ts
git commit -m "feat: add Claude source adapter"
```

---

### Task 9: Tavily Source Adapter

**Files:**
- Create: `lib/agents/sources/tavily.ts`

- [ ] **Step 1: Create `lib/agents/sources/tavily.ts`**

```typescript
import { SearchRequest, Passage } from '../../types'

interface TavilyResult {
  title: string
  content: string
  url: string
}

export async function tavilySource(req: SearchRequest): Promise<{ passages: Passage[] }> {
  const query = req.selection ?? req.content
  const shortQuery = query.split(' ').slice(0, 20).join(' ')

  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: process.env.TAVILY_API_KEY,
      query: `creative writing literary ${shortQuery}`,
      search_depth: 'basic',
      max_results: 5,
      include_answer: false,
    }),
  })

  if (!res.ok) return { passages: [] }

  const data = await res.json()
  const passages: Passage[] = (data.results as TavilyResult[]).map((r, i) => ({
    id: `tavily-${i}`,
    quote: r.content.slice(0, 280),
    author: r.title,
    work: r.url,
    tags: ['web'],
    source: 'web' as const,
  }))

  return { passages }
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/agents/sources/tavily.ts
git commit -m "feat: add Tavily web search source adapter"
```

---

### Task 10: Vector Source Adapter

**Files:**
- Create: `lib/agents/sources/vector.ts`

- [ ] **Step 1: Create `lib/agents/sources/vector.ts`**

```typescript
import { SearchRequest, Passage } from '../../types'
import { embed } from './voyage'
import { db } from '../../db/client'

interface ChunkRow {
  id: string
  content: string
  document_title: string
  document_author: string
  document_year: number
  tags: string[]
  source: 'curated' | 'personal'
  similarity: number
}

export async function vectorSource(req: SearchRequest): Promise<{ passages: Passage[] }> {
  const input = req.selection ?? req.content
  const [embedding] = await embed([input])

  const result = await db.query<ChunkRow>(
    `SELECT id, content, document_title, document_author, document_year, tags, source,
       1 - (embedding <=> $1::vector) AS similarity
     FROM chunks
     WHERE 1 - (embedding <=> $1::vector) > 0.5
     ORDER BY similarity DESC
     LIMIT 8`,
    [JSON.stringify(embedding)]
  )

  const passages: Passage[] = result.rows.map((row) => ({
    id: row.id,
    quote: row.content,
    author: row.document_author ?? 'Unknown',
    work: row.document_title ?? 'Untitled',
    year: row.document_year,
    tags: row.tags,
    source: row.source,
    similarity: row.similarity,
  }))

  // Boost personal archive results
  passages.sort((a, b) => {
    const aScore = (a.similarity ?? 0) + (a.source === 'personal' ? 0.1 : 0)
    const bScore = (b.similarity ?? 0) + (b.source === 'personal' ? 0.1 : 0)
    return bScore - aScore
  })

  return { passages }
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/agents/sources/vector.ts
git commit -m "feat: add pgvector similarity search adapter"
```

---

### Task 11: Unsplash Adapter

**Files:**
- Create: `lib/agents/sources/unsplash.ts`

- [ ] **Step 1: Create `lib/agents/sources/unsplash.ts`**

```typescript
import { ImageResult } from '../../types'

interface UnsplashPhoto {
  id: string
  urls: { regular: string; thumb: string }
  alt_description: string | null
  user: { name: string }
}

export async function fetchImages(query: string, count = 3): Promise<ImageResult[]> {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${count}&orientation=landscape`
  const res = await fetch(url, {
    headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` },
  })
  if (!res.ok) return []
  const data = await res.json()
  return (data.results as UnsplashPhoto[]).map((p) => ({
    id: p.id,
    url: p.urls.regular,
    thumb: p.urls.thumb,
    description: p.alt_description ?? query,
    artist: p.user.name,
  }))
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/agents/sources/unsplash.ts
git commit -m "feat: add Unsplash image adapter"
```

---

### Task 12: Search Orchestrator

**Files:**
- Create: `lib/agents/orchestrator.ts`, `tests/unit/orchestrator.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/orchestrator.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- tests/unit/orchestrator.test.ts
```

Expected: FAIL — `lib/agents/orchestrator` not found.

- [ ] **Step 3: Create `lib/agents/orchestrator.ts`**

```typescript
import { SearchRequest, SSEEvent, Passage } from '../types'
import { claudeSource } from './sources/claude'
import { tavilySource } from './sources/tavily'
import { vectorSource } from './sources/vector'
import { fetchImages } from './sources/unsplash'

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ])
}

function dedupe(passages: Passage[]): Passage[] {
  const seen = new Set<string>()
  return passages.filter((p) => {
    const key = p.quote.trim().slice(0, 80)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export async function* orchestrate(req: SearchRequest): AsyncGenerator<SSEEvent> {
  yield { type: 'status', data: { sourcesActive: 4, sourcesTotal: 4, searchTerms: [] } }

  const claudePromise = withTimeout(claudeSource(req), 8000)
  const tavilyPromise = withTimeout(tavilySource(req), 5000)
  const vectorPromise = withTimeout(vectorSource(req), 3000)

  const claudeResult = await claudePromise

  if (claudeResult?.conceptMap) {
    yield { type: 'concept_map', data: claudeResult.conceptMap }
  }

  const [tavilyResult, vectorResult] = await Promise.allSettled([tavilyPromise, vectorPromise])

  const allPassages: Passage[] = [
    ...(claudeResult?.passages ?? []),
    ...(tavilyResult.status === 'fulfilled' && tavilyResult.value ? tavilyResult.value.passages : []),
    ...(vectorResult.status === 'fulfilled' && vectorResult.value ? vectorResult.value.passages : []),
  ]

  yield { type: 'passages', data: dedupe(allPassages) }

  if (claudeResult?.imageQuery) {
    const images = await withTimeout(fetchImages(claudeResult.imageQuery), 4000)
    if (images) yield { type: 'imagery', data: images }
  }

  if (claudeResult?.moodPalette) {
    yield { type: 'mood', data: claudeResult.moodPalette }
  }

  const active = [
    claudeResult,
    tavilyResult.status === 'fulfilled' ? tavilyResult.value : null,
    vectorResult.status === 'fulfilled' ? vectorResult.value : null,
  ].filter(Boolean).length

  yield {
    type: 'status',
    data: {
      sourcesActive: active,
      sourcesTotal: 4,
      searchTerms: claudeResult?.themes ?? [],
    },
  }

  yield { type: 'done', data: null }
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- tests/unit/orchestrator.test.ts
```

Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/agents/orchestrator.ts tests/unit/orchestrator.test.ts
git commit -m "feat: add search orchestrator with tests"
```

---

### Task 13: API Routes

**Files:**
- Create: `app/api/search/route.ts`, `app/api/search/highlight/route.ts`, `app/api/upload/route.ts`

- [ ] **Step 1: Create `app/api/search/route.ts`**

```typescript
import { NextRequest } from 'next/server'
import { orchestrate } from '@/lib/agents/orchestrator'
import { createSSEResponse } from '@/lib/sse'
import { SearchRequest } from '@/lib/types'

export async function POST(req: NextRequest) {
  const body = (await req.json()) as SearchRequest
  if (!body.content?.trim()) {
    return new Response('Missing content', { status: 400 })
  }
  return createSSEResponse(orchestrate({ content: body.content }))
}
```

- [ ] **Step 2: Create `app/api/search/highlight/route.ts`**

```typescript
import { NextRequest } from 'next/server'
import { orchestrate } from '@/lib/agents/orchestrator'
import { createSSEResponse } from '@/lib/sse'
import { SearchRequest } from '@/lib/types'

export async function POST(req: NextRequest) {
  const body = (await req.json()) as SearchRequest
  if (!body.selection?.trim()) {
    return new Response('Missing selection', { status: 400 })
  }
  return createSSEResponse(orchestrate(body))
}
```

- [ ] **Step 3: Create `app/api/upload/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { chunkText } from '@/lib/editor/extract'
import { embed } from '@/lib/agents/sources/voyage'
import { randomUUID } from 'crypto'

async function extractText(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer())
  if (file.name.endsWith('.pdf')) {
    const pdfParse = (await import('pdf-parse')).default
    return (await pdfParse(buffer)).text
  }
  if (file.name.endsWith('.docx')) {
    const mammoth = (await import('mammoth')).default
    return (await mammoth.extractRawText({ buffer })).value
  }
  return buffer.toString('utf-8')
}

export async function POST(req: NextRequest) {
  const formData = await req.formData()
  const file = formData.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 })

  const buffer = Buffer.from(await file.arrayBuffer())
  const text = await extractText(file)
  const documentId = randomUUID()

  await db.query(
    'INSERT INTO documents (id, filename, content_type, raw_content) VALUES ($1, $2, $3, $4)',
    [documentId, file.name, file.type, buffer]
  )

  const chunks = chunkText(text, 512, 64)
  const embeddings = await embed(chunks)

  for (let i = 0; i < chunks.length; i++) {
    await db.query(
      `INSERT INTO chunks (content, embedding, source, document_title, document_id)
       VALUES ($1, $2::vector, 'personal', $3, $4)`,
      [chunks[i], JSON.stringify(embeddings[i]), file.name, documentId]
    )
  }

  return NextResponse.json({ success: true, documentId, chunks: chunks.length })
}
```

- [ ] **Step 4: Commit**

```bash
git add app/api/
git commit -m "feat: add search and upload API routes"
```

---

## Phase 3: UI Components

### Task 14: ThemeSwitcher

**Files:**
- Create: `components/ThemeSwitcher.tsx`

- [ ] **Step 1: Create `components/ThemeSwitcher.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'

type Theme = 'ivory' | 'mist' | 'dusk'

const THEMES: { id: Theme; title: string; bg: string; border: string }[] = [
  { id: 'ivory', title: 'Warm Ivory', bg: '#F5F0E8', border: '#9B8B7A' },
  { id: 'mist',  title: 'Cool Mist',  bg: '#EDEEF2', border: '#8A8FA8' },
  { id: 'dusk',  title: 'Midnight Dusk', bg: '#1C1A24', border: '#7A7490' },
]

export function ThemeSwitcher() {
  const [active, setActive] = useState<Theme>('ivory')

  useEffect(() => {
    const saved = localStorage.getItem('theme') as Theme | null
    if (saved) apply(saved)
  }, [])

  function apply(theme: Theme) {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
    setActive(theme)
  }

  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      {THEMES.map((t) => (
        <button
          key={t.id}
          title={t.title}
          onClick={() => apply(t.id)}
          style={{
            width: 12, height: 12, borderRadius: '50%',
            background: t.bg,
            border: `1.5px solid ${active === t.id ? t.border : 'transparent'}`,
            outline: active === t.id ? `2px solid ${t.border}` : 'none',
            outlineOffset: 1,
            cursor: 'pointer',
            padding: 0,
          }}
        />
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/ThemeSwitcher.tsx
git commit -m "feat: add ThemeSwitcher component"
```

---

### Task 15: TopBar

**Files:**
- Create: `components/TopBar.tsx`

- [ ] **Step 1: Create `components/TopBar.tsx`**

```typescript
'use client'
import { ThemeSwitcher } from './ThemeSwitcher'

interface Props {
  title: string
  onTitleChange: (t: string) => void
  onUploadClick: () => void
  wordCount: number
}

export function TopBar({ title, onTitleChange, onUploadClick, wordCount }: Props) {
  return (
    <header style={{
      height: 44, background: 'var(--surface)', borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', padding: '0 20px', gap: 16, flexShrink: 0,
    }}>
      <span style={{ fontSize: 14, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
        Throughline
      </span>
      <input
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        style={{
          background: 'none', border: 'none', outline: 'none',
          fontSize: 13, color: 'var(--text-muted)', letterSpacing: 0.5,
          fontFamily: 'inherit',
        }}
        placeholder="Untitled"
      />
      <div style={{ flex: 1 }} />
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{wordCount} words</span>
      <button
        onClick={onUploadClick}
        style={{
          fontSize: 11, color: 'var(--text-muted)', letterSpacing: 1,
          textTransform: 'uppercase', padding: '3px 8px',
          border: '1px solid var(--border)', borderRadius: 4,
        }}
      >
        + Archive
      </button>
      <ThemeSwitcher />
    </header>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/TopBar.tsx
git commit -m "feat: add TopBar component"
```

---

### Task 16: StatusBar

**Files:**
- Create: `components/StatusBar.tsx`

- [ ] **Step 1: Create `components/StatusBar.tsx`**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add components/StatusBar.tsx
git commit -m "feat: add StatusBar component"
```

---

### Task 17: Editor Component

**Files:**
- Create: `components/Editor/extensions.ts`, `components/Editor/index.tsx`

- [ ] **Step 1: Create `components/Editor/extensions.ts`**

```typescript
import { Node, mergeAttributes } from '@tiptap/core'

function makeBlockMark(name: string, label: string) {
  return Node.create({
    name,
    group: 'block',
    content: 'inline*',
    parseHTML() {
      return [{ tag: `div[data-type="${name}"]` }]
    },
    renderHTML({ HTMLAttributes }) {
      return ['div', mergeAttributes(HTMLAttributes, { 'data-type': name, style: 'position:relative' }),
        ['span', {
          style: 'position:absolute;left:-56px;top:0;font-size:9px;letter-spacing:2px;text-transform:uppercase;color:var(--text-muted);',
          contenteditable: 'false',
        }, label],
        ['p', 0],
      ]
    },
  })
}

export const SceneExtension = makeBlockMark('scene', 'Scene')
export const ActExtension   = makeBlockMark('act',   'Act')
export const StanzaExtension = makeBlockMark('stanza', 'Stanza')
```

- [ ] **Step 2: Create `components/Editor/index.tsx`**

```typescript
'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useCallback } from 'react'
import { SceneExtension, ActExtension, StanzaExtension } from './extensions'
import { PopoverMenu } from '../PopoverMenu'
import { extractLastWords } from '@/lib/editor/extract'

interface Props {
  onContentChange: (text: string) => void
  onHighlight: (text: string, action: 'echoes' | 'expand' | 'theme') => void
}

export function Editor({ onContentChange, onHighlight }: Props) {
  const editor = useEditor({
    extensions: [StarterKit, SceneExtension, ActExtension, StanzaExtension],
    editorProps: {
      attributes: {
        style: 'outline:none;min-height:100%;padding:48px 60px;max-width:640px;margin:0 auto;',
      },
    },
    onUpdate({ editor }) {
      const text = editor.getText()
      const last300 = extractLastWords(text, 300)
      onContentChange(last300)
      // Auto-save to localStorage
      localStorage.setItem('throughline-content', JSON.stringify(editor.getJSON()))
    },
  })

  // Restore from localStorage on mount
  useEffect(() => {
    if (!editor) return
    const saved = localStorage.getItem('throughline-content')
    if (saved) {
      try { editor.commands.setContent(JSON.parse(saved)) } catch {}
    }
  }, [editor])

  if (!editor) return null

  return (
    <div style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
      <PopoverMenu editor={editor} onAction={onHighlight} />
      <EditorContent editor={editor} style={{ height: '100%' }} />
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add components/Editor/
git commit -m "feat: add Tiptap editor with creative block extensions"
```

---

### Task 18: PopoverMenu

**Files:**
- Create: `components/PopoverMenu.tsx`

- [ ] **Step 1: Create `components/PopoverMenu.tsx`**

```typescript
'use client'

import { BubbleMenu, Editor } from '@tiptap/react'

interface Props {
  editor: Editor
  onAction: (text: string, action: 'echoes' | 'expand' | 'theme') => void
}

export function PopoverMenu({ editor, onAction }: Props) {
  function getSelection() {
    const { from, to } = editor.state.selection
    return editor.state.doc.textBetween(from, to, ' ')
  }

  const btn: React.CSSProperties = {
    fontSize: 11, color: 'var(--text-primary)', padding: '4px 9px',
    borderRadius: 5, cursor: 'pointer', letterSpacing: 0.2,
    transition: 'background 0.15s',
  }

  return (
    <BubbleMenu
      editor={editor}
      tippyOptions={{ duration: 100, placement: 'top-start' }}
    >
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 8, boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
        padding: '4px', display: 'flex', alignItems: 'center', gap: 2,
        whiteSpace: 'nowrap',
      }}>
        <button style={btn} onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-light)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')} onClick={() => onAction(getSelection(), 'echoes')}>✦ Find echoes</button>
        <span style={{ color: 'var(--border)', padding: '0 2px' }}>·</span>
        <button style={btn} onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-light)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')} onClick={() => onAction(getSelection(), 'expand')}>↗ Expand</button>
        <span style={{ color: 'var(--border)', padding: '0 2px' }}>·</span>
        <button style={btn} onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-light)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')} onClick={() => onAction(getSelection(), 'theme')}>◎ Explore theme</button>
      </div>
    </BubbleMenu>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/PopoverMenu.tsx
git commit -m "feat: add PopoverMenu with BubbleMenu"
```

---

### Task 19: ConceptMap Component

**Files:**
- Create: `components/InspirationPanel/ConceptMap.tsx`

- [ ] **Step 1: Create `components/InspirationPanel/ConceptMap.tsx`**

```typescript
'use client'

import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { ConceptMapData, ConceptNode, ConceptEdge } from '@/lib/types'

interface SimNode extends d3.SimulationNodeDatum {
  id: string; label: string; weight: number
}
interface SimEdge extends d3.SimulationLinkDatum<SimNode> {
  label?: string
}

interface Props {
  data: ConceptMapData | null
  onNodeClick: (label: string) => void
  updating: boolean
}

export function ConceptMap({ data, onNodeClick, updating }: Props) {
  const [nodes, setNodes] = useState<SimNode[]>([])
  const [edges, setEdges] = useState<SimEdge[]>([])
  const simRef = useRef<d3.Simulation<SimNode, SimEdge> | null>(null)

  useEffect(() => {
    simRef.current?.stop()
    if (!data || data.nodes.length === 0) return

    const simNodes: SimNode[] = data.nodes.map(n => ({ ...n, x: 150, y: 75 }))
    const simEdges: SimEdge[] = data.edges.map(e => ({ source: e.source, target: e.target, label: e.label }))

    simRef.current = d3.forceSimulation(simNodes)
      .force('link', d3.forceLink<SimNode, SimEdge>(simEdges).id(d => d.id).distance(70))
      .force('charge', d3.forceManyBody().strength(-100))
      .force('center', d3.forceCenter(150, 75))
      .force('collision', d3.forceCollide(30))
      .on('tick', () => { setNodes([...simNodes]); setEdges([...simEdges]) })

    return () => simRef.current?.stop()
  }, [data])

  return (
    <div style={{
      background: 'var(--surface)', borderBottom: '1px solid var(--border)',
      padding: '12px 14px', flexShrink: 0,
      opacity: updating ? 0.6 : 1, transition: 'opacity 0.4s',
    }}>
      <div style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ width: 5, height: 5, borderRadius: '50%', background: updating ? 'var(--accent)' : 'var(--border)', display: 'inline-block', transition: 'background 0.3s' }} />
        Concept Map
      </div>
      {nodes.length === 0 ? (
        <div style={{ height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 12, fontStyle: 'italic' }}>
          Start writing to see your concept map
        </div>
      ) : (
        <svg width="100%" viewBox="0 0 300 150" style={{ overflow: 'visible', height: 130 }}>
          {edges.map((e, i) => {
            const s = e.source as SimNode; const t = e.target as SimNode
            if (!s.x || !t.x) return null
            return <line key={i} x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke="var(--accent)" strokeWidth="0.8" opacity="0.6" />
          })}
          {nodes.map(n => (
            <g key={n.id} transform={`translate(${n.x ?? 150},${n.y ?? 75})`} onClick={() => onNodeClick(n.label)} style={{ cursor: 'pointer' }}>
              <ellipse rx={n.weight > 0.7 ? 36 : 26} ry={n.weight > 0.7 ? 15 : 12}
                fill={n.weight > 0.7 ? 'var(--accent-light)' : 'var(--surface)'}
                stroke="var(--accent)" strokeWidth="1" />
              <text textAnchor="middle" dy="4" fontFamily="Georgia, serif"
                fontSize={n.weight > 0.7 ? 9.5 : 8.5} fill="var(--text-primary)">
                {n.label}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/InspirationPanel/ConceptMap.tsx
git commit -m "feat: add D3 force-directed ConceptMap component"
```

---

### Task 20: PassageCard, ImageryGrid, MoodPalette

**Files:**
- Create: `components/InspirationPanel/PassageCard.tsx`, `components/InspirationPanel/ImageryGrid.tsx`, `components/InspirationPanel/MoodPalette.tsx`

- [ ] **Step 1: Create `components/InspirationPanel/PassageCard.tsx`**

```typescript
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
```

- [ ] **Step 2: Create `components/InspirationPanel/ImageryGrid.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { ImageResult } from '@/lib/types'

interface Props { images: ImageResult[] }

export function ImageryGrid({ images }: Props) {
  const [lightbox, setLightbox] = useState<ImageResult | null>(null)

  if (images.length === 0) return null

  return (
    <>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 14px' }}>
        <div style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
          Evocative Imagery
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
          {images.map(img => (
            <div
              key={img.id}
              onClick={() => setLightbox(img)}
              style={{
                aspectRatio: '4/3', borderRadius: 4, overflow: 'hidden',
                background: 'var(--border)', cursor: 'pointer', position: 'relative',
              }}
            >
              <img src={img.thumb} alt={img.description} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              {img.artist && (
                <span style={{ position: 'absolute', bottom: 3, left: 5, fontSize: 8, color: 'rgba(255,255,255,0.75)' }}>
                  {img.artist}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, cursor: 'zoom-out',
          }}
        >
          <img src={lightbox.url} alt={lightbox.description} style={{ maxWidth: '90vw', maxHeight: '90vh', borderRadius: 6 }} />
        </div>
      )}
    </>
  )
}
```

- [ ] **Step 3: Create `components/InspirationPanel/MoodPalette.tsx`**

```typescript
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
```

- [ ] **Step 4: Commit**

```bash
git add components/InspirationPanel/PassageCard.tsx components/InspirationPanel/ImageryGrid.tsx components/InspirationPanel/MoodPalette.tsx
git commit -m "feat: add PassageCard, ImageryGrid, and MoodPalette components"
```

---

### Task 21: InspirationPanel Shell + useSearch Hook

**Files:**
- Create: `components/InspirationPanel/index.tsx`, `lib/useSearch.ts`

- [ ] **Step 1: Create `lib/useSearch.ts`**

```typescript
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
    case 'LOCK': return { ...state, lockedIds: new Set([...state.lockedIds, action.id]) }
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
```

- [ ] **Step 2: Create `components/InspirationPanel/index.tsx`**

```typescript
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
```

- [ ] **Step 3: Commit**

```bash
git add lib/useSearch.ts components/InspirationPanel/index.tsx
git commit -m "feat: add InspirationPanel shell and useSearch hook"
```

---

### Task 22: UploadModal

**Files:**
- Create: `components/UploadModal.tsx`

- [ ] **Step 1: Create `components/UploadModal.tsx`**

```typescript
'use client'

import { useRef, useState } from 'react'

interface Props { onClose: () => void }

export function UploadModal({ onClose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle')
  const [filename, setFilename] = useState('')

  async function upload(file: File) {
    setFilename(file.name)
    setStatus('uploading')
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: form })
      if (!res.ok) throw new Error()
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) upload(file)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500 }} onClick={onClose}>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 32, width: 380, cursor: 'default' }} onClick={e => e.stopPropagation()}>
        <h2 style={{ fontSize: 16, fontWeight: 'normal', marginBottom: 8 }}>Add to your Archive</h2>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>
          PDF, TXT, MD, or DOCX. Your writing will be embedded and searched alongside curated works.
        </p>
        <div
          onDrop={handleDrop}
          onDragOver={e => e.preventDefault()}
          onClick={() => inputRef.current?.click()}
          style={{
            border: '1.5px dashed var(--border)', borderRadius: 8, padding: '32px 20px',
            textAlign: 'center', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 13,
          }}
        >
          {status === 'idle' && 'Drop a file here or click to browse'}
          {status === 'uploading' && `Uploading ${filename}...`}
          {status === 'done' && `✓ ${filename} added to your archive`}
          {status === 'error' && 'Upload failed — please try again'}
        </div>
        <input ref={inputRef} type="file" accept=".pdf,.txt,.md,.docx" style={{ display: 'none' }} onChange={e => { if (e.target.files?.[0]) upload(e.target.files[0]) }} />
        <button onClick={onClose} style={{ marginTop: 16, width: '100%', padding: '8px', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-muted)', fontSize: 12 }}>
          Close
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/UploadModal.tsx
git commit -m "feat: add UploadModal component"
```

---

## Phase 4: Integration

### Task 23: Main Page

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Write `app/page.tsx`**

```typescript
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { TopBar } from '@/components/TopBar'
import { StatusBar } from '@/components/StatusBar'
import { Editor } from '@/components/Editor'
import { InspirationPanel } from '@/components/InspirationPanel'
import { UploadModal } from '@/components/UploadModal'
import { useSearch } from '@/lib/useSearch'

const DEBOUNCE_MS = 2000
const IDLE_REFRESH_MS = 30000

export default function Home() {
  const [title, setTitle] = useState('Untitled')
  const [showUpload, setShowUpload] = useState(false)
  const { state, search, toggleLock } = useSearch()

  const debounceRef = useRef<NodeJS.Timeout | null>(null)
  const idleRef = useRef<NodeJS.Timeout | null>(null)
  const lastContentRef = useRef('')

  function triggerSearch(content: string) {
    if (!content.trim()) return
    search('/api/search', { content })
  }

  const handleContentChange = useCallback((text: string) => {
    lastContentRef.current = text
    // Debounced trigger
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => triggerSearch(text), DEBOUNCE_MS)
    // Reset idle fallback
    if (idleRef.current) clearTimeout(idleRef.current)
    idleRef.current = setTimeout(() => triggerSearch(lastContentRef.current), IDLE_REFRESH_MS)
  }, [])

  const handleHighlight = useCallback((selection: string, actionType: 'echoes' | 'expand' | 'theme') => {
    search('/api/search/highlight', { content: lastContentRef.current, selection, actionType })
  }, [])

  const handleRefresh = useCallback(() => {
    triggerSearch(lastContentRef.current)
  }, [])

  const handleNodeClick = useCallback((label: string) => {
    search('/api/search/highlight', { content: lastContentRef.current, selection: label, actionType: 'theme' })
  }, [])

  // Cleanup timers
  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (idleRef.current) clearTimeout(idleRef.current)
  }, [])

  const wordCount = lastContentRef.current.trim() ? lastContentRef.current.trim().split(/\s+/).length : 0

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <TopBar title={title} onTitleChange={setTitle} onUploadClick={() => setShowUpload(true)} wordCount={wordCount} />
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <Editor onContentChange={handleContentChange} onHighlight={handleHighlight} />
        </main>
        <InspirationPanel state={state} onRefresh={handleRefresh} onNodeClick={handleNodeClick} onLockToggle={toggleLock} />
      </div>
      <StatusBar
        syncing={state.syncing}
        searchTerms={state.status.searchTerms}
        sourcesActive={state.status.sourcesActive}
        sourcesTotal={state.status.sourcesTotal}
      />
      {showUpload && <UploadModal onClose={() => setShowUpload(false)} />}
    </div>
  )
}
```

- [ ] **Step 2: Run the dev server and verify the app loads**

```bash
npm run dev
```

Open `http://localhost:3000`. Expected: split-pane layout renders, theme switcher works, editor accepts input.

- [ ] **Step 3: Run DB migrations and seed**

```bash
npx tsx lib/db/migrate.ts
npx tsx lib/db/seed.ts
```

Expected: `[db] seeded 10 passages`

- [ ] **Step 4: Type-check the project**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add app/page.tsx
git commit -m "feat: wire up main page — editor + inspiration panel integrated"
```

---

## Phase 5: Tests

### Task 24: Integration Test — Search Pipeline

**Files:**
- Create: `tests/integration/search.test.ts`

- [ ] **Step 1: Write the integration test**

Create `tests/integration/search.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run the integration tests**

```bash
npm test -- tests/integration/search.test.ts
```

Expected: PASS (2 tests)

- [ ] **Step 3: Commit**

```bash
git add tests/integration/search.test.ts
git commit -m "test: add search pipeline integration tests"
```

---

### Task 25: E2E Tests

**Files:**
- Create: `playwright.config.ts`, `tests/e2e/writing-flow.spec.ts`, `tests/e2e/theme.spec.ts`

- [ ] **Step 1: Create `playwright.config.ts`**

```typescript
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
  },
})
```

- [ ] **Step 2: Create `tests/e2e/writing-flow.spec.ts`**

```typescript
import { test, expect } from '@playwright/test'

test.describe('writing flow', () => {
  test('editor accepts input and shows word count', async ({ page }) => {
    await page.goto('/')
    const editor = page.locator('.ProseMirror')
    await editor.click()
    await editor.type('The lighthouse keeper stood at the edge of the world.')
    await expect(page.getByText(/\d+ words/)).toBeVisible()
  })

  test('highlighting text shows popover menu', async ({ page }) => {
    await page.goto('/')
    const editor = page.locator('.ProseMirror')
    await editor.click()
    await editor.type('The lighthouse keeper stood at the edge of the world.')
    // Select all text
    await page.keyboard.press('Control+A')
    await expect(page.getByText('Find echoes')).toBeVisible()
    await expect(page.getByText('Expand')).toBeVisible()
    await expect(page.getByText('Explore theme')).toBeVisible()
  })

  test('right panel has Throughlines header and Refresh button', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Throughlines')).toBeVisible()
    await expect(page.getByText('↻ Refresh')).toBeVisible()
  })
})
```

- [ ] **Step 3: Create `tests/e2e/theme.spec.ts`**

```typescript
import { test, expect } from '@playwright/test'

test.describe('theme switcher', () => {
  test('clicking theme dots changes data-theme on html element', async ({ page }) => {
    await page.goto('/')
    // Default is ivory
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'ivory')
    // Click the second dot (mist)
    const dots = page.locator('[title="Cool Mist"]')
    await dots.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
    // Click third dot (dusk)
    await page.locator('[title="Midnight Dusk"]').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dusk')
  })

  test('theme persists across page reload', async ({ page }) => {
    await page.goto('/')
    await page.locator('[title="Cool Mist"]').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
  })
})
```

- [ ] **Step 4: Install Playwright browsers**

```bash
npx playwright install chromium
```

- [ ] **Step 5: Run E2E tests (dev server must be running)**

```bash
npm run test:e2e
```

Expected: 5 tests pass.

- [ ] **Step 6: Run all unit and integration tests**

```bash
npm test
```

Expected: all tests pass.

- [ ] **Step 7: Commit**

```bash
git add playwright.config.ts tests/e2e/
git commit -m "test: add E2E tests for writing flow and theme switching"
```

---

## Done

At this point:
- The app runs at `http://localhost:3000`
- Writing triggers live concept map + inspiration panel updates via SSE
- Highlighting text shows the popover; each action fires a targeted search
- Three themes switchable via the dot picker in the top bar
- Personal archive accepts PDF/TXT/MD/DOCX via the `+ Archive` button
- All unit, integration, and E2E tests pass

**v2 notes (not in scope):**
- Replace/supplement Tavily with targeted literary scrapers (Project Gutenberg, Poetry Foundation)
- Multi-document management (list/delete archived files)
- Cloud document persistence (Supabase or similar)
