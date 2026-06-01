const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const https = require('https');
const config = require('./config');
const sqlite = require('./services/sqlite');

const metaRoute = require('./routes/meta');
const tableMetaRoute = require('./routes/table-meta');
const recordsRoute = require('./routes/records');
const connectionsRoute = require('./routes/connections');

function createApp() {
  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Request logging
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    console.log('  Headers:', JSON.stringify({
      'content-type': req.headers['content-type'],
      'x-base-request-timestamp': req.headers['x-base-request-timestamp'],
      'x-base-request-nonce': req.headers['x-base-request-nonce'],
      'x-base-request-signature': req.headers['x-base-request-signature']?.substring(0, 10) + '...',
      'user-agent': req.headers['user-agent'],
    }));
    next();
  });

  app.use(express.static(path.join(__dirname, '../public')));
  app.use(express.static(path.join(__dirname, '../client/dist')));

  app.use(metaRoute);
  app.use('/api/table_meta', tableMetaRoute);
  app.use('/api/records', recordsRoute);
  app.use('/api/connections', connectionsRoute);

  app.use((err, req, res, _next) => {
    console.error('Unhandled error:', err);
    res.json({
      code: 1254500,
      msg: 'Internal server error',
    });
  });

  return app;
}

async function start() {
  await sqlite.init();

  const app = createApp();

  // HTTP server
  const httpServer = app.listen(config.port, config.host, () => {
    console.log(`HTTP Server running on http://${config.host}:${config.port}`);
    console.log(`meta.json: http://${config.host}:${config.port}/meta.json`);
    console.log(`Connections API: http://${config.host}:${config.port}/api/connections`);
  });

  // HTTPS server (if certs exist)
  const certPath = path.join(__dirname, '../certs/server.crt');
  const keyPath = path.join(__dirname, '../certs/server.key');

  if (fs.existsSync(certPath) && fs.existsSync(keyPath)) {
    const httpsPort = config.httpsPort || 3001;
    const httpsOptions = {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath),
    };
    const httpsServer = https.createServer(httpsOptions, app);
    httpsServer.listen(httpsPort, config.host, () => {
      console.log(`HTTPS Server running on https://${config.host}:${httpsPort}`);
      console.log(`meta.json: https://${config.host}:${httpsPort}/meta.json`);
      console.log(`Connections API: https://${config.host}:${httpsPort}/api/connections`);
    });
  } else {
    console.log('No SSL certs found, HTTPS server not started');
    console.log('  Generate with: openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout certs/server.key -out certs/server.crt');
  }
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
