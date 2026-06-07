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

  let unsplashResult: import('../types').ImageResult[] | null = null

  if (claudeResult?.imageQuery) {
    unsplashResult = await withTimeout(fetchImages(claudeResult.imageQuery), 4000)
    if (unsplashResult && unsplashResult.length > 0) {
      yield { type: 'imagery', data: unsplashResult }
    }
  }

  if (claudeResult?.moodPalette) {
    yield { type: 'mood', data: claudeResult.moodPalette }
  }

  const active = [
    claudeResult,
    tavilyResult.status === 'fulfilled' ? tavilyResult.value : null,
    vectorResult.status === 'fulfilled' ? vectorResult.value : null,
    unsplashResult,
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
