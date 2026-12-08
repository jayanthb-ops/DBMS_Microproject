const express = require('express');
const { pool } = require('../db');
const { hashPassword, requireAuth, requireRole } = require('../auth');

const router = express.Router();

const DEBIT_TYPES = new Set(['Withdrawal', 'Transfer_Out', 'Loan_EMI']);
const CUSTOMER_DIGITAL_CHANNELS = new Set(['UPI', 'NEFT', 'IMPS']);

router.use(requireAuth);

// Reference lists
router.get('/branches', async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM BRANCH ORDER BY branch_id');
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/loan-products', async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM LOAN_PRODUCT ORDER BY product_id');
    res.json(rows);
  } catch (err) { next(err); }
});

// Customers
router.get('/customers', async (req, res, next) => {
  try {
    const isCustomer = req.user.role === 'Customer';
    const [rows] = await pool.query(
      `SELECT c.*, b.branch_name, b.region_type
       FROM CUSTOMER c
       JOIN BRANCH b ON c.home_branch_id = b.branch_id
       ${isCustomer ? 'WHERE c.customer_id = ?' : ''}
       ORDER BY c.customer_id DESC`,
      isCustomer ? [Number(req.user.id)] : []
    );
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/customers', requireRole('Bank_Manager', 'Teller'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { full_name, email, phone, dob, annual_income, credit_score, occupation_sector, city, home_branch_id, password } = req.body;
    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO CUSTOMER (full_name, email, phone, dob, annual_income, credit_score, occupation_sector, city, home_branch_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [full_name, email, phone, dob, Number(annual_income), Number(credit_score), occupation_sector, city, Number(home_branch_id)]
    );

    const passwordHash = hashPassword(password || 'User@123');
    await conn.query(
      `INSERT INTO CUSTOMER_AUTH (customer_id, password_hash, is_locked) VALUES (?, ?, FALSE)`,
      [result.insertId, passwordHash]
    );

    await conn.commit();
    res.status(201).json({
      customer_id: result.insertId,
      message: `Customer created successfully (NetBanking login enabled; default password: ${password ? 'custom' : 'User@123'})`,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// Accounts
router.get('/accounts', async (req, res, next) => {
  try {
    const isCustomer = req.user.role === 'Customer';
    const [rows] = await pool.query(
      `SELECT a.*, c.full_name, b.branch_name, b.region_type
       FROM ACCOUNT a
       JOIN CUSTOMER c ON a.customer_id = c.customer_id
       JOIN BRANCH b ON a.branch_id = b.branch_id
       ${isCustomer ? 'WHERE a.customer_id = ?' : ''}
       ORDER BY a.account_id DESC`,
      isCustomer ? [Number(req.user.id)] : []
    );
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/accounts', requireRole('Bank_Manager', 'Teller'), async (req, res, next) => {
  try {
    const { account_number, customer_id, branch_id, account_type, balance, opened_date } = req.body;
    const [result] = await pool.query(
      `INSERT INTO ACCOUNT (account_number, customer_id, branch_id, account_type, balance, status, opened_date)
       VALUES (?, ?, ?, ?, ?, 'Active', ?)`,
      [account_number, Number(customer_id), Number(branch_id), account_type, Number(balance || 0), opened_date || new Date().toISOString().slice(0, 10)]
    );
    res.status(201).json({ account_id: result.insertId, message: 'Account opened successfully' });
  } catch (err) { next(err); }
});

// Transactions (with explicit ACID SQL transaction + FOR UPDATE lock + role enforcement)
router.get('/transactions', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit || 100), 500);
    const channel = req.query.channel;
    const conditions = [];
    const params = [];

    if (req.user.role === 'Customer') {
      conditions.push('a.customer_id = ?');
      params.push(Number(req.user.id));
    }
    if (channel && channel !== 'ALL') {
      conditions.push('bt.channel = ?');
      params.push(channel);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(limit);

    const [rows] = await pool.query(
      `SELECT bt.*, a.account_number, c.full_name, b.branch_name
       FROM BANK_TRANSACTION bt
       JOIN ACCOUNT a ON bt.account_id = a.account_id
       JOIN CUSTOMER c ON a.customer_id = c.customer_id
       JOIN BRANCH b ON a.branch_id = b.branch_id
       ${whereClause}
       ORDER BY bt.txn_timestamp DESC, bt.txn_id DESC
       LIMIT ?`,
      params
    );
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/transactions', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { account_id, txn_type, channel, amount, merchant_or_counterparty, description, is_flagged } = req.body;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ error: 'Transaction amount must be greater than zero' });
    }

    if (req.user.role === 'Customer' && !CUSTOMER_DIGITAL_CHANNELS.has(channel)) {
      return res.status(403).json({
        error: 'NetBanking customers can only execute digital transfers via UPI, NEFT, or IMPS.',
      });
    }

    await conn.beginTransaction();

    // Lock account row for atomic balance update (Two-Phase Locking / ACID)
    const [accRows] = await conn.query(
      'SELECT account_id, customer_id, balance, status FROM ACCOUNT WHERE account_id = ? FOR UPDATE',
      [Number(account_id)]
    );
    if (accRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Account not found' });
    }
    const account = accRows[0];

    if (req.user.role === 'Customer' && Number(account.customer_id) !== Number(req.user.id)) {
      await conn.rollback();
      return res.status(403).json({ error: 'You can only transact on your own accounts.' });
    }

    if (account.status !== 'Active') {
      await conn.rollback();
      return res.status(400).json({ error: `Account is ${account.status}; transactions are disabled` });
    }

    const isDebit = DEBIT_TYPES.has(txn_type);
    if (isDebit && Number(account.balance) < numericAmount) {
      await conn.rollback();
      return res.status(400).json({ error: `Insufficient balance (Available: INR ${account.balance})` });
    }

    const delta = isDebit ? -numericAmount : numericAmount;
    await conn.query('UPDATE ACCOUNT SET balance = balance + ? WHERE account_id = ?', [delta, Number(account_id)]);

    const [insertRes] = await conn.query(
      `INSERT INTO BANK_TRANSACTION (account_id, txn_type, channel, amount, merchant_or_counterparty, description, is_flagged)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(account_id),
        txn_type,
        channel,
        numericAmount,
        merchant_or_counterparty,
        description || '',
        req.user.role === 'Customer' ? false : Boolean(is_flagged),
      ]
    );

    await conn.commit();

    const [auditRows] = await pool.query('SELECT * FROM TRANSACTION_AUDIT_LOG WHERE txn_id = ?', [insertRes.insertId]);

    res.status(201).json({
      txn_id: insertRes.insertId,
      new_balance: Number((Number(account.balance) + delta).toFixed(2)),
      audit_triggered: auditRows.length > 0,
      audit_alert: auditRows[0] || null,
      message: 'Transaction committed successfully',
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// Audit Alerts (Bank Manager only)
router.get('/audit-alerts', requireRole('Bank_Manager'), async (_req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT tal.*, bt.txn_type, bt.channel, bt.amount, bt.merchant_or_counterparty,
             a.account_number, c.full_name
      FROM TRANSACTION_AUDIT_LOG tal
      JOIN BANK_TRANSACTION bt ON tal.txn_id = bt.txn_id
      JOIN ACCOUNT a ON tal.account_id = a.account_id
      JOIN CUSTOMER c ON a.customer_id = c.customer_id
      ORDER BY tal.logged_at DESC, tal.audit_id DESC
    `);
    res.json(rows);
  } catch (err) { next(err); }
});

// Loans & Weak Entity Repayments
router.get('/loans', async (req, res, next) => {
  try {
    const isCustomer = req.user.role === 'Customer';
    const [rows] = await pool.query(
      `SELECT l.*, c.full_name, c.credit_score, b.branch_name, b.region_type,
              lp.product_name, lp.category, lp.is_green_or_social
       FROM LOAN l
       JOIN CUSTOMER c ON l.customer_id = c.customer_id
       JOIN BRANCH b ON l.branch_id = b.branch_id
       JOIN LOAN_PRODUCT lp ON l.product_id = lp.product_id
       ${isCustomer ? 'WHERE l.customer_id = ?' : ''}
       ORDER BY l.loan_id DESC`,
      isCustomer ? [Number(req.user.id)] : []
    );
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/loans', requireRole('Bank_Manager'), async (req, res, next) => {
  try {
    const { customer_id, branch_id, product_id, principal_amount, interest_rate, tenure_months, disbursement_date } = req.body;
    const principal = Number(principal_amount);
    const [result] = await pool.query(
      `INSERT INTO LOAN (customer_id, branch_id, product_id, principal_amount, interest_rate, tenure_months, disbursement_date, loan_status, outstanding_balance)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Active', ?)`,
      [
        Number(customer_id),
        Number(branch_id),
        Number(product_id),
        principal,
        Number(interest_rate),
        Number(tenure_months),
        disbursement_date || new Date().toISOString().slice(0, 10),
        principal,
      ]
    );
    res.status(201).json({ loan_id: result.insertId, message: 'Loan sanctioned and disbursed' });
  } catch (err) { next(err); }
});

router.get('/loans/:loanId/repayments', async (req, res, next) => {
  try {
    const loanId = Number(req.params.loanId);
    if (req.user.role === 'Customer') {
      const [loanRows] = await pool.query('SELECT customer_id FROM LOAN WHERE loan_id = ?', [loanId]);
      if (loanRows.length === 0 || Number(loanRows[0].customer_id) !== Number(req.user.id)) {
        return res.status(403).json({ error: 'You can only view repayment schedules for your own loans.' });
      }
    }
    const [rows] = await pool.query(
      `SELECT * FROM LOAN_REPAYMENT WHERE loan_id = ? ORDER BY installment_no ASC`,
      [loanId]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/repayments', requireRole('Bank_Manager', 'Teller'), async (req, res, next) => {
  try {
    const { loan_id, installment_no, due_date, paid_date, emi_amount, principal_component, interest_component, payment_status } = req.body;
    await pool.query(
      `INSERT INTO LOAN_REPAYMENT (loan_id, installment_no, due_date, paid_date, emi_amount, principal_component, interest_component, payment_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(loan_id),
        Number(installment_no),
        due_date,
        payment_status === 'Missed' || payment_status === 'Scheduled' ? null : (paid_date || due_date),
        Number(emi_amount),
        Number(principal_component),
        Number(interest_component),
        payment_status,
      ]
    );

    const [loanRows] = await pool.query('SELECT loan_id, loan_status, outstanding_balance FROM LOAN WHERE loan_id = ?', [Number(loan_id)]);
    res.status(201).json({
      message: 'Installment recorded (Trigger synchronized loan balance & status)',
      updated_loan: loanRows[0] || null,
    });
  } catch (err) { next(err); }
});

module.exports = router;
