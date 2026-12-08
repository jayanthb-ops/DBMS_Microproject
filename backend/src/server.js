const express = require('express');
const cors = require('cors');
const path = require('path');
const { checkConnection } = require('./db');
const { ensureDatabaseInitialized } = require('./initDb');
const authRoutes = require('./routes/auth');
const crudRoutes = require('./routes/crud');
const analyticsRoutes = require('./routes/analytics');
const sqlConsoleRoutes = require('./routes/sqlConsole');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());

// Serve static HTML/CSS/JS frontend
const frontendDir = path.resolve(__dirname, '../../frontend');
app.use(express.static(frontendDir));

app.get('/api/health', async (_req, res) => {
  try {
    const dbInfo = await checkConnection();
    res.json({ status: 'ok', database: dbInfo });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      error: err.message,
      hint: 'Ensure MySQL is running and database environment variables match your MySQL credentials.',
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api', crudRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/sql', sqlConsoleRoutes);

// Centralized error handler
app.use((err, _req, res, _next) => {
  const status = err.code === 'ER_DUP_ENTRY' ? 409 : 500;
  res.status(status).json({
    error: err.sqlMessage || err.message || 'Internal Server Error',
    code: err.code || undefined,
  });
});

async function start() {
  try {
    await ensureDatabaseInitialized();
  } catch (err) {
    console.warn('[startup] Database auto-init skipped/failed:', err.message);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Banking Analytics server running on http://0.0.0.0:${PORT}`);
  });
}

start();
