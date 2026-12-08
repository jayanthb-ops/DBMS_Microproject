-- ============================================================================
-- Banking Transactions & Loan Analytics Database Schema (MySQL 9.x)
-- Course: Database Management Systems (26CS3IPDBM)
-- Normalized up to 3NF / BCNF
-- ============================================================================

CREATE DATABASE IF NOT EXISTS banking_analytics
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE banking_analytics;

-- Drop objects in reverse dependency order for clean re-runs
DROP TRIGGER IF EXISTS trg_audit_high_value_txn;
DROP TRIGGER IF EXISTS trg_sync_loan_on_repayment;
DROP VIEW IF EXISTS vw_monthly_txn_channels;
DROP VIEW IF EXISTS vw_customer_credit_risk;
DROP VIEW IF EXISTS vw_branch_financial_inclusion;

DROP TABLE IF EXISTS CUSTOMER_AUTH;
DROP TABLE IF EXISTS EMPLOYEE;
DROP TABLE IF EXISTS TRANSACTION_AUDIT_LOG;
DROP TABLE IF EXISTS LOAN_REPAYMENT;
DROP TABLE IF EXISTS LOAN;
DROP TABLE IF EXISTS LOAN_PRODUCT;
DROP TABLE IF EXISTS BANK_TRANSACTION;
DROP TABLE IF EXISTS ACCOUNT;
DROP TABLE IF EXISTS CUSTOMER;
DROP TABLE IF EXISTS BRANCH;

-- 1. BRANCH
CREATE TABLE BRANCH (
    branch_id      INT PRIMARY KEY AUTO_INCREMENT,
    branch_name    VARCHAR(100) NOT NULL,
    ifsc_code      CHAR(11) NOT NULL UNIQUE,
    city           VARCHAR(60) NOT NULL,
    region_type    ENUM('Urban', 'Semi-Urban', 'Rural') NOT NULL,
    opened_date    DATE NOT NULL,
    CONSTRAINT chk_ifsc_format CHECK (CHAR_LENGTH(ifsc_code) = 11)
) ENGINE=InnoDB;

