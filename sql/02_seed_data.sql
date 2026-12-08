-- ============================================================================
-- Seed Data for Banking Transactions & Loan Analytics
-- ============================================================================

USE banking_analytics;

-- 1. BRANCHES (6 branches: 2 Urban, 2 Semi-Urban, 2 Rural)
INSERT INTO BRANCH (branch_id, branch_name, ifsc_code, city, region_type, opened_date) VALUES
(1, 'Basavanagudi Main',   'BMSB0001001', 'Bengaluru', 'Urban',      '2012-04-15'),
(2, 'Indiranagar TechHub', 'BMSB0001002', 'Bengaluru', 'Urban',      '2016-09-01'),
(3, 'Mysuru Heritage',     'BMSB0002001', 'Mysuru',    'Semi-Urban', '2015-02-10'),
(4, 'Tumakuru Industrial', 'BMSB0002002', 'Tumakuru',  'Semi-Urban', '2018-06-20'),
(5, 'Mandya Gramin Kendra','BMSB0003001', 'Mandya',    'Rural',      '2019-11-05'),
(6, 'Hassan Agro Branch',  'BMSB0003002', 'Hassan',    'Rural',      '2020-03-18');

-- 2. CUSTOMERS (15 customers across Urban, Semi-Urban, and Rural regions)
INSERT INTO CUSTOMER (customer_id, full_name, email, phone, dob, annual_income, credit_score, occupation_sector, city, home_branch_id) VALUES
(1,  'Aarav Kulkarni',    'aarav.kulkarni@mail.in',   '9845011001', '1991-05-14', 1450000.00, 812, 'IT & Software',     'Bengaluru', 1),
(2,  'Priya Deshmukh',    'priya.deshmukh@mail.in',   '9845011002', '1994-08-22', 1120000.00, 785, 'Healthcare',        'Bengaluru', 2),
(3,  'Rohan Shetty',      'rohan.shetty@mail.in',     '9845011003', '1988-11-03', 1800000.00, 740, 'Manufacturing',     'Bengaluru', 1),
(4,  'Ananya Iyer',       'ananya.iyer@mail.in',      '9845011004', '2001-02-19',  360000.00, 760, 'Student / EdTech',  'Bengaluru', 2),
(5,  'Karthik Gowda',     'karthik.gowda@mail.in',    '9845011005', '1985-07-30',  680000.00, 695, 'Retail Trade',      'Mysuru',    3),
(6,  'Meera Nair',        'meera.nair@mail.in',       '9845011006', '1990-12-11',  840000.00, 792, 'Education',         'Mysuru',    3),
(7,  'Siddharth Hegde',   'siddharth.hegde@mail.in',  '9845011007', '1982-03-25',  920000.00, 615, 'MSME Textiles',     'Tumakuru',  4),
(8,  'Divya Prakash',     'divya.prakash@mail.in',    '9845011008', '1995-09-09',  540000.00, 755, 'Clean Energy Tech', 'Tumakuru',  4),
(9,  'Manjunath Patil',   'manjunath.patil@mail.in',  '9845011009', '1978-06-17',  310000.00, 725, 'Agriculture',       'Mandya',    5),
(10, 'Lakshmi Devi',      'lakshmi.devi@mail.in',     '9845011010', '1986-04-04',  240000.00, 710, 'Dairy & Agro',      'Mandya',    5),
(11, 'Basavaraj Naik',    'basavaraj.naik@mail.in',   '9845011011', '1980-10-28',  290000.00, 580, 'Small Trade',       'Hassan',    6),
(12, 'Shwetha Rao',       'shwetha.rao@mail.in',      '9845011012', '1993-01-16',  480000.00, 770, 'Agri Processing',   'Hassan',    6),
(13, 'Vikram Joshi',      'vikram.joshi@mail.in',     '9845011013', '1989-07-07', 2100000.00, 640, 'Real Estate',       'Bengaluru', 1),
(14, 'Neha Verma',        'neha.verma@mail.in',       '9845011014', '1997-03-12',  620000.00, 798, 'Public Sector',     'Mysuru',    3),
(15, 'Rameshappa B',      'rameshappa.b@mail.in',     '9845011015', '1975-11-20',  195000.00, 705, 'Organic Farming',   'Mandya',    5);

