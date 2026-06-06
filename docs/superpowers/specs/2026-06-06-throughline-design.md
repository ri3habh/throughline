# Throughline — Design Spec
*2026-06-06*

## Overview

Throughline is a web-based creative writing tool. As you write, a live inspiration panel surfaces similar creative works, parallel passages, evocative imagery, and a concept map of your themes. Highlighting any text fires an agentic search for echoes, expansions, or thematic directions. The application is designed for all creative writers — screenwriters, novelists, poets, lyricists — and prioritises a soft, elegant, typographically beautiful experience.

---

## Architecture

**Stack:** Next.js 14 (app router), TypeScript, Tiptap editor, Postgres + pgvector, Claude API (Anthropic), Tavily API (web search), D3.js (concept map), Unsplash API (imagery).

**Three logical layers:**

- **UI layer** — React components: editor pane, inspiration panel (pinned concept map + scrollable cards), floating popover, theme switcher, status bar.
- **API layer** — Next.js API routes. Two endpoints: `POST /api/search` (auto-update, debounced) and `POST /api/search/highlight` (highlight-triggered deep search). Both stream via Server-Sent Events so results appear progressively.
- **Agent layer** — Search orchestrator that fans out to four sources in parallel, collects results within a timeout window, merges and ranks by relevance, then streams back as SSE events.

**File structure:**
```
app/
  api/
    search/route.ts
    search/highlight/route.ts
  page.tsx
components/
  Editor/
  InspirationPanel/
    ConceptMap.tsx
    PassageCard.tsx
    ImageryGrid.tsx
    MoodPalette.tsx
  PopoverMenu/
  ThemeSwitcher/
lib/
  agents/
    orchestrator.ts
    sources/
      claude.ts
      tavily.ts
      vector.ts
  db/
    client.ts
    schema.ts
    migrations/
  editor/
    extensions.ts
    extract.ts
styles/
  themes.css
```

---

## Editor (Left Panel)

Built on **Tiptap** (ProseMirror wrapper).

**Supported formatting:**
- Bold, italic, H1, H2
- Creative block types: `Scene`, `Act`, `Stanza` — paragraph marks that render a subtle margin label, no forced structure

**Auto-search trigger:**
- Tiptap `onUpdate` fires on every change; debounced at **2 seconds** of inactivity
- Extracts the last ~300 words and sends to `POST /api/search`
- Animated dot in the status bar indicates a background refresh in progress

**Highlight → popover:**
- A Tiptap `SelectionChange` extension watches for non-empty, stable selections (400ms threshold)
- Tiptap's `BubbleMenu` primitive renders the `PopoverMenu` component above the selection
- Three actions: **Find echoes**, **Expand this**, **Explore theme**
- Each fires `POST /api/search/highlight` with the selected text and action type, then refreshes the right panel

**Persistence:**
- Auto-saves to `localStorage` on every change (debounced 1s)
- No backend document persistence in v1 — focus is on the inspiration experience

**Document metadata:**
- Title editable inline in the top bar
- Live word count displayed in the editor toolbar

---

## Inspiration Panel (Right Panel)

Divided into two fixed zones:

### Zone 1 — Pinned Concept Map (top, ~160px, never scrolls)

- Rendered as SVG via **D3.js** force-directed graph
- Nodes are themes/concepts extracted by Claude from current writing; edges are semantic relationships
- Cross-fades to new state on each refresh (persistent nodes stay in place; new nodes animate in)
- Pulsing dot in the label signals a live update
- Clicking a node fires a highlight-style search for that concept, narrowing the cards below

### Zone 2 — Scrollable Cards (below the map)

Three card types, interleaved by relevance score:

**Parallel Passages**
- Pull quote, source attribution, 2–3 semantic tags
- Sourced from vector DB (curated works + personal archive) and Claude
- Tap to expand and show more context

**Evocative Imagery**
- 3-column grid of image tiles from the Unsplash API, filtered by mood/subject
- Soft label per tile (artist, year, or description)
- Tap opens a lightbox

**Mood Palette**
- Horizontal colour strip derived by Claude from the emotional register of the current writing
- Always at the bottom of the card stack; one strip per search

