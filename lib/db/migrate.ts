import { readFileSync } from 'fs'
import path from 'path'
import { db } from './client'

export async function migrate() {
  const sql = readFileSync(path.join(process.cwd(), 'lib/db/schema.sql'), 'utf-8')
  await db.query(sql)
  console.log('[db] migrations complete')
}