-- 3. ACCOUNTS (18 accounts including JanDhan_Basic for financial inclusion)
INSERT INTO ACCOUNT (account_id, account_number, customer_id, branch_id, account_type, balance, status, opened_date) VALUES
(1,  'BMS10010001', 1,  1, 'Salary',        485000.00, 'Active', '2018-06-10'),
(2,  'BMS10010002', 1,  1, 'Savings',       210000.00, 'Active', '2020-01-15'),
(3,  'BMS10020001', 2,  2, 'Salary',        360000.00, 'Active', '2019-03-22'),
(4,  'BMS10010003', 3,  1, 'Current',       920000.00, 'Active', '2017-08-05'),
(5,  'BMS10020002', 4,  2, 'Savings',        65000.00, 'Active', '2022-07-19'),
(6,  'BMS20010001', 5,  3, 'Current',       145000.00, 'Active', '2019-11-11'),
(7,  'BMS20010002', 6,  3, 'Savings',       275000.00, 'Active', '2018-02-28'),
(8,  'BMS20020001', 7,  4, 'Current',       110000.00, 'Active', '2020-05-14'),
(9,  'BMS20020002', 8,  4, 'Salary',        195000.00, 'Active', '2021-09-01'),
(10, 'BMS30010001', 9,  5, 'JanDhan_Basic',  28500.00, 'Active', '2020-12-03'),
(11, 'BMS30010002', 10, 5, 'JanDhan_Basic',  19400.00, 'Active', '2021-01-18'),
(12, 'BMS30020001', 11, 6, 'JanDhan_Basic',   8200.00, 'Active', '2021-04-25'),
(13, 'BMS30020002', 12, 6, 'Savings',       132000.00, 'Active', '2021-08-14'),
(14, 'BMS10010004', 13, 1, 'Current',       640000.00, 'Active', '2016-10-09'),
(15, 'BMS20010003', 14, 3, 'Salary',        178000.00, 'Active', '2022-01-07'),
(16, 'BMS30010003', 15, 5, 'JanDhan_Basic',  15600.00, 'Active', '2022-05-30'),
(17, 'BMS10020003', 2,  2, 'Savings',       125000.00, 'Active', '2023-02-14'),
(18, 'BMS20020003', 7,  4, 'Savings',        12000.00, 'Frozen', '2020-06-01');

-- 4. LOAN PRODUCTS (6 products — clearly distinguishing Green/Social vs Conventional)
INSERT INTO LOAN_PRODUCT (product_id, product_name, category, base_interest_rate, max_tenure_months, is_green_or_social) VALUES
(1, 'Surya Rooftop Solar Loan',      'Green_Energy',     7.25, 120, TRUE),
(2, 'Harit Drip & Organic Agri Loan','Sustainable_Agri', 6.50,  84, TRUE),
(3, 'Vidya Pragati Education Loan',  'Education',        8.10, 120, TRUE),
(4, 'Udyam Micro-Enterprise MSME',   'MSME',             9.75,  60, TRUE),
(5, 'Griha Affordable Housing Loan', 'Housing',          8.65, 240, FALSE),
(6, 'Suvidha Personal Credit',       'Personal',        13.50,  48, FALSE);

