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
