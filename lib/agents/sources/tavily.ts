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
