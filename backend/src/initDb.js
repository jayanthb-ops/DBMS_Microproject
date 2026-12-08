const fs = require('fs');
const path = require('path');
const { pool } = require('./db');

/**
 * Parse a MySQL script (supporting `DELIMITER $$` blocks for triggers)
 * into individual executable statements, stripping `CREATE DATABASE` and `USE`
 * so the script runs cleanly against any pre-provisioned cloud database.
 */
function parseSqlStatements(sqlText) {
  const lines = sqlText.replace(/\r\n/g, '\n').split('\n');
  let delimiter = ';';
  let buffer = '';
  const statements = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    // Skip empty lines and pure SQL comments when outside a statement
    if (!trimmed || trimmed.startsWith('--')) {
      continue;
    }

    const delimMatch = trimmed.match(/^DELIMITER\s+(\S+)$/i);
    if (delimMatch) {
      delimiter = delimMatch[1];
      continue;
    }

    buffer += (buffer ? '\n' : '') + rawLine;

    if (buffer.trimEnd().endsWith(delimiter)) {
      const idx = buffer.lastIndexOf(delimiter);
      const stmt = buffer.slice(0, idx).trim();
      buffer = '';

      if (!stmt) continue;
      if (/^CREATE\s+DATABASE\b/i.test(stmt)) continue;
      if (/^USE\s+/i.test(stmt)) continue;

      statements.push(stmt);
    }
  }

  if (buffer.trim()) {
    const stmt = buffer.trim();
    if (!/^CREATE\s+DATABASE\b/i.test(stmt) && !/^USE\s+/i.test(stmt)) {
      statements.push(stmt);
    }
  }

  return statements;
}

async function runSqlFile(conn, filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const statements = parseSqlStatements(content);

  for (const stmt of statements) {
    try {
      await conn.query(stmt);
    } catch (err) {
      // Cloud distributed MySQL engines like TiDB Serverless don't support triggers
      const isTrigger = /^CREATE\s+TRIGGER\b/i.test(stmt) || /^DROP\s+TRIGGER\b/i.test(stmt);
      if (isTrigger && (err.code === 'ER_NOT_SUPPORTED_YET' || err.errno === 1235 || err.errno === 1227)) {
        console.warn(`[initDb] Skipping trigger statement (unsupported on this MySQL host): ${err.message}`);
        continue;
      }
      throw err;
    }
  }
}

async function ensureDatabaseInitialized({ force = false } = {}) {
  const conn = await pool.getConnection();
  try {
    if (!force) {
      const [tables] = await conn.query("SHOW TABLES LIKE 'BRANCH'");
      if (tables.length > 0) {
        const [countRows] = await conn.query('SELECT COUNT(*) AS cnt FROM BRANCH');
        if (Number(countRows[0].cnt) > 0) {
          return { initialized: false, reason: 'already_seeded' };
        }
      }
    }

    const sqlDir = path.resolve(__dirname, '../../sql');
    console.log('[initDb] Initializing database schema and seed data...');
    await runSqlFile(conn, path.join(sqlDir, '01_schema.sql'));
    await runSqlFile(conn, path.join(sqlDir, '02_seed_data.sql'));
    console.log('[initDb] Database initialized successfully.');
    return { initialized: true };
  } finally {
    conn.release();
  }
}

if (require.main === module) {
  const force = process.argv.includes('--force');
  ensureDatabaseInitialized({ force })
    .then((res) => {
      console.log('[initDb] Result:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('[initDb] Failed:', err.message);
      process.exit(1);
    });
}

module.exports = { ensureDatabaseInitialized, parseSqlStatements };
