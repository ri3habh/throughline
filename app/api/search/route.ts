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
