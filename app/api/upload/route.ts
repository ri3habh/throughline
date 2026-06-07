import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { chunkText } from '@/lib/editor/extract'
import { embed } from '@/lib/agents/sources/voyage'
import { randomUUID } from 'crypto'

async function extractText(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer())
  if (file.name.endsWith('.pdf')) {
    const { PDFParse } = await import('pdf-parse')
    const pdfDocument = new PDFParse({ data: buffer })
    const result = await pdfDocument.getText()
    return result.text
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

  try {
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
  } catch (error) {
    return NextResponse.json(
      { error: 'Upload failed', detail: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
