const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const host = process.env.DB_HOST || 'localhost';
const defaultSocket = '/run/mysqld/mysqld.sock';
const socketPath =
  process.env.DB_SOCKET ||
  (host === 'localhost' && fs.existsSync(defaultSocket) ? defaultSocket : undefined);

const pool = mysql.createPool({
  ...(socketPath ? { socketPath } : { host, port: Number(process.env.DB_PORT || 3306) }),
  user: process.env.DB_USER || 'bank_user',
  password: process.env.DB_PASSWORD || 'bank_pass123',
  database: process.env.DB_NAME || 'banking_analytics',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  dateStrings: true,
});

async function checkConnection() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query('SELECT VERSION() AS version, DATABASE() AS db, CURRENT_USER() AS currentUser');
    return rows[0];
  } finally {
    conn.release();
  }
}

module.exports = { pool, checkConnection };