-- 5. LOANS (13 loans; outstanding_balance starts at principal and is reduced by LOAN_REPAYMENT trigger)
INSERT INTO LOAN (loan_id, customer_id, branch_id, product_id, principal_amount, interest_rate, tenure_months, disbursement_date, loan_status, outstanding_balance) VALUES
(1,  1,  1, 1,  450000.00,  7.25,  60, '2025-06-15', 'Active',  450000.00),
(2,  2,  2, 5, 2200000.00,  8.65, 180, '2024-09-01', 'Active', 2200000.00),
(3,  3,  1, 6,  600000.00, 13.50,  36, '2025-01-10', 'Active',  600000.00),
(4,  4,  2, 3,  400000.00,  8.10,  84, '2025-07-20', 'Active',  400000.00),
(5,  5,  3, 4,  350000.00,  9.90,  48, '2025-03-05', 'Active',  350000.00),
(6,  6,  3, 1,  250000.00,  7.25,  48, '2025-08-12', 'Active',  250000.00),
(7,  7,  4, 4,  850000.00, 10.50,  48, '2024-11-18', 'Overdue', 850000.00),
(8,  8,  4, 1,  300000.00,  7.10,  60, '2025-09-01', 'Active',  300000.00),
(9,  9,  5, 2,  180000.00,  6.50,  36, '2025-04-10', 'Active',  180000.00),
(10, 10, 5, 2,  120000.00,  6.50,  24, '2025-02-01', 'Active',  120000.00),
(11, 11, 6, 6,  220000.00, 14.25,  24, '2024-10-15', 'NPA',     220000.00),
(12, 12, 6, 2,  260000.00,  6.50,  48, '2025-05-20', 'Active',  260000.00),
(13, 13, 1, 6, 1200000.00, 13.80,  36, '2024-12-01', 'Overdue',1200000.00),
(14, 15, 5, 2,   90000.00,  6.50,  12, '2025-10-01', 'Active',   90000.00);

