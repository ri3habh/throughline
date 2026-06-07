import { Pool, QueryResult } from 'pg'

let pool: Pool | null = null

export function getDb(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
  }
  return pool
}

export const db = {
  query: <T = unknown>(text: string, params?: unknown[]) => getDb().query<T>(text, params),
}