**Refresh behaviour:**
- The 2-second debounce on typing is the primary refresh trigger — the panel stays in sync as you write
- A **30-second idle fallback** fires when no typing has occurred (e.g. you've stopped to read or think); this keeps the panel fresh even when the debounce isn't triggering
- `↻ Refresh` button in the panel header forces an immediate update at any time
- A `Lock` icon on any card pins it to survive refreshes

---

## Data Sources & Agent Pipeline

### Input extraction
Claude receives the last ~300 words (or the highlighted selection) and extracts 3–5 core themes as structured JSON. This object is the shared query for all downstream sources. For highlight searches, the action type shapes Claude's emphasis.

### Four sources (parallel fan-out)

| Source | Returns | Timeout |
|---|---|---|
| Claude API | Concept map nodes + edges, AI passage suggestions, mood palette | 8s |
| Tavily API | Published works, articles, excerpts matching extracted themes | 5s |
| Curated DB (pgvector) | Pre-loaded canonical literary/film works, cosine similarity search on embeddings | 3s |
| Personal archive (pgvector) | User-uploaded docs (PDFs, text), embedded on upload, same table flagged `source: personal` | 3s |

### Merging & ranking
- Results collected within their timeout windows (partial results always returned if a source is slow/down)
- Scored by cosine similarity to extracted theme embeddings
- Deduplicated by content hash
- Personal archive results receive a relevance boost
- Status bar shows `"N of 4 sources"` if any source was skipped

### SSE event order
Concept map → Passages → Imagery metadata → Mood palette. Each event type triggers an independent React state update so the panel fills progressively.

### Personal archive upload
- Drag-and-drop upload modal accessible from the top bar
- Accepted formats: PDF, TXT, MD, DOCX
- On upload: file is chunked (512-token chunks, 64-token overlap), each chunk is embedded via **Voyage AI** (`voyage-3`, Anthropic's recommended embedding partner) and stored in pgvector alongside the raw text
- Files stored as bytea blobs in Postgres (no external storage in v1)

---

## Theme System

Three themes defined entirely as **CSS custom properties** on `:root`:

| Variable | Purpose |
|---|---|
| `--bg` | Page background |
| `--surface` | Card / panel background |
| `--border` | All borders |
| `--text-primary` | Body text |
| `--text-muted` | Labels, metadata |
| `--accent` | Highlights, active states, concept map edges |

Switching themes writes `data-theme="ivory" | "mist" | "dusk"` to `<html>`. Active theme persists to `localStorage`. The concept map SVG reads the same CSS variables so it stays in sync. Font is **Georgia** (system serif) across all three themes — only the palette changes.

**Theme palettes:**

*Warm Ivory* — `#F5F0E8` bg, `#FFFDF7` surface, `#DDD4C0` border, `#3A2E25` text, `#9B8B7A` muted, `#C4A882` accent

*Cool Mist* — `#EDEEF2` bg, `#F7F8FA` surface, `#D8DAE4` border, `#343A52` text, `#8A8FA8` muted, `#9AA0BF` accent

*Midnight Dusk* — `#1C1A24` bg, `#221F2E` surface, `#2E2A3A` border, `#C8C2D8` text, `#7A7490` muted, `#6B5F90` accent

---

## Error Handling

- **Source failure:** pipeline continues with remaining sources; status bar shows `"N of 4 sources"` — no broken UI, always a partial result
- **Full search failure:** right panel shows soft empty state (`"Nothing found this time — try refreshing"`) in muted type; no red error states
- **Editor independence:** the editor never depends on the search pipeline — writing always works regardless of right panel state
- **Upload failure:** toast notification with retry; no partial embeddings written

---

## Testing

- **Unit** (Vitest): theme token coverage, content extraction logic (`lib/editor/extract.ts`), result ranking/deduplication, SSE serialisation
- **Integration**: search pipeline against mocked source adapters — verifies fan-out, timeout behaviour, partial result merging, SSE event order
- **E2E** (Playwright): writing → auto-refresh flow, highlight → popover → search flow, theme switching, personal archive upload