-- 6. LOAN_REPAYMENTS (Weak entity rows; trigger updates LOAN.outstanding_balance automatically!)
INSERT INTO LOAN_REPAYMENT (loan_id, installment_no, due_date, paid_date, emi_amount, principal_component, interest_component, payment_status) VALUES
-- Loan 1 (Aarav - Solar)
(1, 1, '2026-07-15', '2026-07-14',  8960.00,  6240.00,  2720.00, 'Paid'),
(1, 2, '2026-08-15', '2026-08-15',  8960.00,  6280.00,  2680.00, 'Paid'),
(1, 3, '2026-09-15', '2026-09-14',  8960.00,  6320.00,  2640.00, 'Paid'),
(1, 4, '2026-10-15', '2026-10-15',  8960.00,  6360.00,  2600.00, 'Paid'),
-- Loan 2 (Priya - Housing)
(2, 1, '2026-07-01', '2026-07-01', 21850.00,  6000.00, 15850.00, 'Paid'),
(2, 2, '2026-08-01', '2026-08-01', 21850.00,  6050.00, 15800.00, 'Paid'),
(2, 3, '2026-09-01', '2026-09-02', 21850.00,  6100.00, 15750.00, 'Paid'),
-- Loan 3 (Rohan - Personal)
(3, 1, '2026-07-10', '2026-07-10', 20360.00, 13610.00,  6750.00, 'Paid'),
(3, 2, '2026-08-10', '2026-08-15', 20360.00, 13760.00,  6600.00, 'Late'),
(3, 3, '2026-09-10', '2026-09-10', 20360.00, 13910.00,  6450.00, 'Paid'),
-- Loan 4 (Ananya - Education)
(4, 1, '2026-08-20', '2026-08-19',  6255.00,  3555.00,  2700.00, 'Paid'),
(4, 2, '2026-09-20', '2026-09-20',  6255.00,  3580.00,  2675.00, 'Paid'),
-- Loan 5 (Karthik - MSME)
(5, 1, '2026-07-05', '2026-07-05',  8860.00,  5970.00,  2890.00, 'Paid'),
(5, 2, '2026-08-05', '2026-08-12',  8860.00,  6020.00,  2840.00, 'Late'),
(5, 3, '2026-09-05', '2026-09-05',  8860.00,  6070.00,  2790.00, 'Paid'),
-- Loan 6 (Meera - Solar)
(6, 1, '2026-09-12', '2026-09-11',  6015.00,  4505.00,  1510.00, 'Paid'),
(6, 2, '2026-10-12', '2026-10-12',  6015.00,  4535.00,  1480.00, 'Paid'),
-- Loan 7 (Siddharth - MSME Overdue)
(7, 1, '2026-07-18', '2026-07-25', 21760.00, 14320.00,  7440.00, 'Late'),
(7, 2, '2026-08-18', NULL,         21760.00, 14450.00,  7310.00, 'Missed'),
(7, 3, '2026-09-18', NULL,         21760.00, 14580.00,  7180.00, 'Missed'),
-- Loan 8 (Divya - Solar)
(8, 1, '2026-10-01', '2026-09-30',  5955.00,  4180.00,  1775.00, 'Paid'),
(8, 2, '2026-11-01', '2026-11-01',  5955.00,  4205.00,  1750.00, 'Paid'),
-- Loan 9 (Manjunath - Sustainable Agri)
(9, 1, '2026-07-10', '2026-07-09',  5515.00,  4540.00,   975.00, 'Paid'),
(9, 2, '2026-08-10', '2026-08-10',  5515.00,  4565.00,   950.00, 'Paid'),
(9, 3, '2026-09-10', '2026-09-10',  5515.00,  4590.00,   925.00, 'Paid'),
-- Loan 10 (Lakshmi - Sustainable Agri)
(10, 1, '2026-07-01', '2026-07-01',  5345.00,  4695.00,   650.00, 'Paid'),
(10, 2, '2026-08-01', '2026-08-01',  5345.00,  4720.00,   625.00, 'Paid'),
(10, 3, '2026-09-01', '2026-09-03',  5345.00,  4745.00,   600.00, 'Paid'),
-- Loan 11 (Basavaraj - Personal NPA)
(11, 1, '2026-06-15', '2026-06-28', 10590.00,  7980.00,  2610.00, 'Late'),
(11, 2, '2026-07-15', NULL,         10590.00,  8075.00,  2515.00, 'Missed'),
(11, 3, '2026-08-15', NULL,         10590.00,  8170.00,  2420.00, 'Missed'),
(11, 4, '2026-09-15', NULL,         10590.00,  8265.00,  2325.00, 'Missed'),
-- Loan 12 (Shwetha - Sustainable Agri)
(12, 1, '2026-08-20', '2026-08-20',  6165.00,  4755.00,  1410.00, 'Paid'),
(12, 2, '2026-09-20', '2026-09-20',  6165.00,  4780.00,  1385.00, 'Paid'),
-- Loan 13 (Vikram - Personal Overdue)
(13, 1, '2026-07-01', '2026-07-10', 40895.00, 27095.00, 13800.00, 'Late'),
(13, 2, '2026-08-01', NULL,         40895.00, 27405.00, 13490.00, 'Missed'),
(13, 3, '2026-09-01', '2026-09-08', 40895.00, 27720.00, 13175.00, 'Late'),
-- Loan 14 (Rameshappa - Fully Paid Off Agri Loan -> Trigger closes it!)
(14, 1, '2026-10-01', '2026-09-30', 92500.00, 90000.00,  2500.00, 'Paid');

-- 7. BANK TRANSACTIONS (42 transactions across months, channels, and amounts; triggers audit alerts)
INSERT INTO BANK_TRANSACTION (account_id, txn_type, channel, amount, txn_timestamp, merchant_or_counterparty, description, is_flagged) VALUES
-- July 2026
(1,  'Deposit',      'NEFT',        125000.00, '2026-07-01 09:30:00', 'Infosys Payroll',        'Monthly salary credit', FALSE),
(1,  'Loan_EMI',     'Auto_Debit',    8960.00, '2026-07-14 08:00:00', 'BMS Solar Loan EMI',     'Installment #1', FALSE),
(3,  'Deposit',      'NEFT',         95000.00, '2026-07-02 10:15:00', 'Apollo Clinics Payroll', 'Monthly salary credit', FALSE),
(3,  'Loan_EMI',     'Auto_Debit',   21850.00, '2026-07-01 08:05:00', 'BMS Housing Loan EMI',   'Installment #1', FALSE),
(4,  'Transfer_Out', 'NEFT',        185000.00, '2026-07-06 14:22:00', 'Kaveri Steel Suppliers', 'Raw material invoice #441', FALSE),
(6,  'Deposit',      'Branch_Cash',  62000.00, '2026-07-08 11:45:00', 'Counter Cash Deposit',   'Weekly shop cash deposit', FALSE),
(10, 'Deposit',      'UPI',           4500.00, '2026-07-12 16:10:00', 'Mandya Mandi Coop',      'Crop sale UPI receipt', FALSE),
(10, 'Loan_EMI',     'Auto_Debit',    5515.00, '2026-07-09 08:00:00', 'BMS Agri Loan EMI',      'Installment #1', FALSE),
(11, 'Deposit',      'UPI',           3200.00, '2026-07-15 17:30:00', 'Nandini Milk Union',     'Dairy payout', FALSE),
(14, 'Withdrawal',   'Branch_Cash',  85000.00, '2026-07-20 15:10:00', 'Self Cash Withdrawal',   'Site contractor payout', TRUE),

