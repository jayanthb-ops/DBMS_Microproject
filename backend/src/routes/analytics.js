const express = require('express');
const { pool } = require('../db');
const { requireAuth, requireRole } = require('../auth');

const router = express.Router();
router.use(requireAuth);

// Curated queries aligned with Section 3.3 of the Report & Evaluation Rubrics
const CURATED_QUERIES = [
  {
    id: 1,
    title: 'Branch Financial Inclusion & Rural Credit Penetration (VIEW + ORDER BY)',
    category: 'Societal / Financial Inclusion',
    concepts: 'VIEW, LEFT JOIN, Subquery Aggregation, NULLIF, ORDER BY FIELD',
    insight: 'Compares JanDhan basic account share and Green/Social lending across Rural, Semi-Urban, and Urban branches.',
    sql: `SELECT
    region_type,
    branch_name,
    city,
    total_accounts,
    jandhan_accounts,
    ROUND((jandhan_accounts / NULLIF(total_accounts, 0)) * 100, 1) AS jandhan_share_pct,
    total_loans,
    total_loan_principal,
    green_social_loan_amount
FROM vw_branch_financial_inclusion
ORDER BY FIELD(region_type, 'Rural', 'Semi-Urban', 'Urban'), total_loan_principal DESC;`
  },
  {
    id: 2,
    title: 'Green & Social Impact Lending vs. Conventional Loans (JOIN + GROUP BY)',
    category: 'Sustainability / ESG Lending',
    concepts: 'LEFT JOIN, CASE, GROUP BY, COUNT, SUM, AVG',
    insight: 'Evaluates whether subsidized Green/Social loans (Solar, Sustainable Agri, Education, MSME) show lower NPA stress than high-rate Personal loans.',
    sql: `SELECT
    CASE WHEN lp.is_green_or_social = TRUE THEN 'Green / Social Impact' ELSE 'Conventional' END AS portfolio_type,
    lp.category,
    COUNT(l.loan_id) AS loan_count,
    COALESCE(SUM(l.principal_amount), 0) AS total_disbursed,
    ROUND(AVG(l.interest_rate), 2) AS avg_interest_rate,
    SUM(CASE WHEN l.loan_status IN ('Overdue', 'NPA') THEN 1 ELSE 0 END) AS stressed_loans
FROM LOAN_PRODUCT lp
LEFT JOIN LOAN l ON lp.product_id = l.product_id
GROUP BY portfolio_type, lp.category
ORDER BY total_disbursed DESC;`
  },
  {
    id: 3,
    title: 'Early Debt-Stress & Financial Vulnerability Detection (VIEW + HAVING)',
    category: 'Societal / Borrower Protection',
    concepts: 'VIEW, GROUP BY, HAVING, ORDER BY',
    insight: 'Flags borrowers with Debt-to-Income > 50% or delayed/missed EMIs so the bank can offer proactive debt restructuring before default.',
    sql: `SELECT
    customer_id,
    full_name,
    occupation_sector,
    branch_region,
    annual_income,
    credit_score,
    total_outstanding,
    debt_to_income_pct,
    delayed_or_missed_emis
FROM vw_customer_credit_risk
WHERE loan_count > 0
GROUP BY customer_id, full_name, occupation_sector, branch_region, annual_income, credit_score, total_outstanding, debt_to_income_pct, delayed_or_missed_emis
HAVING debt_to_income_pct > 50 OR delayed_or_missed_emis > 0
ORDER BY delayed_or_missed_emis DESC, debt_to_income_pct DESC;`
  },
  {
    id: 4,
    title: 'Loans Exceeding Branch Average Principal (Correlated Nested Subquery)',
    category: 'Credit Concentration Risk',
    concepts: 'JOIN, Correlated Nested Subquery, Scalar Subquery',
    insight: 'Identifies high-exposure borrowers whose loan principal exceeds their home branch average.',
    sql: `SELECT
    c.full_name,
    b.branch_name,
    b.region_type,
    lp.product_name,
    l.principal_amount,
    (SELECT ROUND(AVG(l2.principal_amount), 2)
     FROM LOAN l2
     WHERE l2.branch_id = l.branch_id) AS branch_avg_loan
FROM LOAN l
JOIN CUSTOMER c ON l.customer_id = c.customer_id
JOIN BRANCH b ON l.branch_id = b.branch_id
JOIN LOAN_PRODUCT lp ON l.product_id = lp.product_id
WHERE l.principal_amount > (
    SELECT AVG(l3.principal_amount)
    FROM LOAN l3
    WHERE l3.branch_id = l.branch_id
)
ORDER BY l.principal_amount DESC;`
  },
  {
    id: 5,
    title: 'Monthly Digital vs. Physical Cash Adoption (VIEW + Aggregation)',
    category: 'Sustainability / Paperless Shift',
    concepts: 'VIEW, DATE_FORMAT, GROUP BY, SUM, AVG',
    insight: 'Tracks the shift toward paperless digital channels (UPI, NEFT, IMPS, Auto_Debit) versus physical cash & ATM withdrawals.',
    sql: `SELECT
    txn_month,
    channel_mode,
    SUM(txn_count) AS total_txns,
    SUM(total_volume) AS total_amount,
    ROUND(AVG(avg_txn_amount), 2) AS avg_ticket_size
FROM vw_monthly_txn_channels
GROUP BY txn_month, channel_mode
ORDER BY txn_month ASC, total_amount DESC;`
  },
  {
    id: 6,
    title: 'Channel-Wise Ticket Size Distribution (GROUP BY + HAVING + MIN/MAX)',
    category: 'Transaction Operations',
    concepts: 'GROUP BY, HAVING, COUNT, SUM, AVG, MIN, MAX',
    insight: 'Shows UPI dominates high-frequency micro-payments while NEFT carries high-value payroll and B2B settlements.',
    sql: `SELECT
    channel,
    COUNT(*) AS txn_count,
    SUM(amount) AS total_volume,
    ROUND(AVG(amount), 2) AS avg_amount,
    MIN(amount) AS min_amount,
    MAX(amount) AS max_amount
FROM BANK_TRANSACTION
GROUP BY channel
HAVING COUNT(*) >= 2
ORDER BY total_volume DESC;`
  },
  {
    id: 7,
    title: 'Weak-Entity Repayment Discipline & Interest Collected (JOIN + CASE)',
    category: 'Loan Performance',
    concepts: 'Multi-table JOIN, LEFT JOIN, Weak Entity Aggregation, CASE',
    insight: 'Summarizes on-time, late, and missed EMI counts alongside interest income collected per loan.',
    sql: `SELECT
    l.loan_id,
    c.full_name,
    lp.category,
    l.loan_status,
    COUNT(lr.installment_no) AS recorded_emis,
    SUM(CASE WHEN lr.payment_status = 'Paid' THEN 1 ELSE 0 END) AS paid_on_time,
    SUM(CASE WHEN lr.payment_status = 'Late' THEN 1 ELSE 0 END) AS paid_late,
    SUM(CASE WHEN lr.payment_status = 'Missed' THEN 1 ELSE 0 END) AS missed_emis,
    COALESCE(SUM(CASE WHEN lr.payment_status IN ('Paid', 'Late') THEN lr.interest_component ELSE 0 END), 0) AS interest_collected
FROM LOAN l
JOIN CUSTOMER c ON l.customer_id = c.customer_id
JOIN LOAN_PRODUCT lp ON l.product_id = lp.product_id
LEFT JOIN LOAN_REPAYMENT lr ON l.loan_id = lr.loan_id
GROUP BY l.loan_id, c.full_name, lp.category, l.loan_status
ORDER BY missed_emis DESC, paid_late DESC, l.loan_id ASC;`
  },
  {
    id: 8,
    title: 'Trigger-Generated AML & Cash-Threshold Audit Alerts (JOIN)',
    category: 'Compliance & Fraud Monitoring',
    concepts: 'AFTER INSERT Trigger Verification, Multi-table JOIN, ORDER BY',
    insight: 'Displays high-value (>= INR 1,00,000), large cash (>= INR 50,000), and flagged transactions logged automatically by trg_audit_high_value_txn.',
    sql: `SELECT
    tal.audit_id,
    tal.logged_at,
    a.account_number,
    c.full_name,
    bt.txn_type,
    bt.channel,
    bt.amount,
    tal.alert_reason
FROM TRANSACTION_AUDIT_LOG tal
JOIN BANK_TRANSACTION bt ON tal.txn_id = bt.txn_id
JOIN ACCOUNT a ON tal.account_id = a.account_id
JOIN CUSTOMER c ON a.customer_id = c.customer_id
ORDER BY bt.amount DESC;`
  },
  {
    id: 9,
    title: 'Regional Credit Score vs. Interest Rate Equity Check (JOIN + GROUP BY)',
    category: 'Societal / Equitable Pricing',
    concepts: '3-Table JOIN, GROUP BY, AVG, SUM',
    insight: 'Demonstrates equitable credit access: rural borrowers receive lower average interest rates due to subsidized Sustainable Agri loans.',
    sql: `SELECT
    b.region_type,
    COUNT(DISTINCT c.customer_id) AS customers_with_loans,
    ROUND(AVG(c.credit_score), 0) AS avg_credit_score,
    ROUND(AVG(c.annual_income), 2) AS avg_annual_income,
    ROUND(AVG(l.interest_rate), 2) AS avg_effective_rate,
    SUM(l.principal_amount) AS total_credit_extended
FROM BRANCH b
JOIN LOAN l ON b.branch_id = l.branch_id
JOIN CUSTOMER c ON l.customer_id = c.customer_id
GROUP BY b.region_type
ORDER BY avg_effective_rate ASC;`
  },
  {
    id: 10,
    title: 'Eligible Savers Without Active Loans (NOT IN Subquery)',
    category: 'Growth & Credit Inclusion',
    concepts: 'NOT IN Nested Subquery, JOIN, GROUP BY',
    insight: 'Finds creditworthy deposit-holding customers with zero loans for targeted low-interest green or education credit offers.',
    sql: `SELECT
    c.customer_id,
    c.full_name,
    c.city,
    c.credit_score,
    c.annual_income,
    SUM(a.balance) AS total_deposit_balance
FROM CUSTOMER c
JOIN ACCOUNT a ON c.customer_id = a.customer_id
WHERE c.customer_id NOT IN (SELECT DISTINCT customer_id FROM LOAN)
GROUP BY c.customer_id, c.full_name, c.city, c.credit_score, c.annual_income
ORDER BY total_deposit_balance DESC;`
  }
];

