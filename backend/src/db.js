const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const connectionUrl = process.env.DATABASE_URL || process.env.MYSQL_URL || '';

function buildPoolConfig() {
  const base = {
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true,
    dateStrings: true,
    enableKeepAlive: true,
    connectTimeout: 15000,
  };

  if (connectionUrl) {
    const parsed = new URL(connectionUrl);
    const dbName = parsed.pathname.replace(/^\//, '') || process.env.DB_NAME || 'banking_analytics';
    const sslParam = (parsed.searchParams.get('ssl-mode') || parsed.searchParams.get('ssl') || '').toLowerCase();
    const useSsl =
      process.env.DB_SSL === 'true' ||
      sslParam === 'required' ||
      sslParam === 'true' ||
      /tidbcloud\.com|aivencloud\.com|clever-cloud\.com|psdb\.cloud/i.test(parsed.hostname);

    return {
      ...base,
      host: parsed.hostname,
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: dbName,
      ...(useSsl ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' } } : {}),
    };
  }

  const host = process.env.DB_HOST || 'localhost';
  const defaultSocket = '/run/mysqld/mysqld.sock';
  const socketPath =
    process.env.DB_SOCKET ||
    (host === 'localhost' && fs.existsSync(defaultSocket) ? defaultSocket : undefined);

  const useSsl =
    process.env.DB_SSL === 'true' ||
    /tidbcloud\.com|aivencloud\.com|clever-cloud\.com|psdb\.cloud/i.test(host);

  return {
    ...base,
    ...(socketPath ? { socketPath } : { host, port: Number(process.env.DB_PORT || 3306) }),
    user: process.env.DB_USER || 'bank_user',
    password: process.env.DB_PASSWORD || 'bank_pass123',
    database: process.env.DB_NAME || 'banking_analytics',
    ...(useSsl ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' } } : {}),
  };
}

const pool = mysql.createPool(buildPoolConfig());

async function checkConnection() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query('SELECT VERSION() AS version, DATABASE() AS db, CURRENT_USER() AS currentUser');
    return rows[0];
  } finally {
    conn.release();
  }
}

module.exports = { pool, checkConnection, buildPoolConfig };