-- August 2026
(1,  'Deposit',      'NEFT',        125000.00, '2026-08-01 09:30:00', 'Infosys Payroll',        'Monthly salary credit', FALSE),
(1,  'Transfer_Out', 'UPI',           4200.00, '2026-08-04 19:45:00', 'BESCOM Power Bill',      'Utility payment', FALSE),
(2,  'Transfer_In',  'IMPS',         35000.00, '2026-08-08 12:15:00', 'Self Transfer',          'Emergency savings', FALSE),
(4,  'Deposit',      'NEFT',        240000.00, '2026-08-10 13:40:00', 'Bharat Auto Parts',      'B2B order settlement', FALSE),
(5,  'Transfer_Out', 'UPI',           1850.00, '2026-08-14 20:10:00', 'NPTEL & Books',          'Course fee payment', FALSE),
(6,  'Withdrawal',   'ATM',          15000.00, '2026-08-18 18:05:00', 'Mysuru Main ATM',        'Cash withdrawal', FALSE),
(8,  'Transfer_Out', 'IMPS',         98000.00, '2026-08-21 15:50:00', 'Loom Tex Machinery',     'Vendor settlement', TRUE),
(10, 'Withdrawal',   'ATM',           2000.00, '2026-08-23 11:20:00', 'Mandya ATM-01',          'Farm input expense', FALSE),
(11, 'Loan_EMI',     'Auto_Debit',    5345.00, '2026-08-01 08:00:00', 'BMS Agri Loan EMI',      'Installment #2', FALSE),
(13, 'Deposit',      'UPI',          48000.00, '2026-08-27 14:00:00', 'Hassan Coffee Exports',  'Processing batch payout', FALSE),

-- September 2026
(1,  'Deposit',      'NEFT',        125000.00, '2026-09-01 09:30:00', 'Infosys Payroll',        'Monthly salary credit', FALSE),
(1,  'Loan_EMI',     'Auto_Debit',    8960.00, '2026-09-14 08:00:00', 'BMS Solar Loan EMI',     'Installment #3', FALSE),
(3,  'Transfer_Out', 'UPI',           6400.00, '2026-09-05 21:00:00', 'BigBasket & Pharmacy',   'Household expenses', FALSE),
(4,  'Withdrawal',   'Branch_Cash',  75000.00, '2026-09-09 12:30:00', 'Self Cash Withdrawal',   'Factory wages cash', FALSE),
(7,  'Deposit',      'NEFT',         72000.00, '2026-09-10 10:00:00', 'KSEB Salary Trust',      'Monthly salary credit', FALSE),
(9,  'Deposit',      'NEFT',         58000.00, '2026-09-11 09:45:00', 'ReNew Solar Corp',       'Monthly salary credit', FALSE),
(12, 'Withdrawal',   'Branch_Cash',   3500.00, '2026-09-16 13:15:00', 'Hassan Branch Counter',  'Household withdrawal', FALSE),
(14, 'Transfer_Out', 'NEFT',        310000.00, '2026-09-18 16:40:00', 'Deccan Infra Ltd',       'Land advance payment', TRUE),
(15, 'Deposit',      'NEFT',         55000.00, '2026-09-22 10:15:00', 'State Treasury Dept',    'Monthly salary credit', FALSE),
(16, 'Deposit',      'UPI',           8900.00, '2026-09-28 17:05:00', 'Sahaja Organic Collective','Organic millet sale', FALSE),

