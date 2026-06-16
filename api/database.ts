import initSqlJs, { type Database } from 'sql.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DB_DIR = path.resolve(__dirname, '..', 'data')
const DB_PATH = path.join(DB_DIR, 'xieguan.db')
const MIGRATION_PATH = path.resolve(__dirname, '..', 'migrations', '001_init.sql')

const WASM_PATH = path.resolve(
  __dirname, '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm',
)

let db: Database | null = null
let saveTimer: ReturnType<typeof setTimeout> | null = null

function saveDb(): void {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

function debounceSave(): void {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveDb()
    saveTimer = null
  }, 500)
}

async function initDb(): Promise<Database> {
  const SQL = await initSqlJs({
    locateFile: () => WASM_PATH,
  })

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true })
  }

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  const migrationSql = fs.readFileSync(MIGRATION_PATH, 'utf-8')
  db.exec(migrationSql)
  saveDb()

  return db
}

export async function getDb(): Promise<Database> {
  if (db) return db
  return initDb()
}

export function markDirty(): void {
  debounceSave()
}

export function flushDb(): void {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  saveDb()
}

process.on('SIGTERM', () => flushDb())
process.on('SIGINT', () => flushDb())
