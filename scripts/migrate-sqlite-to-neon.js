const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

function loadEnvironment() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)=(.*)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

function readRows(database, table) {
  const result = database.exec(`SELECT * FROM ${table}`)[0];
  if (!result) return [];
  return result.values.map((values) =>
    Object.fromEntries(result.columns.map((column, index) => [column, values[index]])),
  );
}

async function migrate() {
  loadEnvironment();
  const databasePath = path.join(process.cwd(), 'database.sqlite');
  if (!fs.existsSync(databasePath)) throw new Error('database.sqlite não foi encontrado.');
  if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) {
    throw new Error('DATABASE_URL ou POSTGRES_URL deve ser configurada em .env.local.');
  }

  const SQL = await initSqlJs();
  const sqlite = new SQL.Database(fs.readFileSync(databasePath));
  const { all, run } = require('../lib/db');
  const processes = readRows(sqlite, 'processes');
  const materials = readRows(sqlite, 'materials');
  const infos = readRows(sqlite, 'infos');
  const history = readRows(sqlite, 'history');

  await all('SELECT 1');
  for (const item of processes) {
    await run(
      `INSERT INTO processes (id, name, title, responsible, startDate, deadline, status, priority, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, title = EXCLUDED.title,
      responsible = EXCLUDED.responsible, startDate = EXCLUDED.startDate, deadline = EXCLUDED.deadline,
       status = EXCLUDED.status, priority = EXCLUDED.priority, notes = EXCLUDED.notes`,
      [item.id, item.name, item.title, item.responsible, item.startDate, item.deadline, item.status, item.priority, item.notes],
    );
  }
  for (const item of materials) {
    await run(
      `INSERT INTO materials (id, code, name, process, qty, supplier, date, received, receivedDate, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET code = EXCLUDED.code, name = EXCLUDED.name, process = EXCLUDED.process,
       qty = EXCLUDED.qty, supplier = EXCLUDED.supplier, date = EXCLUDED.date, received = EXCLUDED.received,
      receivedDate = EXCLUDED.receivedDate, notes = EXCLUDED.notes`,
      [item.id, item.code, item.name, item.process, item.qty, item.supplier, item.date, Boolean(item.received), item.receivedDate, item.notes],
    );
  }
  for (const item of infos) {
    await run(
      `INSERT INTO infos (id, title, category, priority, text, date) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category,
       priority = EXCLUDED.priority, text = EXCLUDED.text, date = EXCLUDED.date`,
      [item.id, item.title, item.category, item.priority, item.text, item.date],
    );
  }
  for (const item of history) {
    await run(
      `INSERT INTO history (id, date, user, action, detail) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET date = EXCLUDED.date, user = EXCLUDED.user,
       action = EXCLUDED.action, detail = EXCLUDED.detail`,
      [item.id, item.date, item.user, item.action, item.detail],
    );
  }

  await all(`SELECT setval('materials_id_seq', COALESCE((SELECT MAX(id) FROM materials), 1), true)`);
  await all(`SELECT setval('infos_id_seq', COALESCE((SELECT MAX(id) FROM infos), 1), true)`);
  await all(`SELECT setval('history_id_seq', COALESCE((SELECT MAX(id) FROM history), 1), true)`);
  console.log(`Migração concluída: ${processes.length} processos, ${materials.length} materiais, ${infos.length} informações e ${history.length} registros de histórico.`);
}

migrate().catch((error) => {
  console.error(`Falha na migração: ${error.message}`);
  process.exitCode = 1;
});
