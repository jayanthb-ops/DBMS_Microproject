const express = require('express');
const { pool } = require('../db');
const { requireAuth, requireRole } = require('../auth');

const router = express.Router();
router.use(requireAuth, requireRole('Bank_Manager'));

// Safe read-only SQL Console for interactive DBMS inspection in the UI
const ALLOWED_PREFIXES = /^(SELECT|SHOW|DESCRIBE|DESC|EXPLAIN|WITH)\b/i;
const FORBIDDEN_KEYWORDS = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|GRANT|REVOKE|REPLACE|CALL|LOCK|UNLOCK)\b/i;

router.post('/execute', async (req, res, next) => {
  try {
    const rawSql = String(req.body.sql || '').trim();
    if (!rawSql) {
      return res.status(400).json({ error: 'Please enter a SQL statement.' });
    }

    // Remove trailing semicolon and block multi-statement chaining
    const cleaned = rawSql.replace(/;\s*$/, '');
    if (cleaned.includes(';')) {
      return res.status(400).json({ error: 'Only a single SQL statement is allowed per execution in the web terminal.' });
    }
    if (!ALLOWED_PREFIXES.test(cleaned) || FORBIDDEN_KEYWORDS.test(cleaned)) {
      return res.status(403).json({
        error: 'Web SQL Terminal is restricted to read-only inspection queries (SELECT, SHOW, DESCRIBE, EXPLAIN, WITH). Use ./scripts/mysql_terminal.sh for full DDL/DML access.',
      });
    }

    const start = Date.now();
    const [rows, fields] = await pool.query(cleaned);
    const executionMs = Date.now() - start;

    res.json({
      columns: Array.isArray(fields) ? fields.map((f) => f.name) : [],
      rows: Array.isArray(rows) ? rows : [],
      rowCount: Array.isArray(rows) ? rows.length : 0,
      executionMs,
    });
  } catch (err) {
    res.status(400).json({ error: err.sqlMessage || err.message });
  }
});

module.exports = router;
