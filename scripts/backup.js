// Creates a complete, timestamped backup of db.sqlite. Run it with: npm run backup
// Do not simply copy db.sqlite: recent changes may still be in db.sqlite-wal.
import { DatabaseSync } from 'node:sqlite'
import { existsSync } from 'node:fs'

if (!existsSync('db.sqlite')) {
  console.error('db.sqlite not found. Run this from the project folder.')
  process.exit(1)
}

const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
const target = `db.backup-${stamp}.sqlite`

const db = new DatabaseSync('db.sqlite')
db.exec(`VACUUM INTO '${target}'`)
db.close()
console.log(`Backup created: ${target}`)