-- October & November 2026
(1,  'Deposit',      'NEFT',        125000.00, '2026-10-01 09:30:00', 'Infosys Payroll',        'Monthly salary credit', FALSE),
(1,  'Transfer_Out', 'UPI',           3150.00, '2026-10-06 18:20:00', 'Airtel & Metro Card',    'Bills & commute', FALSE),
(5,  'Deposit',      'UPI',          12000.00, '2026-10-10 11:00:00', 'EdTech Stipend',         'Internship stipend', FALSE),
(7,  'Loan_EMI',     'Auto_Debit',    6015.00, '2026-10-12 08:00:00', 'BMS Solar Loan EMI',     'Installment #2', FALSE),
(9,  'Loan_EMI',     'Auto_Debit',    5955.00, '2026-11-01 08:00:00', 'BMS Solar Loan EMI',     'Installment #2', FALSE),
(10, 'Transfer_Out', 'UPI',           1450.00, '2026-11-05 15:40:00', 'Agri Input Kendra',      'Bio-fertilizer purchase', FALSE),
(13, 'Transfer_Out', 'UPI',           9200.00, '2026-11-09 12:10:00', 'Coffee Board Fee',       'Export certification', FALSE),
(14, 'Deposit',      'Branch_Cash', 150000.00, '2026-11-12 14:55:00', 'Counter Cash Deposit',   'Unverified cash deposit', TRUE),
(15, 'Transfer_Out', 'UPI',           2800.00, '2026-11-18 19:20:00', 'BMTC / Mysuru Rail',     'Travel booking', FALSE),
(16, 'Loan_EMI',     'NEFT',         92500.00, '2026-11-20 11:30:00', 'BMS Agri Loan Closure',  'Full loan repayment', FALSE);

-- 8. EMPLOYEES (Demo Passwords: Manager@123 for Bank Manager, Teller@123 for Tellers)
INSERT INTO EMPLOYEE (employee_id, emp_code, full_name, email, password_hash, position, branch_id, is_active) VALUES
(1, 'MGR001', 'Rajeshwari Rao',   'manager@meridianbank.in',       'mnb_mgr_salt_01:d7fc96da6189357fcb8ad0ffacae6df8ef2dfbf4224d53a2fce8644a6b0b828d69e3cd4cd7586f0eb7826e14ab1c607e07ae5da7c7b83ff3b6d47fb23fd3609a', 'Bank_Manager', 1, TRUE),
(2, 'TLR001', 'Arjun Deshmukh',   'teller@meridianbank.in',        'mnb_tlr_salt_01:23548796d166f37bd23d71cd6115dd21fe89cf6d87faf98231ce8bc1708cbe4382ab3f41a4476d7fb58e8d485019b5576d0bb2cca725776b919fa06e6c9903c9', 'Teller',       1, TRUE),
(3, 'TLR002', 'Kavitha Gowda',    'teller.mandya@meridianbank.in', 'mnb_tlr_salt_02:dc81f2f06a8efc627f4b23554ff557f52a667e8afcca84860c7e1aaf5667e329acc9fb6cffd3101de6566b41ee5ee477bdfdd547b6eff55e6048553460ecc798', 'Teller',       5, TRUE);

-- 9. CUSTOMER NETBANKING AUTH (Demo Password for all seeded customers: User@123)
INSERT INTO CUSTOMER_AUTH (customer_id, password_hash, is_locked)
SELECT customer_id, 'mnb_usr_salt_01:ecaa1adfbbb3ef0c38ae955231989b467debbe1023a39cf1c58ef274cfa653109367da047fcd24da7f1100706153dcdd60362a27b46a1d76069d6d02c53b3af6', FALSE
FROM CUSTOMER;
