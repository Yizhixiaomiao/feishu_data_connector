const config = {
  host: process.env.HOST || '0.0.0.0',
  port: process.env.PORT || 3000,
  httpsPort: process.env.HTTPS_PORT || 3001,
  secretKey: process.env.SECRET_KEY || '',
  sqlitePath: process.env.SQLITE_PATH || './data/connections.db',
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

module.exports = config;
