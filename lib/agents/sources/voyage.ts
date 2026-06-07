import { VoyageAIClient } from 'voyageai'

let client: VoyageAIClient | null = null

function getClient() {
  if (!client) {
    client = new VoyageAIClient({ apiKey: process.env.VOYAGE_API_KEY! })
  }
  return client
}

export async function embed(texts: string[]): Promise<number[][]> {
  const response = await getClient().embed({
    input: texts,
    model: 'voyage-3',
  })
  if (!response.data) {
    throw new Error('No embedding data in response')
  }
  return response.data.map((d) => d.embedding as number[])
}
