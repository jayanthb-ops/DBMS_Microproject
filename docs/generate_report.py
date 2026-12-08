import os
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.enum.text import WD_ALIGN_PARAGRAPH

ROOT = Path(__file__).resolve().parent.parent
SAMPLE_DOCX = ROOT.parent / "DBMS_Micro_Project_Sample_Report.docx"
OUT_DOCX = ROOT.parent / "Banking_Transactions_Loan_Analytics_Report.docx"
ASSETS = ROOT / "docs" / "assets"
SCREENSHOTS = ASSETS / "screenshots"


def insert_paragraph_after(paragraph, text="", bold=False, italic=False, font_size=11, color=None, space_after=6):
    new_p = OxmlElement("w:p")
    paragraph._p.addnext(new_p)
    from docx.text.paragraph import Paragraph
    p = Paragraph(new_p, paragraph._parent)
    if text:
        run = p.add_run(text)
        run.bold = bold
        run.italic = italic
        run.font.name = "Times New Roman"
        run.font.size = Pt(font_size)
        if color:
            run.font.color.rgb = color
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    return p


def insert_code_block_after(paragraph, code_text):
    new_p = OxmlElement("w:p")
    paragraph._p.addnext(new_p)
    from docx.text.paragraph import Paragraph
    p = Paragraph(new_p, paragraph._parent)
    pPr = p._p.get_or_add_pPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="F1F5F9"/>')
    pPr.append(shd)
    pBdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}>'
        '<w:left w:val="single" w:sz="12" w:space="8" w:color="0F766E"/>'
        '</w:pBdr>'
    )
    pPr.append(pBdr)
    run = p.add_run(code_text.strip())
    run.font.name = "Consolas"
    run.font.size = Pt(8.5)
    run.font.color.rgb = RGBColor(15, 23, 42)
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.left_indent = Inches(0.15)
    return p


def insert_image_after(paragraph, img_path, caption_text, width_inches=6.2):
    new_p = OxmlElement("w:p")
    paragraph._p.addnext(new_p)
    from docx.text.paragraph import Paragraph
    p = Paragraph(new_p, paragraph._parent)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(3)
    run = p.add_run()
    run.add_picture(str(img_path), width=Inches(width_inches))

    cap = insert_paragraph_after(
        p,
        caption_text,
        bold=True,
        italic=True,
        font_size=10,
        color=RGBColor(51, 65, 85),
        space_after=8,
    )
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    return cap


def insert_table_after(paragraph, headers, rows):
    tbl = OxmlElement("w:tbl")
    tblPr = parse_xml(
        f'<w:tblPr {nsdecls("w")}>'
        '<w:tblBorders>'
        '<w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        '<w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        '<w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        '<w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        '</w:tblBorders>'
        '</w:tblPr>'
    )
    tbl.append(tblPr)

    def make_row(cells_data, is_header=False):
        tr = OxmlElement("w:tr")
        for val in cells_data:
            tc = OxmlElement("w:tc")
            tcPr = OxmlElement("w:tcPr")
            if is_header:
                tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="0F172A"/>'))
            tc.append(tcPr)
            p = OxmlElement("w:p")
            r = OxmlElement("w:r")
            rPr = OxmlElement("w:rPr")
            rPr.append(parse_xml(f'<w:sz {nsdecls("w")} w:val="18"/>'))
            if is_header:
                rPr.append(parse_xml(f'<w:b {nsdecls("w")}/>'))
                rPr.append(parse_xml(f'<w:color {nsdecls("w")} w:val="FFFFFF"/>'))
            r.append(rPr)
            t = OxmlElement("w:t")
            t.text = str(val)
            r.append(t)
            p.append(r)
            tc.append(p)
            tr.append(tc)
        return tr

    tbl.append(make_row(headers, is_header=True))
    for row in rows:
        tbl.append(make_row(row, is_header=False))

    paragraph._p.addnext(tbl)
    spacer = OxmlElement("w:p")
    tbl.addnext(spacer)
    from docx.text.paragraph import Paragraph
    return Paragraph(spacer, paragraph._parent)


def remove_paragraph(p):
    elem = p._element
    elem.getparent().remove(elem)


def replace_text_keep_style(paragraph, old_str, new_str):
    for run in paragraph.runs:
        if old_str in run.text:
            run.text = run.text.replace(old_str, new_str)


