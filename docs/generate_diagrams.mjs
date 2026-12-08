import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(__dirname, 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

// ---------------------------------------------------------------------------
// 1. Chen-Notation ER Diagram SVG (1600 x 1060)
// ---------------------------------------------------------------------------
const erHtml = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" />
<style>
  body { margin: 0; background: #ffffff; font-family: "Inter", "DejaVu Sans", Arial, sans-serif; }
  svg { display: block; }
</style>
</head>
<body>
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1060" viewBox="0 0 1600 1060">
  <rect width="1600" height="1060" fill="#ffffff"/>
  <text x="800" y="38" text-anchor="middle" font-size="22" font-weight="700" fill="#0f172a">Entity-Relationship (ER) Diagram — Banking Transactions &amp; Loan Analytics</text>
  <text x="800" y="62" text-anchor="middle" font-size="13" fill="#475569">Chen Notation • Strong Entities, Weak Entity (LOAN_REPAYMENT), Cardinalities (1:N, 1:1) &amp; Participation (Single = Partial, Double = Total)</text>

  <defs>
    <style>
      .ent { fill: #eff6ff; stroke: #1d4ed8; stroke-width: 2.2; }
      .weak-ent-outer { fill: #fef3c7; stroke: #b45309; stroke-width: 2.2; }
      .weak-ent-inner { fill: #fef3c7; stroke: #b45309; stroke-width: 1.5; }
      .rel { fill: #ecfdf5; stroke: #0f766e; stroke-width: 2; }
      .weak-rel-inner { fill: #ecfdf5; stroke: #0f766e; stroke-width: 1.5; }
      .attr { fill: #f8fafc; stroke: #475569; stroke-width: 1.4; }
      .attr-derived { fill: #f8fafc; stroke: #475569; stroke-width: 1.4; stroke-dasharray: 5,3; }
      .lbl { font-size: 13.5px; font-weight: 700; fill: #0f172a; text-anchor: middle; dominant-baseline: central; }
      .rlbl { font-size: 11.5px; font-weight: 700; fill: #065f46; text-anchor: middle; dominant-baseline: central; }
      .albl { font-size: 11px; fill: #1e293b; text-anchor: middle; dominant-baseline: central; }
      .pk { text-decoration: underline; font-weight: 700; }
      .ppk { text-decoration: underline; text-decoration-style: dashed; font-weight: 700; }
      .line { stroke: #334155; stroke-width: 1.7; fill: none; }
      .total-line { stroke: #0f172a; stroke-width: 4.2; fill: none; }
      .total-inner { stroke: #ffffff; stroke-width: 1.4; fill: none; }
      .card { font-size: 12px; font-weight: 700; fill: #b91c1c; }
    </style>
  </defs>

  <!-- Helper macro concept rendered statically for zero overlap -->
  <!-- RELATIONSHIPS LINES -->
  <!-- BRANCH (250, 230) -- HOME_BRANCH (500, 230) -- CUSTOMER (770, 230) -->
  <line x1="330" y1="230" x2="435" y2="230" class="line"/>
  <line x1="565" y1="230" x2="690" y2="230" class="total-line"/>
  <line x1="565" y1="230" x2="690" y2="230" class="total-inner"/>
  <text x="380" y="216" class="card">1</text>
  <text x="640" y="216" class="card">N</text>

  <!-- BRANCH (250, 230) -- MAINTAINS (250, 400) -- ACCOUNT (250, 560) -->
  <line x1="250" y1="260" x2="250" y2="365" class="line"/>
  <line x1="250" y1="435" x2="250" y2="530" class="total-line"/>
  <line x1="250" y1="435" x2="250" y2="530" class="total-inner"/>
  <text x="264" y="310" class="card">1</text>
  <text x="264" y="490" class="card">N</text>

  <!-- CUSTOMER (770, 230) -- OWNS (510, 415) -- ACCOUNT (250, 560) -->
  <line x1="700" y1="260" x2="555" y2="385" class="line"/>
  <line x1="465" y1="445" x2="320" y2="535" class="total-line"/>
  <line x1="465" y1="445" x2="320" y2="535" class="total-inner"/>
  <text x="645" y="325" class="card">1</text>
  <text x="385" y="510" class="card">N</text>

  <!-- ACCOUNT (250, 560) -- PERFORMS (250, 725) -- BANK_TRANSACTION (250, 880) -->
  <line x1="250" y1="590" x2="250" y2="690" class="line"/>
  <line x1="250" y1="760" x2="250" y2="850" class="total-line"/>
  <line x1="250" y1="760" x2="250" y2="850" class="total-inner"/>
  <text x="264" y="645" class="card">1</text>
  <text x="264" y="815" class="card">N</text>

  <!-- BANK_TRANSACTION (340, 880) -- TRIGGERS_AUDIT (580, 880) -- TRANSACTION_AUDIT_LOG (840, 880) -->
  <line x1="340" y1="880" x2="510" y2="880" class="line"/>
  <line x1="650" y1="880" x2="740" y2="880" class="total-line"/>
  <line x1="650" y1="880" x2="740" y2="880" class="total-inner"/>
  <text x="415" y="866" class="card">1</text>
  <text x="705" y="866" class="card">1</text>

  <!-- CUSTOMER (770, 230) -- BORROWS (770, 405) -- LOAN (770, 560) -->
  <line x1="770" y1="260" x2="770" y2="370" class="line"/>
  <line x1="770" y1="440" x2="770" y2="530" class="total-line"/>
  <line x1="770" y1="440" x2="770" y2="530" class="total-inner"/>
  <text x="784" y="315" class="card">1</text>
  <text x="784" y="490" class="card">N</text>

  <!-- BRANCH (250, 230) via corner to SANCTIONED_AT (520, 560) -- LOAN (770, 560) -->
  <polyline points="295,260 520,490 520,525" class="line"/>
  <line x1="585" y1="560" x2="690" y2="560" class="total-line"/>
  <line x1="585" y1="560" x2="690" y2="560" class="total-inner"/>
  <text x="415" y="365" class="card">1</text>
  <text x="645" y="546" class="card">N</text>

  <!-- LOAN_PRODUCT (1280, 230) -- OFFERS (1035, 395) -- LOAN (770, 560) -->
  <line x1="1215" y1="260" x2="1080" y2="365" class="line"/>
  <line x1="990" y1="425" x2="845" y2="535" class="total-line"/>
  <line x1="990" y1="425" x2="845" y2="535" class="total-inner"/>
  <text x="1165" y="315" class="card">1</text>
  <text x="905" y="505" class="card">N</text>

  <!-- LOAN (850, 560) -- HAS_REPAYMENT (1060, 560) -- LOAN_REPAYMENT (1300, 560) -->
  <line x1="850" y1="560" x2="972" y2="560" class="line"/>
  <line x1="1148" y1="560" x2="1205" y2="560" class="total-line"/>
  <line x1="1148" y1="560" x2="1205" y2="560" class="total-inner"/>
  <text x="908" y="546" class="card">1</text>
  <text x="1174" y="546" class="card">N</text>

  <!-- ==================== ATTRIBUTES ==================== -->
  <!-- BRANCH Attributes -->
  <g>
    <line x1="250" y1="200" x2="130" y2="125" class="line"/>
    <ellipse cx="130" cy="115" rx="52" ry="18" class="attr"/><text x="130" y="115" class="albl pk">branch_id</text>
    <line x1="250" y1="200" x2="245" y2="115" class="line"/>
    <ellipse cx="245" cy="105" rx="55" ry="18" class="attr"/><text x="245" y="105" class="albl">branch_name</text>
    <line x1="250" y1="200" x2="365" y2="125" class="line"/>
    <ellipse cx="365" cy="115" rx="48" ry="18" class="attr"/><text x="365" y="115" class="albl">ifsc_code</text>
    <line x1="170" y1="230" x2="85" y2="195" class="line"/>
    <ellipse cx="75" cy="190" rx="40" ry="17" class="attr"/><text x="75" y="190" class="albl">city</text>
    <line x1="170" y1="235" x2="85" y2="255" class="line"/>
    <ellipse cx="78" cy="258" rx="52" ry="17" class="attr"/><text x="78" y="258" class="albl">region_type</text>
  </g>

  <!-- CUSTOMER Attributes -->
  <g>
    <line x1="770" y1="200" x2="615" y2="120" class="line"/>
    <ellipse cx="610" cy="112" rx="54" ry="18" class="attr"/><text x="610" y="112" class="albl pk">customer_id</text>
    <line x1="770" y1="200" x2="725" y2="112" class="line"/>
    <ellipse cx="725" cy="104" rx="48" ry="18" class="attr"/><text x="725" y="104" class="albl">full_name</text>
    <line x1="770" y1="200" x2="835" y2="112" class="line"/>
    <ellipse cx="835" cy="104" rx="52" ry="18" class="attr"/><text x="835" y="104" class="albl">credit_score</text>
    <line x1="770" y1="200" x2="950" y2="120" class="line"/>
    <ellipse cx="955" cy="112" rx="58" ry="18" class="attr"/><text x="955" y="112" class="albl">annual_income</text>
    <line x1="850" y1="205" x2="965" y2="150" class="line"/>
    <ellipse cx="980" cy="145" rx="38" ry="15" class="attr-derived"/><text x="980" y="145" class="albl">age(dob)</text>
    <line x1="850" y1="222" x2="985" y2="195" class="line"/>
    <ellipse cx="1010" cy="195" rx="58" ry="17" class="attr"/><text x="1010" y="195" class="albl">email / phone</text>
    <line x1="850" y1="242" x2="985" y2="245" class="line"/>
    <ellipse cx="1010" cy="245" rx="58" ry="17" class="attr"/><text x="1010" y="245" class="albl">sector / city</text>
  </g>

  <!-- LOAN_PRODUCT Attributes -->
  <g>
    <line x1="1280" y1="200" x2="1190" y2="120" class="line"/>
    <ellipse cx="1185" cy="112" rx="52" ry="18" class="attr"/><text x="1185" y="112" class="albl pk">product_id</text>
    <line x1="1280" y1="200" x2="1305" y2="112" class="line"/>
    <ellipse cx="1305" cy="104" rx="56" ry="18" class="attr"/><text x="1305" y="104" class="albl">product_name</text>
    <line x1="1280" y1="200" x2="1425" y2="120" class="line"/>
    <ellipse cx="1430" cy="112" rx="48" ry="18" class="attr"/><text x="1430" y="112" class="albl">category</text>
    <line x1="1365" y1="225" x2="1475" y2="195" class="line"/>
    <ellipse cx="1490" cy="192" rx="68" ry="18" class="attr"/><text x="1490" y="192" class="albl">base_interest_rate</text>
    <line x1="1365" y1="240" x2="1475" y2="255" class="line"/>
    <ellipse cx="1490" cy="258" rx="68" ry="18" class="attr"/><text x="1490" y="258" class="albl">is_green_or_social</text>
  </g>

  <!-- ACCOUNT Attributes -->
  <g>
    <line x1="170" y1="545" x2="88" y2="495" class="line"/>
    <ellipse cx="78" cy="490" rx="50" ry="17" class="attr"/><text x="78" y="490" class="albl pk">account_id</text>
    <line x1="170" y1="560" x2="82" y2="545" class="line"/>
    <ellipse cx="75" cy="545" rx="58" ry="17" class="attr"/><text x="75" y="545" class="albl">account_number</text>
    <line x1="170" y1="572" x2="82" y2="598" class="line"/>
    <ellipse cx="75" cy="600" rx="52" ry="17" class="attr"/><text x="75" y="600" class="albl">account_type</text>
    <line x1="210" y1="590" x2="115" y2="650" class="line"/>
    <ellipse cx="95" cy="655" rx="55" ry="17" class="attr"/><text x="95" y="655" class="albl">balance / status</text>
  </g>

  <!-- BANK_TRANSACTION Attributes -->
  <g>
    <line x1="160" y1="865" x2="85" y2="815" class="line"/>
    <ellipse cx="75" cy="810" rx="44" ry="17" class="attr"/><text x="75" y="810" class="albl pk">txn_id</text>
    <line x1="160" y1="880" x2="82" y2="868" class="line"/>
    <ellipse cx="75" cy="868" rx="56" ry="17" class="attr"/><text x="75" y="868" class="albl">txn_type / channel</text>
    <line x1="160" y1="895" x2="85" y2="925" class="line"/>
    <ellipse cx="78" cy="928" rx="58" ry="17" class="attr"/><text x="78" y="928" class="albl">amount / timestamp</text>
    <line x1="230" y1="910" x2="170" y2="985" class="line"/>
    <ellipse cx="160" cy="995" rx="68" ry="17" class="attr"/><text x="160" y="995" class="albl">counterparty / flagged</text>
  </g>

  <!-- TRANSACTION_AUDIT_LOG Attributes -->
  <g>
    <line x1="840" y1="910" x2="770" y2="985" class="line"/>
    <ellipse cx="760" cy="995" rx="48" ry="17" class="attr"/><text x="760" y="995" class="albl pk">audit_id</text>
    <line x1="860" y1="910" x2="890" y2="985" class="line"/>
    <ellipse cx="895" cy="995" rx="55" ry="17" class="attr"/><text x="895" y="995" class="albl">alert_reason</text>
    <line x1="920" y1="895" x2="1020" y2="950" class="line"/>
    <ellipse cx="1040" cy="955" rx="48" ry="17" class="attr"/><text x="1040" y="955" class="albl">logged_at</text>
  </g>

  <!-- LOAN Attributes -->
  <g>
    <line x1="730" y1="590" x2="625" y2="660" class="line"/>
    <ellipse cx="615" cy="668" rx="44" ry="17" class="attr"/><text x="615" y="668" class="albl pk">loan_id</text>
    <line x1="755" y1="590" x2="705" y2="705" class="line"/>
    <ellipse cx="700" cy="716" rx="60" ry="17" class="attr"/><text x="700" y="716" class="albl">principal_amount</text>
    <line x1="815" y1="590" x2="905" y2="682" class="line"/>
    <ellipse cx="920" cy="690" rx="64" ry="17" class="attr"/><text x="920" y="690" class="albl">rate / tenure_months</text>
    <line x1="835" y1="590" x2="980" y2="635" class="line"/>
    <ellipse cx="1010" cy="638" rx="68" ry="17" class="attr"/><text x="1010" y="638" class="albl">outstanding_balance</text>
    <line x1="785" y1="590" x2="825" y2="758" class="line"/>
    <ellipse cx="830" cy="768" rx="55" ry="17" class="attr"/><text x="830" y="768" class="albl">loan_status</text>
  </g>

  <!-- LOAN_REPAYMENT (Weak Entity) Attributes -->
  <g>
    <line x1="1300" y1="530" x2="1245" y2="465" class="line"/>
    <ellipse cx="1235" cy="455" rx="60" ry="18" class="attr"/><text x="1235" y="455" class="albl ppk">installment_no</text>
    <line x1="1335" y1="530" x2="1395" y2="465" class="line"/>
    <ellipse cx="1405" cy="455" rx="55" ry="18" class="attr"/><text x="1405" y="455" class="albl">due / paid_date</text>
    <line x1="1395" y1="555" x2="1490" y2="540" class="line"/>
    <ellipse cx="1510" cy="540" rx="52" ry="18" class="attr"/><text x="1510" y="540" class="albl">emi_amount</text>
    <line x1="1395" y1="575" x2="1485" y2="610" class="line"/>
    <ellipse cx="1505" cy="616" rx="65" ry="18" class="attr"/><text x="1505" y="616" class="albl">principal / interest</text>
    <line x1="1300" y1="590" x2="1310" y2="665" class="line"/>
    <ellipse cx="1315" cy="675" rx="60" ry="18" class="attr"/><text x="1315" y="675" class="albl">payment_status</text>
  </g>

  <!-- ==================== ENTITIES ==================== -->
  <rect x="170" y="200" width="160" height="60" rx="4" class="ent"/><text x="250" y="230" class="lbl">BRANCH</text>
  <rect x="690" y="200" width="160" height="60" rx="4" class="ent"/><text x="770" y="230" class="lbl">CUSTOMER</text>
  <rect x="1195" y="200" width="170" height="60" rx="4" class="ent"/><text x="1280" y="230" class="lbl">LOAN_PRODUCT</text>
  <rect x="170" y="530" width="160" height="60" rx="4" class="ent"/><text x="250" y="560" class="lbl">ACCOUNT</text>
  <rect x="160" y="850" width="180" height="60" rx="4" class="ent"/><text x="250" y="880" class="lbl">BANK_TRANSACTION</text>
  <rect x="740" y="850" width="210" height="60" rx="4" class="ent"/><text x="845" y="880" class="lbl">TRANSACTION_AUDIT_LOG</text>
  <rect x="690" y="530" width="160" height="60" rx="4" class="ent"/><text x="770" y="560" class="lbl">LOAN</text>

  <!-- Weak Entity Double Rectangle -->
  <rect x="1205" y="526" width="190" height="68" rx="4" class="weak-ent-outer"/>
  <rect x="1211" y="532" width="178" height="56" rx="2" class="weak-ent-inner"/>
  <text x="1300" y="560" class="lbl">LOAN_REPAYMENT</text>

  <!-- ==================== RELATIONSHIPS (DIAMONDS) ==================== -->
  <polygon points="500,195 565,230 500,265 435,230" class="rel"/><text x="500" y="230" class="rlbl">HOME_BRANCH</text>
  <polygon points="250,365 315,400 250,435 185,400" class="rel"/><text x="250" y="400" class="rlbl">MAINTAINS</text>
  <polygon points="510,380 570,415 510,450 450,415" class="rel"/><text x="510" y="415" class="rlbl">OWNS</text>
  <polygon points="250,690 315,725 250,760 185,725" class="rel"/><text x="250" y="725" class="rlbl">PERFORMS</text>
  <polygon points="580,845 650,880 580,915 510,880" class="rel"/><text x="580" y="880" class="rlbl">TRIGGERS_AUDIT</text>
  <polygon points="770,370 830,405 770,440 710,405" class="rel"/><text x="770" y="405" class="rlbl">BORROWS</text>
  <polygon points="520,525 585,560 520,595 455,560" class="rel"/><text x="520" y="560" class="rlbl">SANCTIONED_AT</text>
  <polygon points="1035,360 1095,395 1035,430 975,395" class="rel"/><text x="1035" y="395" class="rlbl">OFFERS</text>

  <!-- Identifying Relationship Double Diamond -->
  <polygon points="1060,518 1150,560 1060,602 970,560" class="rel"/>
  <polygon points="1060,525 1138,560 1060,595 982,560" class="weak-rel-inner"/>
  <text x="1060" y="560" class="rlbl">HAS_REPAYMENT</text>

  <!-- Legend -->
  <rect x="1130" y="770" width="430" height="250" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
  <text x="1150" y="798" font-size="14" font-weight="700" fill="#0f172a">ER Notation Legend</text>
  <rect x="1150" y="815" width="44" height="22" class="ent"/><text x="1210" y="830" font-size="12" fill="#334155">Strong Entity Type</text>
  <rect x="1150" y="848" width="44" height="22" class="weak-ent-outer"/><rect x="1154" y="852" width="36" height="14" class="weak-ent-inner"/>
  <text x="1210" y="863" font-size="12" fill="#334155">Weak Entity Type (LOAN_REPAYMENT)</text>
  <polygon points="1172,882 1196,895 1172,908 1148,895" class="rel"/><text x="1210" y="899" font-size="12" fill="#334155">Relationship / Double = Identifying Rel.</text>
  <ellipse cx="1172" cy="928" rx="22" ry="11" class="attr"/><text x="1210" y="932" font-size="12" fill="#334155">Attribute (Solid underline = PK, Dashed = Partial Key)</text>
  <ellipse cx="1172" cy="958" rx="22" ry="11" class="attr-derived"/><text x="1210" y="962" font-size="12" fill="#334155">Derived Attribute (age computed from dob)</text>
  <line x1="1150" y1="988" x2="1194" y2="988" class="total-line"/><line x1="1150" y1="988" x2="1194" y2="988" class="total-inner"/>
  <text x="1210" y="992" font-size="12" fill="#334155">Total Participation (Single line = Partial)</text>
</svg>
</body>
</html>`;

// ---------------------------------------------------------------------------
// 2. Relational Schema Diagram SVG (1560 x 980) with PK underlined & FK arrows
// ---------------------------------------------------------------------------
function drawTableBox(x, y, w, title, cols, headerColor = '#0f172a') {
  const rowH = 22;
  const headH = 30;
  const totalH = headH + cols.length * rowH + 8;
  let out = `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${totalH}" rx="6" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>
    <path d="M${x},${y+6} Q${x},${y} ${x+6},${y} L${x+w-6},${y} Q${x+w},${y} ${x+w},${y+6} L${x+w},${y+headH} L${x},${y+headH} Z" fill="${headerColor}"/>
    <text x="${x + 12}" y="${y + 20}" font-size="13" font-weight="700" fill="#ffffff">${title}</text>`;
  cols.forEach((c, idx) => {
    const cy = y + headH + 18 + idx * rowH;
    const isPk = c.pk;
    const isFk = c.fk;
    const badge = isPk && isFk ? 'PK,FK' : isPk ? 'PK' : isFk ? 'FK' : '';
    const badgeColor = isPk ? '#b91c1c' : '#1d4ed8';
    out += `<text x="${x + 12}" y="${cy}" font-size="12" fill="#0f172a" font-weight="${isPk ? '700' : '400'}" text-decoration="${isPk ? 'underline' : 'none'}">${c.name}</text>`;
    out += `<text x="${x + w - 58}" y="${cy}" font-size="11" fill="#64748b" text-anchor="end">${c.type}</text>`;
    if (badge) {
      out += `<text x="${x + w - 10}" y="${cy}" font-size="10.5" font-weight="700" fill="${badgeColor}" text-anchor="end">${badge}</text>`;
    }
  });
  out += `</g>`;
  return out;
}

const schemaHtml = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" />
<style>
  body { margin: 0; background: #ffffff; font-family: "Inter", "DejaVu Sans", Arial, sans-serif; }
  svg { display: block; }
</style>
</head>
<body>
<svg xmlns="http://www.w3.org/2000/svg" width="1560" height="980" viewBox="0 0 1560 980">
  <rect width="1560" height="980" fill="#ffffff"/>
  <text x="780" y="36" text-anchor="middle" font-size="22" font-weight="700" fill="#0f172a">Relational Schema Diagram (3NF / BCNF) — Banking Transactions &amp; Loan Analytics</text>
  <text x="780" y="60" text-anchor="middle" font-size="13" fill="#475569">Underlined attributes = Primary Keys (PK) • Blue arrows indicate Foreign Key (FK) → Primary Key (PK) references</text>

  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8"/>
    </marker>
    <style>
      .fk-arrow { stroke: #1d4ed8; stroke-width: 1.8; fill: none; marker-end: url(#arrow); }
    </style>
  </defs>

  <!-- Tables -->
  ${drawTableBox(60, 100, 290, 'BRANCH', [
    { name: 'branch_id', type: 'INT', pk: true },
    { name: 'branch_name', type: 'VARCHAR(100)' },
    { name: 'ifsc_code', type: 'CHAR(11) UQ' },
    { name: 'city', type: 'VARCHAR(60)' },
    { name: 'region_type', type: 'ENUM' },
    { name: 'opened_date', type: 'DATE' },
  ], '#0f766e')}

  ${drawTableBox(460, 100, 320, 'CUSTOMER', [
    { name: 'customer_id', type: 'INT', pk: true },
    { name: 'full_name', type: 'VARCHAR(100)' },
    { name: 'email / phone', type: 'VARCHAR UQ' },
    { name: 'dob', type: 'DATE' },
    { name: 'annual_income', type: 'DECIMAL(12,2)' },
    { name: 'credit_score', type: 'INT (300-900)' },
    { name: 'occupation_sector', type: 'VARCHAR(60)' },
    { name: 'city', type: 'VARCHAR(60)' },
    { name: 'home_branch_id', type: 'INT', fk: true },
  ], '#1e3a8a')}

  ${drawTableBox(1060, 100, 350, 'LOAN_PRODUCT', [
    { name: 'product_id', type: 'INT', pk: true },
    { name: 'product_name', type: 'VARCHAR(100)' },
    { name: 'category', type: 'ENUM' },
    { name: 'base_interest_rate', type: 'DECIMAL(5,2)' },
    { name: 'max_tenure_months', type: 'INT' },
    { name: 'is_green_or_social', type: 'BOOLEAN' },
  ], '#0f766e')}

  ${drawTableBox(60, 410, 310, 'ACCOUNT', [
    { name: 'account_id', type: 'INT', pk: true },
    { name: 'account_number', type: 'VARCHAR(20)' },
    { name: 'customer_id', type: 'INT', fk: true },
    { name: 'branch_id', type: 'INT', fk: true },
    { name: 'account_type', type: 'ENUM' },
    { name: 'balance', type: 'DECIMAL(14,2)' },
    { name: 'status', type: 'ENUM' },
    { name: 'opened_date', type: 'DATE' },
  ], '#1e3a8a')}

  ${drawTableBox(540, 410, 340, 'LOAN', [
    { name: 'loan_id', type: 'INT', pk: true },
    { name: 'customer_id', type: 'INT', fk: true },
    { name: 'branch_id', type: 'INT', fk: true },
    { name: 'product_id', type: 'INT', fk: true },
    { name: 'principal_amount', type: 'DECIMAL(14,2)' },
    { name: 'interest_rate', type: 'DECIMAL(5,2)' },
    { name: 'tenure_months', type: 'INT' },
    { name: 'disbursement_date', type: 'DATE' },
    { name: 'loan_status', type: 'ENUM' },
    { name: 'outstanding_balance', type: 'DECIMAL(14,2)' },
  ], '#1e3a8a')}

  ${drawTableBox(1050, 410, 360, 'LOAN_REPAYMENT (Weak)', [
    { name: 'loan_id', type: 'INT', pk: true, fk: true },
    { name: 'installment_no', type: 'INT', pk: true },
    { name: 'due_date', type: 'DATE' },
    { name: 'paid_date', type: 'DATE' },
    { name: 'emi_amount', type: 'DECIMAL(12,2)' },
    { name: 'principal_component', type: 'DECIMAL(12,2)' },
    { name: 'interest_component', type: 'DECIMAL(12,2)' },
    { name: 'payment_status', type: 'ENUM' },
  ], '#b45309')}

  ${drawTableBox(60, 690, 360, 'BANK_TRANSACTION', [
    { name: 'txn_id', type: 'INT', pk: true },
    { name: 'account_id', type: 'INT', fk: true },
    { name: 'txn_type', type: 'ENUM' },
    { name: 'channel', type: 'ENUM' },
    { name: 'amount', type: 'DECIMAL(14,2)' },
    { name: 'txn_timestamp', type: 'DATETIME' },
    { name: 'merchant_or_counterparty', type: 'VARCHAR' },
    { name: 'is_flagged', type: 'BOOLEAN' },
  ], '#1e3a8a')}

  ${drawTableBox(560, 740, 360, 'TRANSACTION_AUDIT_LOG', [
    { name: 'audit_id', type: 'INT', pk: true },
    { name: 'txn_id', type: 'INT', fk: true },
    { name: 'account_id', type: 'INT', fk: true },
    { name: 'alert_reason', type: 'VARCHAR(200)' },
    { name: 'logged_at', type: 'DATETIME' },
  ], '#991b1b')}

  <!-- FK -> PK Arrows -->
  <!-- CUSTOMER.home_branch_id -> BRANCH.branch_id -->
  <path d="M 460 315 L 405 315 L 405 140 L 350 140" class="fk-arrow"/>
  <!-- ACCOUNT.customer_id -> CUSTOMER.customer_id -->
  <path d="M 370 492 L 420 492 L 420 140 L 460 140" class="fk-arrow"/>
  <!-- ACCOUNT.branch_id -> BRANCH.branch_id -->
  <path d="M 60 515 L 22 515 L 22 140 L 60 140" class="fk-arrow"/>
  <!-- LOAN.customer_id -> CUSTOMER.customer_id -->
  <path d="M 540 470 L 505 470 L 505 340" class="fk-arrow"/>
  <!-- LOAN.branch_id -> BRANCH.branch_id -->
  <path d="M 540 492 L 440 492 L 440 365 L 220 365 L 220 270" class="fk-arrow"/>
  <!-- LOAN.product_id -> LOAN_PRODUCT.product_id -->
  <path d="M 880 515 L 960 515 L 960 140 L 1060 140" class="fk-arrow"/>
  <!-- LOAN_REPAYMENT.loan_id -> LOAN.loan_id -->
  <path d="M 1050 450 L 880 450" class="fk-arrow"/>
  <!-- BANK_TRANSACTION.account_id -> ACCOUNT.account_id -->
  <path d="M 60 752 L 40 752 L 40 450 L 60 450" class="fk-arrow"/>
  <!-- TRANSACTION_AUDIT_LOG.txn_id -> BANK_TRANSACTION.txn_id -->
  <path d="M 560 802 L 490 802 L 490 730 L 420 730" class="fk-arrow"/>
  <!-- TRANSACTION_AUDIT_LOG.account_id -> ACCOUNT.account_id -->
  <path d="M 560 825 L 460 825 L 460 645 L 220 645 L 220 624" class="fk-arrow"/>
</svg>
</body>
</html>`;

const erHtmlPath = path.join(assetsDir, 'er_diagram.html');
const schemaHtmlPath = path.join(assetsDir, 'schema_diagram.html');
const erPngPath = path.join(assetsDir, 'er_diagram.png');
const schemaPngPath = path.join(assetsDir, 'schema_diagram.png');

fs.writeFileSync(erHtmlPath, erHtml);
fs.writeFileSync(schemaHtmlPath, schemaHtml);

execFileSync('chromium', [
  '--headless',
  '--disable-gpu',
  '--no-sandbox',
  '--window-size=1600,1060',
  `--screenshot=${erPngPath}`,
  `file://${erHtmlPath}`,
]);

execFileSync('chromium', [
  '--headless',
  '--disable-gpu',
  '--no-sandbox',
  '--window-size=1560,980',
  `--screenshot=${schemaPngPath}`,
  `file://${schemaHtmlPath}`,
]);

console.log('Generated diagrams:', erPngPath, schemaPngPath);
