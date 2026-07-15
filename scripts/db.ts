/**
 * DB setup runner.
 *   npx tsx scripts/db.ts migrate   # create tables + extensions
 *   npx tsx scripts/db.ts seed      # embed + insert curated passages (needs VOYAGE_API_KEY)
 *   npx tsx scripts/db.ts all       # migrate then seed
 *
 * Loads .env.local manually so it works outside the Next.js runtime.
 */
import { readFileSync } from 'fs'
import path from 'path'

function loadEnv() {
  const file = path.join(process.cwd(), '.env.local')
  let raw = ''
  try {
    raw = readFileSync(file, 'utf-8')
  } catch {
    console.warn('[db] no .env.local found — relying on process env')
    return
  }
  for (const line of raw.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    const value = trimmed.slice(eq + 1).trim()
    if (!(key in process.env) || !process.env[key]) process.env[key] = value
  }
}

async function main() {
  loadEnv()
  const cmd = process.argv[2] ?? 'all'
  const { migrate } = await import('../lib/db/migrate')
  const { seed } = await import('../lib/db/seed')

  if (cmd === 'migrate' || cmd === 'all') await migrate()
  if (cmd === 'seed' || cmd === 'all') await seed()

  process.exit(0)
}

main().catch((err) => {
  console.error('[db] error:', err)
  process.exit(1)
})
