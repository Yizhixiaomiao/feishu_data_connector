const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const config = require('../config');

const dbDir = path.dirname(config.sqlitePath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let db = null;

async function init() {
  if (db) return db;

  const SQL = await initSqlJs();
  const dbPath = config.sqlitePath;

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS connections (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      host TEXT NOT NULL,
      port INTEGER NOT NULL,
      username TEXT NOT NULL,
      password TEXT NOT NULL,
      database TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  saveToFile();
  return db;
}

function saveToFile() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(config.sqlitePath, buffer);
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function queryOne(sql, params = []) {
  const results = queryAll(sql, params);
  return results.length > 0 ? results[0] : undefined;
}

function run(sql, params = []) {
  db.run(sql, params);
  saveToFile();
  return { changes: db.getRowsModified() };
}

function saveConnection(conn) {
  run(
    `INSERT OR REPLACE INTO connections (id, name, host, port, username, password, database, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
    [conn.id, conn.name, conn.host, conn.port, conn.username, conn.password, conn.database || '']
  );
}

function getConnection(id) {
  return queryOne('SELECT * FROM connections WHERE id = ?', [id]);
}

function listConnections() {
  return queryAll('SELECT * FROM connections ORDER BY updated_at DESC');
}

function deleteConnection(id) {
  run('DELETE FROM connections WHERE id = ?', [id]);
}

module.exports = { init, saveConnection, getConnection, listConnections, deleteConnection };
