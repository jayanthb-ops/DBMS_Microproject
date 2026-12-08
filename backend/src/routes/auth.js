const express = require('express');
const { pool } = require('../db');
const { verifyPassword, signToken, requireAuth } = require('../auth');

const router = express.Router();

router.post('/login', async (req, res, next) => {
  try {
    const { portal, identifier, password, expectedRole } = req.body;
    const cleanId = String(identifier || '').trim();
    const cleanPass = String(password || '');

    if (!cleanId || !cleanPass) {
      return res.status(400).json({ error: 'Please enter both your ID/email and password.' });
    }

    if (portal === 'customer') {
      const [rows] = await pool.query(
        `SELECT c.customer_id, c.full_name, c.email, c.phone, c.home_branch_id,
                b.branch_name, ca.password_hash, ca.is_locked
         FROM CUSTOMER c
         JOIN CUSTOMER_AUTH ca ON c.customer_id = ca.customer_id
         JOIN BRANCH b ON c.home_branch_id = b.branch_id
         WHERE LOWER(c.email) = LOWER(?) OR c.phone = ?
         LIMIT 1`,
        [cleanId, cleanId]
      );

      if (rows.length === 0) {
        return res.status(401).json({ error: 'Invalid customer email/phone or password.' });
      }
      const cust = rows[0];
      if (cust.is_locked) {
        return res.status(403).json({ error: 'Customer NetBanking access is locked. Contact your branch.' });
      }
      if (!verifyPassword(cleanPass, cust.password_hash)) {
        return res.status(401).json({ error: 'Invalid customer email/phone or password.' });
      }

      await pool.query('UPDATE CUSTOMER_AUTH SET last_login_at = NOW() WHERE customer_id = ?', [cust.customer_id]);

      const user = {
        userType: 'customer',
        id: cust.customer_id,
        role: 'Customer',
        fullName: cust.full_name,
        email: cust.email,
        branchId: cust.home_branch_id,
        branchName: cust.branch_name,
      };
      const token = signToken(user);
      return res.json({ token, user });
    }

    // Employee login (Bank Manager or Teller)
    const [rows] = await pool.query(
      `SELECT e.employee_id, e.emp_code, e.full_name, e.email, e.password_hash,
              e.position, e.branch_id, e.is_active, b.branch_name
       FROM EMPLOYEE e
       JOIN BRANCH b ON e.branch_id = b.branch_id
       WHERE LOWER(e.email) = LOWER(?) OR UPPER(e.emp_code) = UPPER(?)
       LIMIT 1`,
      [cleanId, cleanId]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid employee ID/email or password.' });
    }
    const emp = rows[0];
    if (!emp.is_active) {
      return res.status(403).json({ error: 'Employee account is inactive.' });
    }
    if (!verifyPassword(cleanPass, emp.password_hash)) {
      return res.status(401).json({ error: 'Invalid employee ID/email or password.' });
    }
    if (expectedRole && emp.position !== expectedRole) {
      return res.status(403).json({
        error: `This account belongs to "${emp.position.replace('_', ' ')}". Please sign in using the matching role tab.`,
      });
    }

    await pool.query('UPDATE EMPLOYEE SET last_login_at = NOW() WHERE employee_id = ?', [emp.employee_id]);

    const user = {
      userType: 'employee',
      id: emp.employee_id,
      empCode: emp.emp_code,
      role: emp.position, // 'Bank_Manager' | 'Teller'
      fullName: emp.full_name,
      email: emp.email,
      branchId: emp.branch_id,
      branchName: emp.branch_name,
    };
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