router.get('/overview', async (req, res, next) => {
  try {
    if (req.user.role === 'Customer') {
      const custId = Number(req.user.id);
      const [[kpis]] = await pool.query(
        `SELECT
          (SELECT COUNT(*) FROM ACCOUNT WHERE customer_id = ? AND status = 'Active') AS active_accounts,
          (SELECT COALESCE(SUM(balance), 0) FROM ACCOUNT WHERE customer_id = ?) AS total_deposits,
          (SELECT COUNT(*) FROM BANK_TRANSACTION bt JOIN ACCOUNT a ON bt.account_id = a.account_id WHERE a.customer_id = ?) AS total_transactions,
          (SELECT COALESCE(SUM(bt.amount), 0) FROM BANK_TRANSACTION bt JOIN ACCOUNT a ON bt.account_id = a.account_id WHERE a.customer_id = ?) AS total_txn_volume,
          (SELECT COUNT(*) FROM LOAN WHERE customer_id = ?) AS total_loans,
          (SELECT COALESCE(SUM(principal_amount), 0) FROM LOAN WHERE customer_id = ?) AS total_loan_principal,
          (SELECT COALESCE(SUM(outstanding_balance), 0) FROM LOAN WHERE customer_id = ?) AS total_outstanding,
          (SELECT COUNT(*) FROM LOAN WHERE customer_id = ? AND loan_status IN ('Overdue', 'NPA')) AS stressed_loans,
          0 AS audit_alerts`,
        [custId, custId, custId, custId, custId, custId, custId, custId]
      );
      const [monthlyFlow] = await pool.query(
        `SELECT DATE_FORMAT(bt.txn_timestamp, '%Y-%m') AS ym,
                COUNT(*) AS txn_count,
                COALESCE(SUM(bt.amount), 0) AS total_volume,
                COALESCE(SUM(CASE WHEN bt.txn_type IN ('Deposit', 'Transfer_In') THEN bt.amount ELSE 0 END), 0) AS credit_volume,
                COALESCE(SUM(CASE WHEN bt.txn_type NOT IN ('Deposit', 'Transfer_In') THEN bt.amount ELSE 0 END), 0) AS debit_volume
         FROM BANK_TRANSACTION bt
         JOIN ACCOUNT a ON bt.account_id = a.account_id
         WHERE a.customer_id = ?
         GROUP BY ym
         ORDER BY ym ASC`,
        [custId]
      );
      return res.json({ kpis, monthlyFlow, branchInclusion: [], monthlyChannels: [], loanCategories: [], riskCustomers: [] });
    }

    const [[kpis]] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM CUSTOMER) AS total_customers,
        (SELECT COUNT(*) FROM ACCOUNT WHERE status = 'Active') AS active_accounts,
        (SELECT COALESCE(SUM(balance), 0) FROM ACCOUNT) AS total_deposits,
        (SELECT COUNT(*) FROM BANK_TRANSACTION) AS total_transactions,
        (SELECT COALESCE(SUM(amount), 0) FROM BANK_TRANSACTION) AS total_txn_volume,
        (SELECT COUNT(*) FROM LOAN) AS total_loans,
        (SELECT COALESCE(SUM(principal_amount), 0) FROM LOAN) AS total_loan_principal,
        (SELECT COALESCE(SUM(outstanding_balance), 0) FROM LOAN) AS total_outstanding,
        (SELECT COUNT(*) FROM LOAN WHERE loan_status IN ('Overdue', 'NPA')) AS stressed_loans,
        (SELECT COUNT(*) FROM TRANSACTION_AUDIT_LOG) AS audit_alerts
    `);

    const [monthlyFlow] = await pool.query(`
      SELECT DATE_FORMAT(txn_timestamp, '%Y-%m') AS ym,
             COUNT(*) AS txn_count,
             COALESCE(SUM(amount), 0) AS total_volume,
             COALESCE(SUM(CASE WHEN txn_type IN ('Deposit', 'Transfer_In') THEN amount ELSE 0 END), 0) AS credit_volume,
             COALESCE(SUM(CASE WHEN txn_type NOT IN ('Deposit', 'Transfer_In') THEN amount ELSE 0 END), 0) AS debit_volume
      FROM BANK_TRANSACTION
      GROUP BY ym
      ORDER BY ym ASC
    `);
    const [branchInclusion] = await pool.query('SELECT * FROM vw_branch_financial_inclusion ORDER BY branch_id');
    const [monthlyChannels] = await pool.query('SELECT * FROM vw_monthly_txn_channels ORDER BY txn_month, channel');
    const [loanCategories] = await pool.query(`
      SELECT lp.category, lp.is_green_or_social,
             COUNT(l.loan_id) AS loan_count,
             COALESCE(SUM(l.principal_amount), 0) AS total_principal,
             COALESCE(SUM(l.outstanding_balance), 0) AS total_outstanding,
             SUM(CASE WHEN l.loan_status IN ('Overdue', 'NPA') THEN 1 ELSE 0 END) AS stressed_count
      FROM LOAN_PRODUCT lp
      LEFT JOIN LOAN l ON lp.product_id = l.product_id
      GROUP BY lp.category, lp.is_green_or_social
      ORDER BY total_principal DESC
    `);

    let riskCustomers = [];
    if (req.user.role === 'Bank_Manager') {
      const [riskRows] = await pool.query(`
        SELECT * FROM vw_customer_credit_risk
        WHERE loan_count > 0
        ORDER BY delayed_or_missed_emis DESC, debt_to_income_pct DESC
        LIMIT 8
      `);
      riskCustomers = riskRows;
    }

    res.json({ kpis, monthlyFlow, branchInclusion, monthlyChannels, loanCategories, riskCustomers });
  } catch (err) { next(err); }
});

router.get('/queries', requireRole('Bank_Manager'), (_req, res) => {
  res.json(CURATED_QUERIES);
});

router.get('/queries/:id/run', requireRole('Bank_Manager'), async (req, res, next) => {
  try {
    const queryDef = CURATED_QUERIES.find((q) => q.id === Number(req.params.id));
    if (!queryDef) {
      return res.status(404).json({ error: 'Query not found' });
    }
    const start = Date.now();
    const [rows, fields] = await pool.query(queryDef.sql);
    const executionMs = Date.now() - start;
    res.json({
      query: queryDef,
      columns: fields ? fields.map((f) => f.name) : [],
      rows,
      rowCount: rows.length,
      executionMs,
    });
  } catch (err) { next(err); }
});

module.exports = router;
