const mysql = require('mysql2/promise');

async function createConnection(config) {
  const conn = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.username,
    password: config.password,
    connectTimeout: 10000,
  });
  return conn;
}

async function testConnection(config) {
  const conn = await createConnection(config);
  await conn.ping();
  await conn.end();
  return true;
}

async function listDatabases(config) {
  const conn = await createConnection(config);
  const [rows] = await conn.query('SHOW DATABASES');
  await conn.end();
  return rows.map(r => r.Database).filter(d => !['information_schema', 'mysql', 'performance_schema', 'sys'].includes(d));
}

async function listTables(config, database) {
  const conn = await createConnection(config);
  const [rows] = await conn.query(`SHOW TABLES FROM \`${database}\``);
  await conn.end();
  const key = `Tables_in_${database}`;
  return rows.map(r => r[key]);
}

async function getTableSchema(config, database, table) {
  const conn = await createConnection(config);
  const [columns] = await conn.query(`SHOW COLUMNS FROM \`${database}\`.\`${table}\``);
  await conn.end();
  return columns;
}

async function getTableRecords(config, database, table, offset, pageSize) {
  const conn = await createConnection(config);
  const [rows] = await conn.query(
    `SELECT * FROM \`${database}\`.\`${table}\` LIMIT ? OFFSET ?`,
    [pageSize, offset]
  );
  await conn.end();
  return rows;
}

async function getRecordCount(config, database, table) {
  const conn = await createConnection(config);
  const [rows] = await conn.query(`SELECT COUNT(*) as count FROM \`${database}\`.\`${table}\``);
  await conn.end();
  return rows[0].count;
}

async function getPrimaryKey(config, database, table) {
  const conn = await createConnection(config);
  const [rows] = await conn.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_NAME = 'PRIMARY'`,
    [database, table]
  );
  await conn.end();
  return rows.map(r => r.COLUMN_NAME);
}

module.exports = {
  testConnection,
  listDatabases,
  listTables,
  getTableSchema,
  getTableRecords,
  getRecordCount,
  getPrimaryKey,
};
