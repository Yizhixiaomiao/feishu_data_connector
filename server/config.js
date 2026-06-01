const config = {
  port: process.env.PORT || 3000,
  secretKey: process.env.SECRET_KEY || '',
  sqlitePath: process.env.SQLITE_PATH || './data/connections.db',
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

module.exports = config;
