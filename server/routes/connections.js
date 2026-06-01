const express = require('express');
const { v4: uuidv4 } = require('uuid');
const sqlite = require('../services/sqlite');
const mysql = require('../services/mysql');
const { generateFieldMappings } = require('../services/field-mapping');

const router = express.Router();

router.get('/', (req, res) => {
  const connections = sqlite.listConnections();
  const safe = connections.map(({ password, ...rest }) => rest);
  res.json({ code: 0, msg: '', data: safe });
});

router.post('/', (req, res) => {
  const { name, host, port, username, password, database } = req.body;
  if (!name || !host || !port || !username) {
    return res.json({ code: 1254400, msg: 'Missing required fields' });
  }
  const id = uuidv4();
  sqlite.saveConnection({ id, name, host, port, username, password, database: database || '' });
  res.json({ code: 0, msg: '', data: { id } });
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const existing = sqlite.getConnection(id);
  if (!existing) {
    return res.json({ code: 1254400, msg: 'Connection not found' });
  }
  const { name, host, port, username, password, database } = req.body;
  sqlite.saveConnection({
    id,
    name: name || existing.name,
    host: host || existing.host,
    port: port || existing.port,
    username: username || existing.username,
    password: password || existing.password,
    database: database !== undefined ? database : existing.database,
  });
  res.json({ code: 0, msg: '' });
});

router.delete('/:id', (req, res) => {
  sqlite.deleteConnection(req.params.id);
  res.json({ code: 0, msg: '' });
});

router.post('/test', async (req, res) => {
  try {
    const { host, port, username, password } = req.body;
    await mysql.testConnection({ host, port, username, password });
    res.json({ code: 0, msg: '', data: { success: true } });
  } catch (err) {
    res.json({ code: 1254400, msg: `Connection failed: ${err.message}` });
  }
});

router.get('/:id/databases', async (req, res) => {
  try {
    const conn = sqlite.getConnection(req.params.id);
    if (!conn) {
      return res.json({ code: 1254400, msg: 'Connection not found' });
    }
    const databases = await mysql.listDatabases(conn);
    console.log('[databases API] connection:', req.params.id, 'result:', JSON.stringify(databases));
    res.json({ code: 0, msg: '', data: databases });
  } catch (err) {
    console.error('[databases API] error:', err.message);
    res.json({ code: 1254500, msg: `Query failed: ${err.message}` });
  }
});

router.get('/:id/tables', async (req, res) => {
  try {
    const conn = sqlite.getConnection(req.params.id);
    if (!conn) {
      return res.json({ code: 1254400, msg: 'Connection not found' });
    }
    const database = req.query.db;
    if (!database) {
      return res.json({ code: 1254400, msg: 'Database is required' });
    }
    const tables = await mysql.listTables(conn, database);
    res.json({ code: 0, msg: '', data: tables });
  } catch (err) {
    res.json({ code: 1254500, msg: `Query failed: ${err.message}` });
  }
});

router.get('/:id/schema', async (req, res) => {
  try {
    const conn = sqlite.getConnection(req.params.id);
    if (!conn) {
      return res.json({ code: 1254400, msg: 'Connection not found' });
    }
    const database = req.query.db;
    const table = req.query.table;
    if (!database || !table) {
      return res.json({ code: 1254400, msg: 'Database and table are required' });
    }
    const columns = await mysql.getTableSchema(conn, database, table);
    const primaryKeys = await mysql.getPrimaryKey(conn, database, table);
    const fieldMappings = generateFieldMappings(columns, primaryKeys);
    res.json({ code: 0, msg: '', data: { columns, fieldMappings } });
  } catch (err) {
    res.json({ code: 1254500, msg: `Query failed: ${err.message}` });
  }
});

module.exports = router;
