const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const crypto = require('crypto');

const dbPath = path.resolve(process.cwd(), 'database.sqlite');
const databaseState = globalThis;
const db = databaseState.sistemaMonitoramentoDb || new sqlite3.Database(dbPath);

if (!databaseState.sistemaMonitoramentoDb) {
  db.configure('busyTimeout', 10000);
  databaseState.sistemaMonitoramentoDb = db;
}

if (
  process.env.NEXT_PHASE !== 'phase-production-build' &&
  !databaseState.sistemaMonitoramentoSchemaReady
) {
  databaseState.sistemaMonitoramentoSchemaReady = true;
  db.serialize(() => {
  // Tabela de Processos
  db.run(`CREATE TABLE IF NOT EXISTS processes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    title TEXT,
    responsible TEXT,
    startDate TEXT,
    deadline TEXT,
    status TEXT,
    priority TEXT,
    notes TEXT
  )`);

  // Tabela de Materiais
  db.run(`CREATE TABLE IF NOT EXISTS materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT,
    name TEXT NOT NULL,
    process TEXT,
    qty INTEGER,
    supplier TEXT,
    date TEXT,
    received INTEGER DEFAULT 0,
    receivedDate TEXT,
    notes TEXT
  )`);

  // Tabela de Informações
  db.run(`CREATE TABLE IF NOT EXISTS infos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT,
    priority TEXT,
    text TEXT,
    date TEXT
  )`);

  // Tabela de Histórico
  db.run(`CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT,
    user TEXT,
    action TEXT,
    detail TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`);

  const passwordHash = crypto.scryptSync('admin123', 'sistema-monitoramento', 64).toString('hex');
  db.run(
    `INSERT OR IGNORE INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)`,
    ['admin', passwordHash, 'Administrador', 'admin'],
  );
  });
}

module.exports = db;