def main():
    doc = Document(str(SAMPLE_DOCX))
    paras = list(doc.paragraphs)

    # 1. Update Title on Cover Page & Certificate Page (preserving smart-quote runs)
    replace_text_keep_style(paras[4], "XYZ", "Banking Transactions & Loan Analytics")
    replace_text_keep_style(paras[12], "XYZ", "[Guide Name]")
    replace_text_keep_style(paras[36], "XYZ", "Banking Transactions & Loan Analytics")

    # Anchor headings we will keep and populate after
    anchors = {
        "problem": paras[61],
        "er": paras[67],
        "schema": paras[73],
        "norm": paras[78],
        "ddl": paras[83],
        "dml": paras[87],
        "queries": paras[91],
        "stack": paras[106],
        "output": paras[111],
        "conclusion": paras[115],
        "refs": paras[119],
    }

    # Remove all grey guideline placeholder paragraphs cleanly
    to_remove = (
        list(range(62, 66))
        + list(range(68, 73))
        + list(range(74, 78))
        + list(range(79, 82))
        + list(range(84, 87))
        + list(range(88, 91))
        + list(range(92, 106))
        + list(range(107, 111))
        + list(range(112, 115))
        + list(range(116, 119))
        + [122]
    )
    for idx in to_remove:
        remove_paragraph(paras[idx])

    # ------------------------------------------------------------------
    # 1. PROBLEM STATEMENT
    # ------------------------------------------------------------------
    cur = anchors["problem"]
    cur = insert_paragraph_after(
        cur,
        "1.1 Real-World Problem & Need for a Relational Database",
        bold=True, font_size=12
    )
    cur = insert_paragraph_after(
        cur,
        "Modern retail banks handle thousands of daily deposits, withdrawals, UPI/NEFT/IMPS transfers, and multi-year loan portfolios across urban, semi-urban, and rural branches. Without a normalized relational database enforcing strict ACID properties, banks face balance inconsistencies, duplicate customer records, unmonitored cash anomalies, and delayed detection of Non-Performing Assets (NPAs). A Relational Database Management System (MySQL) guarantees referential integrity across customers, accounts, transactions, and loans while supporting complex analytical SQL queries."
    )
    cur = insert_paragraph_after(cur, "1.2 Project Objectives", bold=True, font_size=12)
    for bullet in [
        "• Store normalized banking data across 8 interrelated tables: BRANCH, CUSTOMER, ACCOUNT, BANK_TRANSACTION, LOAN_PRODUCT, LOAN, LOAN_REPAYMENT (weak entity), and TRANSACTION_AUDIT_LOG.",
        "• Enforce atomic balance updates using MySQL transactions (START TRANSACTION / SELECT ... FOR UPDATE / COMMIT / ROLLBACK) and automated triggers for AML alerts and EMI balance synchronization.",
        "• Derive actionable insights on Financial Inclusion (JanDhan basic accounts and rural credit penetration), Green & Sustainable Lending (Solar & Sustainable Agri loans vs. Personal loans), Digital vs. Cash channel migration, and Early Debt-Stress detection."
    ]:
        cur = insert_paragraph_after(cur, bullet, space_after=4)

    cur = insert_paragraph_after(cur, "1.3 System Scope & Users", bold=True, font_size=12)
    cur = insert_paragraph_after(
        cur,
        "The system serves three primary user roles: (1) Bank Administrators & Compliance Officers who monitor high-value/cash trigger alerts and schema health; (2) Branch Managers & Loan Officers who onboard customers, open accounts (including JanDhan Basic accounts), sanction loans, and track EMI repayments; and (3) Data Analysts who run multi-table SQL queries and inspect sustainability and credit-risk KPIs via an interactive web dashboard and MySQL terminal."
    )

    # ------------------------------------------------------------------
    # 2.1 ER DIAGRAM
    # ------------------------------------------------------------------
    cur = anchors["er"]
    cur = insert_paragraph_after(
        cur,
        "The Entity-Relationship (ER) model below follows Chen notation and captures 7 strong entities (BRANCH, CUSTOMER, ACCOUNT, BANK_TRANSACTION, LOAN_PRODUCT, LOAN, TRANSACTION_AUDIT_LOG) and 1 weak entity (LOAN_REPAYMENT, identified by partial key installment_no through the double-diamond identifying relationship HAS_REPAYMENT). Derived attribute age(dob) is shown with a dashed oval, and total participation is indicated using double lines."
    )
    er_img = ASSETS / "er_diagram.png"
    if er_img.exists():
        cur = insert_image_after(cur, er_img, "Fig 2.1: Chen-Notation ER Diagram for Banking Transactions & Loan Analytics", 6.3)

    # ------------------------------------------------------------------
    # 2.2 SCHEMA DIAGRAM
    # ------------------------------------------------------------------
    cur = anchors["schema"]
    cur = insert_paragraph_after(
        cur,
        "Applying ER-to-Relational Mapping converts each strong entity into a relation with its Primary Key, weak entity LOAN_REPAYMENT into a relation with composite PK (loan_id, installment_no), and 1:N relationships into Foreign Keys on the N-side relations. Primary Keys are underlined and Foreign Key references are shown with directional arrows."
    )
    schema_img = ASSETS / "schema_diagram.png"
    if schema_img.exists():
        cur = insert_image_after(cur, schema_img, "Fig 2.2: Mapped Relational Schema Diagram (3NF / BCNF)", 6.3)

    # ------------------------------------------------------------------
    # 2.3 NORMALIZATION
    # ------------------------------------------------------------------
    cur = anchors["norm"]
    cur = insert_paragraph_after(
        cur,
        "All 8 relations were analyzed for Functional Dependencies (FDs) and verified up to Third Normal Form (3NF) and Boyce-Codd Normal Form (BCNF):"
    )
    cur = insert_table_after(
        cur,
        ["Relation", "Primary Key / Candidate Keys", "Key Functional Dependencies (FDs)", "Normal Form"],
        [
            ["BRANCH", "branch_id (PK), ifsc_code (CK)", "branch_id -> branch_name, ifsc_code, city, region_type, opened_date; ifsc_code -> branch_id", "BCNF"],
            ["CUSTOMER", "customer_id (PK), email (CK), phone (CK)", "customer_id -> full_name, email, phone, dob, annual_income, credit_score, occupation_sector, city, home_branch_id", "BCNF"],
            ["ACCOUNT", "account_id (PK), account_number (CK)", "account_id -> account_number, customer_id, branch_id, account_type, balance, status, opened_date", "BCNF"],
            ["BANK_TRANSACTION", "txn_id (PK)", "txn_id -> account_id, txn_type, channel, amount, txn_timestamp, merchant_or_counterparty, description, is_flagged", "BCNF"],
            ["LOAN_PRODUCT", "product_id (PK), product_name (CK)", "product_id -> product_name, category, base_interest_rate, max_tenure_months, is_green_or_social", "BCNF"],
            ["LOAN", "loan_id (PK)", "loan_id -> customer_id, branch_id, product_id, principal_amount, interest_rate, tenure_months, disbursement_date, loan_status, outstanding_balance", "BCNF"],
            ["LOAN_REPAYMENT", "(loan_id, installment_no) (PK)", "(loan_id, installment_no) -> due_date, paid_date, emi_amount, principal_component, interest_component, payment_status", "BCNF"],
            ["TRANSACTION_AUDIT_LOG", "audit_id (PK)", "audit_id -> txn_id, account_id, alert_reason, logged_at", "BCNF"],
        ],
    )
    for step_txt in [
        "• First Normal Form (1NF): Every attribute holds atomic values (no repeating groups or multi-valued attributes). Composite schedule tracking is separated into rows in LOAN_REPAYMENT.",
        "• Second Normal Form (2NF): All single-column PK tables automatically satisfy 2NF. In LOAN_REPAYMENT with composite PK (loan_id, installment_no), every non-key attribute (due_date, paid_date, emi_amount, principal_component, interest_component, payment_status) depends on the full key—no partial dependencies exist.",
        "• Third Normal Form (3NF) & BCNF: Originally, storing product_name, category, and is_green_or_social inside LOAN created a transitive dependency (loan_id -> product_id -> category, is_green_or_social). Decomposing LOAN_PRODUCT into its own table eliminates this transitive dependency. Every determinant in all 8 relations is a superkey, satisfying BCNF."
    ]:
        cur = insert_paragraph_after(cur, step_txt, space_after=5)

    # ------------------------------------------------------------------
    # 3.1 TABLE CREATION (DDL)
    # ------------------------------------------------------------------
    cur = anchors["ddl"]
    cur = insert_paragraph_after(
        cur,
        "The schema is implemented in MySQL 9.7 (InnoDB engine) with PRIMARY KEY, FOREIGN KEY (ON UPDATE CASCADE / ON DELETE RESTRICT or CASCADE), NOT NULL, UNIQUE, and CHECK constraints, along with two AFTER INSERT triggers and three analytical views (see sql/01_schema.sql)."
    )
    schema_sql = (ROOT / "sql" / "01_schema.sql").read_text()
    cur = insert_code_block_after(cur, schema_sql[:4200] + "\n-- (Truncated for brevity; full DDL + Triggers + Views in sql/01_schema.sql)")

    ddl_shot = SCREENSHOTS / "01_ddl_tables.png"
    if ddl_shot.exists():
        cur = insert_image_after(cur, ddl_shot, "Fig 3.1: MySQL CLI Execution of SHOW TABLES and DESCRIBE LOAN_REPAYMENT")

    # ------------------------------------------------------------------
    # 3.2 DATA INSERTION (DML)
    # ------------------------------------------------------------------
    cur = anchors["dml"]
    cur = insert_paragraph_after(
        cur,
        "Realistic Indian banking sample data (6 branches across Urban/Semi-Urban/Rural regions, 15 customers, 18 accounts including JanDhan_Basic, 6 loan products, 14 loans, 38 EMI repayment installments, and 40 multi-channel transactions) was inserted using sql/02_seed_data.sql. Inserting paid/missed EMIs and high-value/cash transactions automatically invoked the MySQL triggers to update loan balances and populate TRANSACTION_AUDIT_LOG."
    )
    seed_sql = (ROOT / "sql" / "02_seed_data.sql").read_text()
    cur = insert_code_block_after(cur, seed_sql[:2500] + "\n-- (Full DML seed statements in sql/02_seed_data.sql)")

    dml_shot = SCREENSHOTS / "02_dml_counts.png"
    if dml_shot.exists():
        cur = insert_image_after(cur, dml_shot, "Fig 3.2: Sample Records Verified in MySQL CLI")

    # ------------------------------------------------------------------
    # 3.3 SQL QUERIES AND DATA ANALYSIS
    # ------------------------------------------------------------------
    cur = anchors["queries"]
    cur = insert_paragraph_after(
        cur,
        "Ten analytical SQL queries were implemented (sql/03_analytics_queries.sql) covering Views, JOINs, Correlated Subqueries, NOT IN Subqueries, GROUP BY with HAVING, Aggregate functions (COUNT, SUM, AVG, MIN, MAX), CASE expressions, ORDER BY, and Trigger verification—with direct societal and sustainability insights."
    )

    queries_info = [
        (
            "Query 1: Find branch-wise JanDhan basic account reach and green/social credit deployment across Rural, Semi-Urban, and Urban regions.",
            """SELECT region_type, branch_name, city, total_accounts, jandhan_accounts,
       ROUND((jandhan_accounts / NULLIF(total_accounts, 0)) * 100, 1) AS jandhan_share_pct,
       total_loans, total_loan_principal, green_social_loan_amount
FROM vw_branch_financial_inclusion
ORDER BY FIELD(region_type, 'Rural', 'Semi-Urban', 'Urban'), total_loan_principal DESC;""",
            "Societal Insight: Evaluates financial inclusion in rural branches (Mandya & Hassan), showing JanDhan account penetration and dedicated agricultural/green credit flow."
        ),
        (
            "Query 2: Compare Green & Social Impact lending against Conventional loans in terms of volume, interest rate, and stressed (Overdue/NPA) count.",
            """SELECT CASE WHEN lp.is_green_or_social = TRUE THEN 'Green / Social Impact' ELSE 'Conventional' END AS portfolio_type,
       lp.category, COUNT(l.loan_id) AS loan_count, COALESCE(SUM(l.principal_amount), 0) AS total_disbursed,
       ROUND(AVG(l.interest_rate), 2) AS avg_interest_rate,
       SUM(CASE WHEN l.loan_status IN ('Overdue', 'NPA') THEN 1 ELSE 0 END) AS stressed_loans
FROM LOAN_PRODUCT lp LEFT JOIN LOAN l ON lp.product_id = l.product_id
GROUP BY portfolio_type, lp.category ORDER BY total_disbursed DESC;""",
            "Sustainability Insight: Green Energy (Solar) and Sustainable Agri loans carry lower interest rates (6.50%–7.25%) and exhibit zero NPA/Overdue stress compared to high-interest Personal loans."
        ),
        (
            "Query 3: Identify financially vulnerable borrowers with Debt-to-Income > 50% or delayed/missed EMIs.",
            """SELECT customer_id, full_name, occupation_sector, branch_region, annual_income,
       credit_score, total_outstanding, debt_to_income_pct, delayed_or_missed_emis
FROM vw_customer_credit_risk
WHERE loan_count > 0
GROUP BY customer_id, full_name, occupation_sector, branch_region, annual_income,
         credit_score, total_outstanding, debt_to_income_pct, delayed_or_missed_emis
HAVING debt_to_income_pct > 50 OR delayed_or_missed_emis > 0
ORDER BY delayed_or_missed_emis DESC, debt_to_income_pct DESC;""",
            "Societal Insight: Enables early debt-stress detection so banks can offer proactive tenure restructuring and financial counseling before accounts turn into NPAs."
        ),
        (
            "Query 4: Find loans whose principal exceeds the average loan principal of their own branch (Correlated Nested Subquery).",
            """SELECT c.full_name, b.branch_name, lp.product_name, l.principal_amount,
       (SELECT ROUND(AVG(l2.principal_amount), 2) FROM LOAN l2 WHERE l2.branch_id = l.branch_id) AS branch_avg_loan
FROM LOAN l
JOIN CUSTOMER c ON l.customer_id = c.customer_id
JOIN BRANCH b ON l.branch_id = b.branch_id
JOIN LOAN_PRODUCT lp ON l.product_id = lp.product_id
WHERE l.principal_amount > (SELECT AVG(l3.principal_amount) FROM LOAN l3 WHERE l3.branch_id = l.branch_id)
ORDER BY l.principal_amount DESC;""",
            "Analytical Insight: Highlights credit concentration risk where single borrowers hold disproportionately large exposure relative to their local branch portfolio."
        ),
        (
            "Query 5: Track monthly paperless Digital banking adoption versus physical Cash/ATM transactions.",
            """SELECT txn_month, channel_mode, SUM(txn_count) AS total_txns,
       SUM(total_volume) AS total_amount, ROUND(AVG(avg_txn_amount), 2) AS avg_ticket_size
FROM vw_monthly_txn_channels
GROUP BY txn_month, channel_mode ORDER BY txn_month ASC, total_amount DESC;""",
            "Sustainability Insight: Measures paperless digital transaction adoption (UPI/NEFT/IMPS/Auto_Debit), supporting lower branch paper waste and transparent audit trails."
        ),
        (
            "Query 6: Compute channel-wise transaction counts, totals, averages, and min/max ticket sizes for channels with >= 2 transactions.",
            """SELECT channel, COUNT(*) AS txn_count, SUM(amount) AS total_volume,
       ROUND(AVG(amount), 2) AS avg_amount, MIN(amount) AS min_amount, MAX(amount) AS max_amount
FROM BANK_TRANSACTION
GROUP BY channel HAVING COUNT(*) >= 2 ORDER BY total_volume DESC;""",
            "Insight: Demonstrates UPI handles high-frequency micro-payments while NEFT processes large payroll and B2B settlements."
        ),
        (
            "Query 7: Summarize weak-entity EMI repayment discipline and interest collected per loan.",
            """SELECT l.loan_id, c.full_name, lp.category, l.loan_status, COUNT(lr.installment_no) AS recorded_emis,
       SUM(CASE WHEN lr.payment_status = 'Paid' THEN 1 ELSE 0 END) AS paid_on_time,
       SUM(CASE WHEN lr.payment_status = 'Late' THEN 1 ELSE 0 END) AS paid_late,
       SUM(CASE WHEN lr.payment_status = 'Missed' THEN 1 ELSE 0 END) AS missed_emis,
       COALESCE(SUM(CASE WHEN lr.payment_status IN ('Paid', 'Late') THEN lr.interest_component ELSE 0 END), 0) AS interest_collected
FROM LOAN l JOIN CUSTOMER c ON l.customer_id = c.customer_id
JOIN LOAN_PRODUCT lp ON l.product_id = lp.product_id
LEFT JOIN LOAN_REPAYMENT lr ON l.loan_id = lr.loan_id
GROUP BY l.loan_id, c.full_name, lp.category, l.loan_status
ORDER BY missed_emis DESC, paid_late DESC, l.loan_id ASC;""",
            "Insight: Links weak-entity repayment behavior directly to loan health, isolating missed-installment loans requiring immediate follow-up."
        ),
        (
            "Query 8: Inspect all high-value (>= INR 1,00,000) and cash-threshold (>= INR 50,000) alerts logged automatically by Trigger.",
            """SELECT tal.audit_id, tal.logged_at, a.account_number, c.full_name,
       bt.txn_type, bt.channel, bt.amount, tal.alert_reason
FROM TRANSACTION_AUDIT_LOG tal
JOIN BANK_TRANSACTION bt ON tal.txn_id = bt.txn_id
JOIN ACCOUNT a ON tal.account_id = a.account_id
JOIN CUSTOMER c ON a.customer_id = c.customer_id
ORDER BY bt.amount DESC;""",
            "Insight: Verifies that trg_audit_high_value_txn automatically captures AML and PAN-threshold cash events without application-level bypasses."
        ),
        (
            "Query 9: Compare average credit score, income, and effective interest rate across Urban, Semi-Urban, and Rural branches.",
            """SELECT b.region_type, COUNT(DISTINCT c.customer_id) AS customers_with_loans,
       ROUND(AVG(c.credit_score), 0) AS avg_credit_score, ROUND(AVG(c.annual_income), 2) AS avg_annual_income,
       ROUND(AVG(l.interest_rate), 2) AS avg_effective_rate, SUM(l.principal_amount) AS total_credit_extended
FROM BRANCH b JOIN LOAN l ON b.branch_id = l.branch_id JOIN CUSTOMER c ON l.customer_id = c.customer_id
GROUP BY b.region_type ORDER BY avg_effective_rate ASC;""",
            "Societal Insight: Confirms equitable credit pricing—rural customers receive lower average interest rates due to subsidized Sustainable Agri credit."
        ),
        (
            "Query 10: Identify creditworthy deposit-holding customers with zero active loans (NOT IN Subquery).",
            """SELECT c.customer_id, c.full_name, c.city, c.credit_score, c.annual_income,
       SUM(a.balance) AS total_deposit_balance
FROM CUSTOMER c JOIN ACCOUNT a ON c.customer_id = a.customer_id
WHERE c.customer_id NOT IN (SELECT DISTINCT customer_id FROM LOAN)
GROUP BY c.customer_id, c.full_name, c.city, c.credit_score, c.annual_income
ORDER BY total_deposit_balance DESC;""",
            "Insight: Identifies financially disciplined savers eligible for low-interest green energy or education credit expansion."
        ),
    ]

    for idx, (q_desc, q_sql, q_ins) in enumerate(queries_info, start=1):
        cur = insert_paragraph_after(cur, f"Query {idx}: {q_desc}", bold=True, font_size=11, space_after=2)
        cur = insert_code_block_after(cur, q_sql)
        q_shot = SCREENSHOTS / f"query_{idx:02d}.png"
        if q_shot.exists():
            cur = insert_image_after(cur, q_shot, f"Output for Query {idx}", 6.0)
        cur = insert_paragraph_after(cur, q_ins, italic=True, font_size=10.5, space_after=8)

    # ------------------------------------------------------------------
    # 3.4 FRONTEND AND BACKEND
    # ------------------------------------------------------------------
    cur = anchors["stack"]
    cur = insert_paragraph_after(
        cur,
        "Architecture & Technology Stack: The application uses a 3-tier architecture consisting of (1) a responsive HTML5 / CSS3 / Vanilla JavaScript frontend dashboard, (2) a Node.js + Express REST API backend using mysql2/promise connection pooling, and (3) a MySQL 9.7 relational database. A separate interactive MySQL terminal script (scripts/mysql_terminal.sh) is also provided for direct CLI access."
    )
    cur = insert_paragraph_after(
        cur,
        "Database Connection (backend/src/db.js):",
        bold=True, font_size=11
    )
    cur = insert_code_block_after(cur, (ROOT / "backend" / "src" / "db.js").read_text())

    cur = insert_paragraph_after(
        cur,
        "ACID Transaction & Balance Update Endpoint (excerpt from backend/src/routes/crud.js):",
        bold=True, font_size=11
    )
    crud_text = (ROOT / "backend" / "src" / "routes" / "crud.js").read_text()
    start_idx = crud_text.find("router.post('/transactions'")
    end_idx = crud_text.find("// Audit Alerts")
    cur = insert_code_block_after(cur, crud_text[start_idx:end_idx])

    cur = insert_paragraph_after(
        cur,
        "Frontend Analytics Integration (excerpt from frontend/app.js):",
        bold=True, font_size=11
    )
    app_js_text = (ROOT / "frontend" / "app.js").read_text()
    cur = insert_code_block_after(cur, app_js_text[:1500])

    # ------------------------------------------------------------------
    # 4. OUTPUT
    # ------------------------------------------------------------------
    cur = anchors["output"]
    cur = insert_paragraph_after(
        cur,
        "The working web application provides five integrated modules: Executive Overview & ESG Charts, Accounts & ACID Transactions, Loans & Weak-Entity EMI Repayments, 10 Live Rubric SQL Queries, and an Interactive MySQL Terminal."
    )
    output_shots = [
        ("ui_01_overview.png", "Fig 4.1: Executive Overview Dashboard with Sustainability & Financial Inclusion Metrics"),
        ("ui_02_transactions.png", "Fig 4.2: Accounts, ACID Transaction Entry & Trigger-Generated Audit Alerts"),
        ("ui_03_loans.png", "Fig 4.3: Loan Portfolio & Weak-Entity EMI Repayment Schedule"),
        ("ui_04_analytics.png", "Fig 4.4: Live SQL Analytics Runner with Societal & Sustainability Insights"),
        ("ui_05_terminal.png", "Fig 4.5: Built-in MySQL Query Terminal"),
    ]
    any_ui_shot = False
    for fname, cap in output_shots:
        p = SCREENSHOTS / fname
        if p.exists():
            any_ui_shot = True
            cur = insert_image_after(cur, p, cap, 6.2)
    if not any_ui_shot:
        cur = insert_paragraph_after(
            cur,
            "[Note: Live application screenshots will be embedded automatically once MySQL credentials are configured and docs/capture_screenshots.mjs is run.]",
            italic=True,
            color=RGBColor(180, 83, 9),
        )

    # ------------------------------------------------------------------
    # 5. CONCLUSION
    # ------------------------------------------------------------------
    cur = anchors["conclusion"]
    cur = insert_paragraph_after(
        cur,
        "This micro-project successfully designed and implemented an end-to-end Banking Transactions & Loan Analytics system using MySQL, Node.js/Express, and HTML/CSS/JS. By normalizing the schema to 3NF/BCNF, incorporating weak entity modeling (LOAN_REPAYMENT), enforcing ACID transactions with row-level locking (FOR UPDATE), and automating compliance and balance synchronization through MySQL triggers, the system achieves both transactional integrity and analytical depth."
    )
    cur = insert_paragraph_after(
        cur,
        "Key Societal & Sustainability Insights: The analytical views and queries demonstrate how relational databases can actively measure financial inclusion across rural branches (JanDhan accounts and subsidized Sustainable Agri lending), quantify paperless digital channel adoption, and detect early borrower debt stress (DTI > 50% or missed EMIs) for supportive restructuring rather than punitive default."
    )
    cur = insert_paragraph_after(
        cur,
        "Limitations & Future Enhancements: Current limitations include single-currency INR support, manual EMI installment entry rather than automated monthly cron billing, and read-only restrictions in the web SQL console. Future enhancements include role-based JWT authentication, automated EMI amortization schedule generation via stored procedures, real-time anomaly scoring using machine learning, and multi-region cloud replication."
    )

    # ------------------------------------------------------------------
    # 6. REFERENCES
    # ------------------------------------------------------------------
    cur = anchors["refs"]
    # Keep [1] and [2] (which are now just after anchors["refs"]) and append [3]-[5]
    # Locate [2] paragraph in doc
    ref2 = None
    for p in doc.paragraphs:
        if "Raghu Ramakrishnan" in p.text:
            ref2 = p
            break
    if ref2 is not None:
        r3 = insert_paragraph_after(ref2, "[3]\tMySQL 9.x Reference Manual — Triggers, Views, and InnoDB Transaction Locking, Oracle Corporation (https://dev.mysql.com/doc/).", font_size=11)
        r4 = insert_paragraph_after(r3, "[4]\tNode.js & Express.js Official Documentation — REST API & mysql2 Promise Pool (https://expressjs.com/).", font_size=11)
        insert_paragraph_after(r4, "[5]\tReserve Bank of India (RBI) — Priority Sector Lending & Financial Inclusion Guidelines (https://www.rbi.org.in/).", font_size=11)

    doc.save(str(OUT_DOCX))
    print(f"Report successfully generated at: {OUT_DOCX}")


if __name__ == "__main__":
    main()
