import Anthropic from '@anthropic-ai/sdk'
import { SearchRequest, ClaudeSourceResult } from '../../types'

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

  if (!message.content || message.content.length === 0) {
    throw new Error('Claude source: empty response')
  }
  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  if (!text) {
    throw new Error('Claude source: no text content in response')
  }

  try {
    return JSON.parse(text) as ClaudeSourceResult
  } catch (error) {
    throw new Error(`Claude source: failed to parse response JSON — ${error instanceof Error ? error.message : String(error)}`)
  }
}
