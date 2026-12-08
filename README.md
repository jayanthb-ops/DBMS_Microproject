# Banking Transactions & Loan Analytics (MySQL + Node.js + HTML/CSS/JS)

Built for **Database Management Systems (26CS3IPDBM)** in accordance with the course syllabus, evaluation rubrics, and VTU/BMSCE micro-project report template.

## Project Structure

- `sql/01_schema.sql` — 8 normalized tables (3NF/BCNF), constraints, indexes, 2 triggers, 3 analytical views.
- `sql/02_seed_data.sql` — Realistic Indian banking dataset (branches, customers, JanDhan/Savings/Current/Salary accounts, green & conventional loans, weak-entity EMI repayments, and multi-channel transactions).
- `sql/03_analytics_queries.sql` — 10 analytical SQL queries covering JOINs, correlated & `NOT IN` subqueries, `GROUP BY`/`HAVING`, views, triggers, and societal/sustainability insights.
- `backend/` — Node.js + Express + `mysql2` REST API (`src/server.js`, `src/db.js`, `src/routes/*`).
- `frontend/` — Responsive HTML5/CSS3/Vanilla JS dashboard (Overview & ESG, Accounts & ACID Transactions, Loans & Repayments, SQL Analytics Runner, and Web MySQL Terminal).
- `scripts/setup_db.sh` — Initializes `banking_analytics` schema and seed data.
- `scripts/mysql_terminal.sh` — Opens a dedicated MySQL CLI terminal (`--new-window` supported).
- `docs/` — ER diagram, Schema diagram, screenshot capture script, and `.docx` report generator.

## Quick Start

1. **Create the MySQL Database & User** (run as MySQL root, e.g. `sudo mysql` or `mysql -u root -p`):
   ```sql
   CREATE DATABASE IF NOT EXISTS banking_analytics;
   CREATE USER IF NOT EXISTS 'bank_user'@'localhost' IDENTIFIED BY 'bank_pass123';
   GRANT ALL PRIVILEGES ON banking_analytics.* TO 'bank_user'@'localhost';
   FLUSH PRIVILEGES;
   ```
   *(Or edit `backend/.env` with your existing MySQL credentials.)*

2. **Load Schema & Seed Data:**
   ```bash
   ./scripts/setup_db.sh
   ```

3. **Open a Separate MySQL CLI Terminal (optional, anytime):**
   ```bash
   ./scripts/mysql_terminal.sh --new-window
   ```

4. **Start the Node.js Backend + Frontend:**
   ```bash
   cd backend
   npm install
   npm start
   ```
   Open http://localhost:3000 in your browser.

5. **Capture Live Screenshots & Rebuild Report (`.docx`):**
   With the server running on port 3000:
   ```bash
   node docs/capture_screenshots.mjs
   uv run --with python-docx python3 docs/generate_report.py
   ```

## Cloud Deployment (Always-Hosted Public URL)

The backend supports `DATABASE_URL` (or `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME`), TLS (`DB_SSL=true`), and automatically initializes the schema, triggers, views, and seed data on first startup if the database is empty.

1. **Provision a Free MySQL Database** (supports triggers & views):
   - Create a free MySQL add-on on **Clever Cloud** (`DEV` plan, no card required) or **Railway** / **Oracle Cloud**, and copy its `MYSQL_ADDON_URI` / `DATABASE_URL` (`mysql://user:pass@host:port/dbname`).
2. **Deploy the Web Service on Render (using `render.yaml`):**
   - Sign in to [Render](https://render.com) with GitHub -> **New +** -> **Blueprint** -> select `jayanthb-ops/DBMS_Microproject`.
   - Paste your MySQL connection string into `DATABASE_URL` and click **Apply**.
   - Render builds the app and gives you a permanent `https://<service>.onrender.com` URL.
   *(Alternatively, deploy the included `Dockerfile` on Koyeb, Railway, or Fly.io.)*
