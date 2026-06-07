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