-- 2. CUSTOMER
CREATE TABLE CUSTOMER (
    customer_id        INT PRIMARY KEY AUTO_INCREMENT,
    full_name          VARCHAR(100) NOT NULL,
    email              VARCHAR(120) NOT NULL UNIQUE,
    phone              VARCHAR(15) NOT NULL UNIQUE,
    dob                DATE NOT NULL,
    annual_income      DECIMAL(12, 2) NOT NULL,
    credit_score       INT NOT NULL,
    occupation_sector  VARCHAR(60) NOT NULL,
    city               VARCHAR(60) NOT NULL,
    home_branch_id     INT NOT NULL,
    CONSTRAINT chk_income_nonneg CHECK (annual_income >= 0),
    CONSTRAINT chk_credit_score CHECK (credit_score BETWEEN 300 AND 900),
    CONSTRAINT fk_customer_branch
        FOREIGN KEY (home_branch_id) REFERENCES BRANCH(branch_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 3. ACCOUNT
CREATE TABLE ACCOUNT (
    account_id     INT PRIMARY KEY AUTO_INCREMENT,
    account_number VARCHAR(20) NOT NULL UNIQUE,
    customer_id    INT NOT NULL,
    branch_id      INT NOT NULL,
    account_type   ENUM('Savings', 'Current', 'Salary', 'JanDhan_Basic') NOT NULL,
    balance        DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    status         ENUM('Active', 'Frozen', 'Closed') NOT NULL DEFAULT 'Active',
    opened_date    DATE NOT NULL,
    CONSTRAINT chk_balance_nonneg CHECK (balance >= 0),
    CONSTRAINT fk_account_customer
        FOREIGN KEY (customer_id) REFERENCES CUSTOMER(customer_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_account_branch
        FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 4. BANK_TRANSACTION
CREATE TABLE BANK_TRANSACTION (
    txn_id                  INT PRIMARY KEY AUTO_INCREMENT,
    account_id              INT NOT NULL,
    txn_type                ENUM('Deposit', 'Withdrawal', 'Transfer_Out', 'Transfer_In', 'Loan_EMI') NOT NULL,
    channel                 ENUM('UPI', 'NEFT', 'IMPS', 'ATM', 'Branch_Cash', 'Auto_Debit') NOT NULL,
    amount                  DECIMAL(14, 2) NOT NULL,
    txn_timestamp           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    merchant_or_counterparty VARCHAR(120) NOT NULL,
    description             VARCHAR(255),
    is_flagged              BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT chk_txn_amount_pos CHECK (amount > 0),
    CONSTRAINT fk_txn_account
        FOREIGN KEY (account_id) REFERENCES ACCOUNT(account_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. LOAN_PRODUCT (Eliminates transitive dependencies from LOAN for 3NF)
CREATE TABLE LOAN_PRODUCT (
    product_id          INT PRIMARY KEY AUTO_INCREMENT,
    product_name        VARCHAR(100) NOT NULL UNIQUE,
    category            ENUM('Green_Energy', 'Sustainable_Agri', 'Education', 'Housing', 'MSME', 'Personal') NOT NULL,
    base_interest_rate  DECIMAL(5, 2) NOT NULL,
    max_tenure_months   INT NOT NULL,
    is_green_or_social  BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT chk_base_rate CHECK (base_interest_rate > 0 AND base_interest_rate <= 36.00),
    CONSTRAINT chk_max_tenure CHECK (max_tenure_months BETWEEN 6 AND 360)
) ENGINE=InnoDB;

-- 6. LOAN
CREATE TABLE LOAN (
    loan_id             INT PRIMARY KEY AUTO_INCREMENT,
    customer_id         INT NOT NULL,
    branch_id           INT NOT NULL,
    product_id          INT NOT NULL,
    principal_amount    DECIMAL(14, 2) NOT NULL,
    interest_rate       DECIMAL(5, 2) NOT NULL,
    tenure_months       INT NOT NULL,
    disbursement_date   DATE NOT NULL,
    loan_status         ENUM('Active', 'Closed', 'Overdue', 'NPA') NOT NULL DEFAULT 'Active',
    outstanding_balance DECIMAL(14, 2) NOT NULL,
    CONSTRAINT chk_principal_pos CHECK (principal_amount > 0),
    CONSTRAINT chk_loan_rate CHECK (interest_rate > 0 AND interest_rate <= 36.00),
    CONSTRAINT chk_tenure_pos CHECK (tenure_months > 0),
    CONSTRAINT chk_outstanding_nonneg CHECK (outstanding_balance >= 0),
    CONSTRAINT fk_loan_customer
        FOREIGN KEY (customer_id) REFERENCES CUSTOMER(customer_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_loan_branch
        FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_loan_product
        FOREIGN KEY (product_id) REFERENCES LOAN_PRODUCT(product_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 7. LOAN_REPAYMENT (Weak Entity identified by loan_id + installment_no)
CREATE TABLE LOAN_REPAYMENT (
    loan_id              INT NOT NULL,
    installment_no       INT NOT NULL,
    due_date             DATE NOT NULL,
    paid_date            DATE NULL,
    emi_amount           DECIMAL(12, 2) NOT NULL,
    principal_component  DECIMAL(12, 2) NOT NULL,
    interest_component   DECIMAL(12, 2) NOT NULL,
    payment_status       ENUM('Paid', 'Late', 'Missed', 'Scheduled') NOT NULL,
    PRIMARY KEY (loan_id, installment_no),
    CONSTRAINT chk_installment_pos CHECK (installment_no > 0),
    CONSTRAINT chk_emi_pos CHECK (emi_amount > 0),
    CONSTRAINT chk_components_nonneg CHECK (principal_component >= 0 AND interest_component >= 0),
    CONSTRAINT fk_repayment_loan
        FOREIGN KEY (loan_id) REFERENCES LOAN(loan_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. TRANSACTION_AUDIT_LOG (Populated automatically via Trigger)
CREATE TABLE TRANSACTION_AUDIT_LOG (
    audit_id     INT PRIMARY KEY AUTO_INCREMENT,
    txn_id       INT NOT NULL,
    account_id   INT NOT NULL,
    alert_reason VARCHAR(200) NOT NULL,
    logged_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_txn
        FOREIGN KEY (txn_id) REFERENCES BANK_TRANSACTION(txn_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_audit_account
        FOREIGN KEY (account_id) REFERENCES ACCOUNT(account_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. EMPLOYEE (Role-Based Staff Authentication: Bank Manager & Teller)
CREATE TABLE EMPLOYEE (
    employee_id   INT PRIMARY KEY AUTO_INCREMENT,
    emp_code      VARCHAR(20) NOT NULL UNIQUE,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    position      ENUM('Bank_Manager', 'Teller') NOT NULL,
    branch_id     INT NOT NULL,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at DATETIME NULL,
    CONSTRAINT fk_employee_branch
        FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 10. CUSTOMER_AUTH (Retail NetBanking Credentials, 1-to-1 with CUSTOMER)
CREATE TABLE CUSTOMER_AUTH (
    customer_id   INT PRIMARY KEY,
    password_hash VARCHAR(255) NOT NULL,
    is_locked     BOOLEAN NOT NULL DEFAULT FALSE,
    last_login_at DATETIME NULL,
    CONSTRAINT fk_cust_auth_customer
        FOREIGN KEY (customer_id) REFERENCES CUSTOMER(customer_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- Indexes for analytical query performance
CREATE INDEX idx_txn_account_time ON BANK_TRANSACTION(account_id, txn_timestamp);
CREATE INDEX idx_txn_channel ON BANK_TRANSACTION(channel);
CREATE INDEX idx_loan_customer_status ON LOAN(customer_id, loan_status);
CREATE INDEX idx_repayment_status ON LOAN_REPAYMENT(payment_status, due_date);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

DELIMITER $$

-- Trigger 1: Automatically log AML / High-Value / Cash-Threshold Alerts
CREATE TRIGGER trg_audit_high_value_txn
AFTER INSERT ON BANK_TRANSACTION
FOR EACH ROW
BEGIN
    IF NEW.amount >= 100000.00 THEN
        INSERT INTO TRANSACTION_AUDIT_LOG (txn_id, account_id, alert_reason)
        VALUES (
            NEW.txn_id,
            NEW.account_id,
            CONCAT('High-value transaction alert: INR ', FORMAT(NEW.amount, 2), ' via ', NEW.channel)
        );
    ELSEIF NEW.channel = 'Branch_Cash' AND NEW.amount >= 50000.00 THEN
        INSERT INTO TRANSACTION_AUDIT_LOG (txn_id, account_id, alert_reason)
        VALUES (
            NEW.txn_id,
            NEW.account_id,
            CONCAT('Cash threshold (PAN/AML) alert: INR ', FORMAT(NEW.amount, 2), ' at branch')
        );
    ELSEIF NEW.is_flagged = TRUE THEN
        INSERT INTO TRANSACTION_AUDIT_LOG (txn_id, account_id, alert_reason)
        VALUES (
            NEW.txn_id,
            NEW.account_id,
            CONCAT('Manual/Rule anomaly flag on ', NEW.txn_type, ' (', NEW.channel, ')')
        );
    END IF;
END$$

-- Trigger 2: Synchronize LOAN outstanding_balance & status when an EMI is recorded
CREATE TRIGGER trg_sync_loan_on_repayment
AFTER INSERT ON LOAN_REPAYMENT
FOR EACH ROW
BEGIN
    IF NEW.payment_status IN ('Paid', 'Late') THEN
        UPDATE LOAN
        SET
            outstanding_balance = GREATEST(0.00, outstanding_balance - NEW.principal_component),
            loan_status = CASE
                WHEN GREATEST(0.00, outstanding_balance - NEW.principal_component) <= 0.00 THEN 'Closed'
                ELSE loan_status
            END
        WHERE loan_id = NEW.loan_id;
    ELSEIF NEW.payment_status = 'Missed' THEN
        UPDATE LOAN
        SET loan_status = CASE
            WHEN loan_status = 'Active' THEN 'Overdue'
            ELSE loan_status
        END
        WHERE loan_id = NEW.loan_id;
    END IF;
END$$

DELIMITER ;

-- ============================================================================
-- VIEWS FOR ANALYTICS
-- ============================================================================

-- View 1: Branch Financial Inclusion & Green/Social Lending Overview
CREATE VIEW vw_branch_financial_inclusion AS
SELECT
    b.branch_id,
    b.branch_name,
    b.city,
    b.region_type,
    COALESCE(acc.total_accounts, 0) AS total_accounts,
    COALESCE(acc.jandhan_accounts, 0) AS jandhan_accounts,
    COALESCE(acc.total_deposits, 0.00) AS total_deposits,
    COALESCE(ln.total_loans, 0) AS total_loans,
    COALESCE(ln.total_loan_principal, 0.00) AS total_loan_principal,
    COALESCE(ln.green_social_loan_amount, 0.00) AS green_social_loan_amount
FROM BRANCH b
LEFT JOIN (
    SELECT
        branch_id,
        COUNT(*) AS total_accounts,
        SUM(CASE WHEN account_type = 'JanDhan_Basic' THEN 1 ELSE 0 END) AS jandhan_accounts,
        SUM(balance) AS total_deposits
    FROM ACCOUNT
    GROUP BY branch_id
) acc ON b.branch_id = acc.branch_id
LEFT JOIN (
    SELECT
        l.branch_id,
        COUNT(*) AS total_loans,
        SUM(l.principal_amount) AS total_loan_principal,
        SUM(CASE WHEN lp.is_green_or_social = TRUE THEN l.principal_amount ELSE 0.00 END) AS green_social_loan_amount
    FROM LOAN l
    JOIN LOAN_PRODUCT lp ON l.product_id = lp.product_id
    GROUP BY l.branch_id
) ln ON b.branch_id = ln.branch_id;

-- View 2: Customer Credit Risk & Debt-to-Income View
CREATE VIEW vw_customer_credit_risk AS
SELECT
    c.customer_id,
    c.full_name,
    c.occupation_sector,
    c.annual_income,
    c.credit_score,
    b.region_type AS branch_region,
    COALESCE(ln.loan_count, 0) AS loan_count,
    COALESCE(ln.total_outstanding, 0.00) AS total_outstanding,
    ROUND(
        CASE WHEN c.annual_income > 0
             THEN (COALESCE(ln.total_outstanding, 0.00) / c.annual_income) * 100
             ELSE 0
        END, 2
    ) AS debt_to_income_pct,
    COALESCE(rep.delayed_or_missed_emis, 0) AS delayed_or_missed_emis
FROM CUSTOMER c
JOIN BRANCH b ON c.home_branch_id = b.branch_id
LEFT JOIN (
    SELECT
        customer_id,
        COUNT(*) AS loan_count,
        SUM(outstanding_balance) AS total_outstanding
    FROM LOAN
    GROUP BY customer_id
) ln ON c.customer_id = ln.customer_id
LEFT JOIN (
    SELECT
        l.customer_id,
        SUM(CASE WHEN lr.payment_status IN ('Missed', 'Late') THEN 1 ELSE 0 END) AS delayed_or_missed_emis
    FROM LOAN l
    JOIN LOAN_REPAYMENT lr ON l.loan_id = lr.loan_id
    GROUP BY l.customer_id
) rep ON c.customer_id = rep.customer_id;

-- View 3: Monthly Digital vs Cash Transaction Trends
CREATE VIEW vw_monthly_txn_channels AS
SELECT
    DATE_FORMAT(txn_timestamp, '%Y-%m') AS txn_month,
    channel,
    CASE
        WHEN channel IN ('UPI', 'NEFT', 'IMPS', 'Auto_Debit') THEN 'Digital'
        ELSE 'Physical_Cash_ATM'
    END AS channel_mode,
    COUNT(*) AS txn_count,
    SUM(amount) AS total_volume,
    ROUND(AVG(amount), 2) AS avg_txn_amount
FROM BANK_TRANSACTION
GROUP BY DATE_FORMAT(txn_timestamp, '%Y-%m'), channel, channel_mode;
