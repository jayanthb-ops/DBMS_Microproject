import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const shotsDir = path.join(__dirname, 'assets', 'screenshots');
fs.mkdirSync(shotsDir, { recursive: true });

// Load backend/.env
const envPath = path.join(rootDir, 'backend', '.env');
const env = { ...process.env };
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([^#=]+?)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2];
  }
}

const DB_HOST = env.DB_HOST || 'localhost';
const DB_PORT = env.DB_PORT || '3306';
const DB_USER = env.DB_USER || 'bank_user';
const DB_PASSWORD = env.DB_PASSWORD || 'bank_pass123';
const DB_NAME = env.DB_NAME || 'banking_analytics';
const BASE_URL = `http://localhost:${env.PORT || 3000}`;

function runMysqlTable(sql) {
  return execFileSync(
    'mysql',
    ['-t', '-h', DB_HOST, '-P', DB_PORT, '-u', DB_USER, DB_NAME, '-e', sql],
    { env: { ...process.env, MYSQL_PWD: DB_PASSWORD }, encoding: 'utf8' }
  );
}

function renderTerminalPng(title, commandText, outputText, outFile) {
  const esc = (s) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const outLines = outputText.split('\n');
  const maxCols = Math.max(...outLines.map((l) => l.length), 80);
  const width = Math.min(1800, Math.max(1150, Math.ceil(maxCols * 7.6 + 60)));
  const lines = outLines.length + commandText.split('\n').length + 4;
  const height = Math.min(1000, Math.max(280, lines * 18 + 85));
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body { margin: 0; padding: 20px; background: #0f172a; color: #e2e8f0; font-family: "JetBrains Mono", "DejaVu Sans Mono", monospace; font-size: 12px; }
    .bar { color: #94a3b8; font-size: 12px; margin-bottom: 10px; border-bottom: 1px solid #334155; padding-bottom: 6px; }
    .cmd { color: #38bdf8; margin-bottom: 8px; white-space: pre-wrap; }
    pre { margin: 0; white-space: pre; line-height: 1.38; color: #a7f3d0; }
  </style></head><body>
    <div class="bar">mysql [${DB_NAME}] — ${esc(title)}</div>
    <div class="cmd">mysql&gt; ${esc(commandText)}</div>
    <pre>${esc(outputText)}</pre>
  </body></html>`;
  const tmpHtml = outFile.replace(/\.png$/, '.html');
  fs.writeFileSync(tmpHtml, html);
  execFileSync('chromium', [
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    `--window-size=${width},${height}`,
    `--screenshot=${outFile}`,
    `file://${tmpHtml}`,
  ]);
  fs.unlinkSync(tmpHtml);
}

// 1. Capture MySQL CLI DDL & DML proofs
const ddlOut = runMysqlTable('SHOW TABLES; DESCRIBE LOAN_REPAYMENT; SELECT TRIGGER_NAME, EVENT_MANIPULATION, EVENT_OBJECT_TABLE, ACTION_TIMING FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = "banking_analytics";');
renderTerminalPng('DDL, Weak Entity & Triggers Verification', 'SHOW TABLES; DESCRIBE LOAN_REPAYMENT; SELECT TRIGGER_NAME ... FROM information_schema.TRIGGERS;', ddlOut, path.join(shotsDir, '01_ddl_tables.png'));

const dmlOut = runMysqlTable(`
SELECT 'BRANCH' AS table_name, COUNT(*) AS row_count FROM BRANCH
UNION ALL SELECT 'CUSTOMER', COUNT(*) FROM CUSTOMER
UNION ALL SELECT 'ACCOUNT', COUNT(*) FROM ACCOUNT
UNION ALL SELECT 'BANK_TRANSACTION', COUNT(*) FROM BANK_TRANSACTION
UNION ALL SELECT 'LOAN_PRODUCT', COUNT(*) FROM LOAN_PRODUCT
UNION ALL SELECT 'LOAN', COUNT(*) FROM LOAN
UNION ALL SELECT 'LOAN_REPAYMENT', COUNT(*) FROM LOAN_REPAYMENT
UNION ALL SELECT 'TRANSACTION_AUDIT_LOG', COUNT(*) FROM TRANSACTION_AUDIT_LOG;
`);
renderTerminalPng('DML Seeded Row Counts', 'SELECT table_name, COUNT(*) FROM ...;', dmlOut, path.join(shotsDir, '02_dml_counts.png'));

// 2. Capture all 10 analytical queries via live backend API + MySQL CLI
const queries = await (await fetch(`${BASE_URL}/api/analytics/queries`)).json();
for (const q of queries) {
  const out = runMysqlTable(q.sql);
  renderTerminalPng(`Query ${q.id}`, q.sql.trim(), out, path.join(shotsDir, `query_${String(q.id).padStart(2, '0')}.png`));
}

// 3. Capture all 5 Web UI tabs using headless Chromium
const uiPages = [
  ['ui_01_overview.png', `${BASE_URL}/?tab=overview`],
  ['ui_02_transactions.png', `${BASE_URL}/?tab=transactions`],
  ['ui_03_loans.png', `${BASE_URL}/?tab=loans&loan=1`],
  ['ui_04_analytics.png', `${BASE_URL}/?tab=analytics`],
  ['ui_05_terminal.png', `${BASE_URL}/?tab=terminal`],
];

for (const [fname, url] of uiPages) {
  execFileSync('chromium', [
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    '--virtual-time-budget=3500',
    '--window-size=1440,1040',
    `--screenshot=${path.join(shotsDir, fname)}`,
    url,
  ]);
}

console.log('Captured live MySQL & UI screenshots in:', shotsDir);
