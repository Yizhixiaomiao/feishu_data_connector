const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const sqlite = require('./services/sqlite');

const metaRoute = require('./routes/meta');
const tableMetaRoute = require('./routes/table-meta');
const recordsRoute = require('./routes/records');
const connectionsRoute = require('./routes/connections');

async function start() {
  await sqlite.init();

  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use(express.static(path.join(__dirname, '../public')));

  app.use(metaRoute);
  app.use('/api/table_meta', tableMetaRoute);
  app.use('/api/records', recordsRoute);
  app.use('/api/connections', connectionsRoute);

  app.use((err, req, res, _next) => {
    console.error('Unhandled error:', err);
    res.json({
      code: 1254500,
      msg: { zh: '系统错误', en: 'Internal server error' },
    });
  });

  app.listen(config.port, () => {
    console.log(`Server running on http://localhost:${config.port}`);
    console.log(`meta.json: http://localhost:${config.port}/meta.json`);
    console.log(`Connections API: http://localhost:${config.port}/api/connections`);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
