import { db } from './client'
import { embed } from '../agents/sources/voyage'

const PASSAGES = [
  { content: 'I am alone with the beating of my heart.', author: 'Simone de Beauvoir', title: 'The Woman Destroyed', year: 1967, tags: ['isolation', 'inner monologue'] },
  { content: "Who, if I cried out, would hear me among the angels' hierarchies?", author: 'Rainer Maria Rilke', title: 'Duino Elegies', year: 1923, tags: ['unanswered call', 'longing'] },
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
      [p.content, `[${embedding.join(',')}]`, p.title, p.author, p.year, p.tags]
    )
  }
  console.log(`[db] seeded ${PASSAGES.length} passages`)
}
