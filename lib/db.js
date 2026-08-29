const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
let schemaPromise;

function getSql() {
  if (!connectionString) {
    throw new Error('DATABASE_URL ou POSTGRES_URL deve ser configurada para conectar ao PostgreSQL.');
  }
  return neon(connectionString);
}

function toPostgres(sql) {
  let index = 0;
  return sql
    .replace(/\b(startDate|receivedDate|user)\b/g, '"$1"')
    .replace(/\?/g, () => `$${++index}`);
}

async function ensureSchema() {
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    const sql = getSql();
    await sql`CREATE TABLE IF NOT EXISTS processes (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, title TEXT, responsible TEXT,
        "startDate" TEXT, deadline TEXT, status TEXT, priority TEXT, notes TEXT
      )`;
    await sql`CREATE TABLE IF NOT EXISTS materials (
        id SERIAL PRIMARY KEY, code TEXT, name TEXT NOT NULL, process TEXT,
        qty INTEGER, supplier TEXT, date TEXT, received BOOLEAN DEFAULT FALSE,
        "receivedDate" TEXT, notes TEXT
      )`;
    await sql`CREATE TABLE IF NOT EXISTS infos (
        id SERIAL PRIMARY KEY, title TEXT NOT NULL, category TEXT, priority TEXT,
        text TEXT, date TEXT
      )`;
    await sql`CREATE TABLE IF NOT EXISTS history (
        id SERIAL PRIMARY KEY, date TEXT, "user" TEXT, action TEXT, detail TEXT
      )`;
    await sql`CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
        name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'admin',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`;
    await sql`CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL
      )`;
    const passwordHash = crypto
      .scryptSync(process.env.ADMIN_PASSWORD || 'admin123', 'sistema-monitoramento', 64)
      .toString('hex');
    await sql.query(
      `INSERT INTO users (username, password_hash, name, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username) DO NOTHING`,
      [process.env.ADMIN_USERNAME || 'admin', passwordHash, 'Administrador', 'admin'],
    );
  })();

  try {
    await schemaPromise;
  } catch (error) {
    schemaPromise = undefined;
    throw error;
  }
}

async function all(query, params = []) {
  await ensureSchema();
  return getSql().query(toPostgres(query), params);
}

async function get(query, params = []) {
  const rows = await all(query, params);
  return rows[0];
}

async function run(query, params = []) {
  await ensureSchema();
  const sql = getSql();
  const normalized = toPostgres(query);
  const needsId =
    /^\s*INSERT\s+/i.test(normalized) &&
    !/\bRETURNING\b/i.test(normalized) &&
    !/\bINSERT\s+INTO\s+sessions\b/i.test(normalized);
  const rows = await sql.query(
    needsId ? `${normalized} RETURNING id` : normalized,
    params,
  );
  return { changes: 1, id: rows[0]?.id };
}

module.exports = { all, get, run };
