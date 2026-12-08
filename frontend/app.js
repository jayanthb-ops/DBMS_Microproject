const API = '/api';
const TOKEN_KEY = 'meridian_auth_token';
const THEME_KEY = 'meridian_theme';

const MOON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
const SUN_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');

  const railBtn = document.getElementById('theme-toggle-btn');
  if (railBtn) {
    railBtn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
    railBtn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    railBtn.setAttribute('aria-label', railBtn.title);
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
  if (state.overviewData) {
    renderTxnSvgChart();
  }
}

document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);
applyTheme(localStorage.getItem(THEME_KEY) || 'light');

const DEMO_CREDENTIALS = {
  Customer: {
    title: 'Demo Customer Account',
    creds: 'aarav.kulkarni@mail.in / User@123',
    identifier: 'aarav.kulkarni@mail.in',
    password: 'User@123',
    idLabel: 'Customer Email or Phone',
    placeholder: 'aarav.kulkarni@mail.in',
    btnText: 'Sign In to NetBanking',
  },
  Bank_Manager: {
    title: 'Demo Bank Manager Account',
    creds: 'MGR001 (manager@meridianbank.in) / Manager@123',
    identifier: 'MGR001',
    password: 'Manager@123',
    idLabel: 'Employee ID or Corporate Email',
    placeholder: 'MGR001 or manager@meridianbank.in',
    btnText: 'Sign In as Bank Manager',
  },
  Teller: {
    title: 'Demo Teller Account',
    creds: 'TLR001 (teller@meridianbank.in) / Teller@123',
    identifier: 'TLR001',
    password: 'Teller@123',
    idLabel: 'Employee ID or Corporate Email',
    placeholder: 'TLR001 or teller@meridianbank.in',
    btnText: 'Sign In as Teller',
  },
};

const state = {
  token: sessionStorage.getItem(TOKEN_KEY) || null,
  user: null,
  selectedLoginRole: 'Customer',
  overviewData: null,
  branches: [],
  customers: [],
  accounts: [],
  products: [],
  loans: [],
  transactions: [],
  audits: [],
  accountTypeFilter: 'ALL',
  accountSearch: '',
  txnChannelFilter: 'ALL',
  txnSearch: '',
  loanStatusFilter: 'ALL',
  loanSearch: '',
  selectedLoanId: null,
  quickFromAccountId: null,
};

const formatINR = (n, decimals = 2) => {
  const num = Number(n || 0);
  return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

const formatCompactINR = (n) => formatINR(n, 0);

const esc = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

let bannerTimer = null;
function showBanner(msg, type = 'info') {
  const el = document.getElementById('global-banner');
  el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="btn btn-ghost btn-sm" onclick="this.parentElement.classList.add('hidden')">Dismiss</button>`;
  el.className = `banner ${type}`;
  el.classList.remove('hidden');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.add('hidden'), 7000);
}

async function apiFetch(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') {
      signOut(false);
    }
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

/* ============================================================================
   LOGIN & AUTHENTICATION
   ============================================================================ */
function updateLoginRoleUI(role) {
  state.selectedLoginRole = role;
  const cfg = DEMO_CREDENTIALS[role];
  document.querySelectorAll('.role-select-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.loginRole === role);
  });
  document.getElementById('login-id-label').textContent = cfg.idLabel;
  document.getElementById('login-identifier').placeholder = cfg.placeholder;
  document.getElementById('login-submit-btn').textContent = cfg.btnText;
  document.getElementById('demo-role-title').textContent = cfg.title;
  document.getElementById('demo-role-creds').textContent = cfg.creds;
  document.getElementById('auth-error').classList.add('hidden');
}

document.querySelectorAll('.role-select-btn').forEach((btn) => {
  btn.addEventListener('click', () => updateLoginRoleUI(btn.dataset.loginRole));
});

document.getElementById('fill-demo-btn').addEventListener('click', () => {
  const cfg = DEMO_CREDENTIALS[state.selectedLoginRole];
  document.getElementById('login-identifier').value = cfg.identifier;
  document.getElementById('login-password').value = cfg.password;
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('auth-error');
  errEl.classList.add('hidden');

  const identifier = document.getElementById('login-identifier').value.trim();
  const password = document.getElementById('login-password').value;
  const isCustomer = state.selectedLoginRole === 'Customer';

  try {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        portal: isCustomer ? 'customer' : 'employee',
        expectedRole: isCustomer ? undefined : state.selectedLoginRole,
        identifier,
        password,
      }),
    });

    state.token = res.token;
    state.user = res.user;
    sessionStorage.setItem(TOKEN_KEY, res.token);
    localStorage.removeItem(TOKEN_KEY);
    document.getElementById('login-form').reset();
    await enterAuthenticatedApp();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  }
});

function signOut(clearMessage = true) {
  state.token = null;
  state.user = null;
  state.overviewData = null;
  state.selectedLoanId = null;
  state.quickFromAccountId = null;
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  if (clearMessage) {
    document.getElementById('auth-error').classList.add('hidden');
  }
}

document.getElementById('signout-btn').addEventListener('click', () => signOut(true));

async function enterAuthenticatedApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');

  const role = state.user.role;
  const isManager = role === 'Bank_Manager';
  const isStaff = role === 'Bank_Manager' || role === 'Teller';

  document.querySelectorAll('.role-manager').forEach((el) => el.classList.toggle('hidden', !isManager));
  document.querySelectorAll('.role-staff').forEach((el) => el.classList.toggle('hidden', !isStaff));

  // Ensure Customer channel selects default to UPI
  if (!isStaff) {
    document.getElementById('txn-channel-select').value = 'UPI';
    document.getElementById('quick-channel').value = 'UPI';
  }

  // Bottom-left user identity (Avatar + Name ONLY, no position badge/box)
  const initial = (state.user.fullName || 'U').trim().charAt(0).toUpperCase();
  document.getElementById('session-user-avatar').textContent = initial;
  document.getElementById('session-user-name').textContent = state.user.fullName;

  activateTab('overview');
  await refreshAll();
  if (isManager) {
    await loadAnalyticsQueries().catch(() => {});
  }
}

/* ============================================================================
   MODALS
   ============================================================================ */
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('hidden');
}

function closeAllModals() {
  document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.add('hidden'));
}

document.querySelectorAll('[data-open-modal]').forEach((btn) => {
  btn.addEventListener('click', () => openModal(btn.dataset.openModal));
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', closeAllModals);
});

document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeAllModals();
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllModals();
});

/* ============================================================================
   NAVIGATION & SUB-TABS
   ============================================================================ */
function activateTab(tab) {
  document.querySelectorAll('.nav-btn[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
  const mainCol = document.querySelector('.main-col');
  if (mainCol) mainCol.scrollTop = 0;
  window.scrollTo({ top: 0 });
}

document.querySelectorAll('.nav-btn[data-tab]').forEach((btn) => {
  btn.addEventListener('click', () => activateTab(btn.dataset.tab));
});

document.getElementById('view-all-txns-btn').addEventListener('click', () => activateTab('transactions'));
document.getElementById('chart-view-ledger-btn').addEventListener('click', () => activateTab('transactions'));
document.getElementById('featured-card-cta').addEventListener('click', () => activateTab('transactions'));

document.querySelectorAll('[data-overview-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = btn.dataset.overviewView;
    document.querySelectorAll('[data-overview-view]').forEach((b) => b.classList.toggle('active', b === btn));
    document.getElementById('overview-view-inclusion').classList.toggle('hidden', view !== 'inclusion');
    document.getElementById('overview-view-risk').classList.toggle('hidden', view !== 'risk');
    document.getElementById('overview-view-mix').classList.toggle('hidden', view !== 'mix');

    const headings = {
      inclusion: ['Branch Financial Inclusion', 'Regional deposit mobilization, JanDhan reach, and sustainable credit'],
      risk: ['Borrower Debt-Stress Watchlist', 'Early risk prevention for borrowers with elevated debt-to-income or missed EMIs'],
      mix: ['Portfolio & Channel Distribution', 'Green/social lending share and digital vs. physical cash adoption'],
    };
    document.getElementById('overview-table-heading').textContent = headings[view][0];
    document.getElementById('overview-table-sub').textContent = headings[view][1];
  });
});

document.querySelectorAll('[data-ledger-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = btn.dataset.ledgerView;
    document.querySelectorAll('[data-ledger-view]').forEach((b) => b.classList.toggle('active', b === btn));
    document.getElementById('ledger-view-txns').classList.toggle('hidden', view !== 'txns');
    document.getElementById('ledger-view-audits').classList.toggle('hidden', view !== 'audits');
    document.getElementById('ledger-heading').textContent =
      view === 'txns' ? 'Recent Transactions Ledger' : 'Trigger-Generated AML Audit Alerts';
    document.getElementById('ledger-sub').textContent =
      view === 'txns'
        ? 'Live chronological record of deposits, withdrawals, UPI/NEFT transfers, and EMI debits'
        : 'Automated alerts logged by trg_audit_high_value_txn for high-value & cash thresholds';
  });
});

document.getElementById('toggle-sql-btn').addEventListener('click', () => {
  const pre = document.getElementById('active-query-sql');
  const isHidden = pre.classList.toggle('hidden');
  document.getElementById('toggle-sql-btn').textContent = isHidden ? 'Show SQL' : 'Hide SQL';
});

/* ============================================================================
   OVERVIEW: 4-METRIC STRIP + SVG CURVED AREA CHART + ACTIVITY FEED + CARD
   ============================================================================ */
async function loadOverview() {
  state.overviewData = await apiFetch('/analytics/overview');
  renderOverview();
}

function renderOverview() {
  if (!state.overviewData || !state.user) return;
  const data = state.overviewData;
  const k = data.kpis;
  const role = state.user.role;

  // 1. Top 4-Metric White Strip
  let metrics;
  if (role === 'Customer') {
    metrics = [
      { value: formatCompactINR(k.total_deposits), label: 'Total Account Balance', delta: `↗ ${k.active_accounts} active account(s)`, cls: 'delta-up' },
      { value: formatCompactINR(k.total_loan_principal), label: 'Sanctioned Loans', delta: `→ ${k.total_loans} loan(s)`, cls: 'delta-flat' },
      { value: formatCompactINR(k.total_outstanding), label: 'Outstanding Principal', delta: k.stressed_loans > 0 ? `↘ ${k.stressed_loans} overdue` : '↗ Repayments on track', cls: k.stressed_loans > 0 ? 'delta-down' : 'delta-up' },
      { value: formatCompactINR(k.total_txn_volume), label: 'Recent Volume', delta: `↗ ${k.total_transactions} transactions`, cls: 'delta-up' },
    ];
  } else {
    metrics = [
      { value: formatCompactINR(k.total_deposits), label: 'Total Deposits', delta: `↗ ${k.active_accounts} active accounts`, cls: 'delta-up' },
      { value: formatCompactINR(k.total_loan_principal), label: 'Loan Portfolio', delta: `↗ ${k.total_loans} sanctioned loans`, cls: 'delta-up' },
      { value: formatCompactINR(k.total_outstanding), label: 'Outstanding Book', delta: Number(k.stressed_loans) > 0 ? `↘ ${k.stressed_loans} Overdue / NPA` : '→ Healthy book', cls: Number(k.stressed_loans) > 0 ? 'delta-down' : 'delta-flat' },
      { value: formatCompactINR(k.total_txn_volume), label: 'Transaction Volume', delta: `↗ ${k.total_transactions} ledger entries`, cls: 'delta-up' },
    ];
  }

  document.getElementById('summary-strip-card').innerHTML = metrics
    .map(
      (m) => `
      <div class="strip-metric">
        <div class="strip-value">${esc(m.value)}</div>
        <div class="strip-label">${esc(m.label)}</div>
        <div class="strip-delta ${m.cls}">${esc(m.delta)}</div>
      </div>`
    )
    .join('');

  // Headline for chart
  document.getElementById('chart-total-volume').textContent = formatINR(k.total_txn_volume, 0);
  document.getElementById('chart-volume-meta').textContent = `↗ ${k.total_transactions} entries`;
  renderTxnSvgChart();

  if (role === 'Customer') return;

  // Staff / Manager Portfolio Mix & Tables
  const maxPrincipal = Math.max(...data.loanCategories.map((c) => Number(c.total_principal)), 1);
  document.getElementById('portfolio-chart').innerHTML = data.loanCategories
    .map((c) => {
      const pct = Math.round((Number(c.total_principal) / maxPrincipal) * 100);
      const tag = c.is_green_or_social ? 'Green / Social' : 'Conventional';
      return `
        <div class="bar-row">
          <div class="bar-label">
            <div><span class="bar-name">${esc(c.category.replace(/_/g, ' '))}</span><span class="bar-meta">${tag} &bull; ${c.loan_count} loans</span></div>
            <span class="bar-amount">${formatINR(c.total_principal)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill ${c.is_green_or_social ? '' : 'conv'}" style="width:${pct}%"></div></div>
        </div>`;
    })
    .join('');

  const modeMap = new Map();
  for (const row of data.monthlyChannels) {
    const prev = modeMap.get(row.channel_mode) || { count: 0, vol: 0 };
    modeMap.set(row.channel_mode, { count: prev.count + Number(row.txn_count), vol: prev.vol + Number(row.total_volume) });
  }
  const modes = Array.from(modeMap.entries());
  const totalVol = modes.reduce((s, [, v]) => s + v.vol, 0) || 1;
  document.getElementById('channel-chart').innerHTML = modes
    .map(([mode, v]) => {
      const sharePct = Math.round((v.vol / totalVol) * 100);
      const label = mode === 'Digital' ? 'Digital Rails (UPI / NEFT / IMPS)' : 'Physical Cash & ATM';
      return `
        <div class="bar-row">
          <div class="bar-label">
            <div><span class="bar-name">${label}</span><span class="bar-meta">${v.count} txns (${sharePct}%)</span></div>
            <span class="bar-amount">${formatINR(v.vol)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill ${mode === 'Digital' ? 'digital' : 'cash'}" style="width:${sharePct}%"></div></div>
        </div>`;
    })
    .join('');

  document.querySelector('#branch-inclusion-table tbody').innerHTML = data.branchInclusion
    .map(
      (b) => `
      <tr>
        <td><strong>${esc(b.branch_name)}</strong></td>
        <td>${esc(b.city)}</td>
        <td><span class="badge ${b.region_type === 'Rural' ? 'badge-green' : b.region_type === 'Semi-Urban' ? 'badge-purple' : 'badge-blue'}">${esc(b.region_type)}</span></td>
        <td>${b.total_accounts}</td>
        <td>${b.jandhan_accounts}</td>
        <td><strong>${formatINR(b.total_deposits)}</strong></td>
        <td>${b.total_loans}</td>
        <td>${formatINR(b.total_loan_principal)}</td>
        <td><span class="badge badge-green">${formatINR(b.green_social_loan_amount)}</span></td>
      </tr>`
    )
    .join('');

  document.querySelector('#risk-watchlist-table tbody').innerHTML = data.riskCustomers
    .map(
      (r) => `
      <tr>
        <td><strong>${esc(r.full_name)}</strong></td>
        <td>${esc(r.occupation_sector)}</td>
        <td>${esc(r.branch_region)}</td>
        <td>${formatINR(r.annual_income)}</td>
        <td>${r.credit_score}</td>
        <td><strong>${formatINR(r.total_outstanding)}</strong></td>
        <td><span class="badge ${Number(r.debt_to_income_pct) > 100 ? 'badge-red' : Number(r.debt_to_income_pct) > 50 ? 'badge-amber' : 'badge-green'}">${r.debt_to_income_pct}%</span></td>
        <td>${r.delayed_or_missed_emis > 0 ? `<span class="badge badge-red">${r.delayed_or_missed_emis}</span>` : '<span class="badge badge-gray">0</span>'}</td>
      </tr>`
    )
    .join('');
}

function renderTxnSvgChart() {
  const wrap = document.getElementById('txn-svg-chart-wrap');
  const flow = state.overviewData?.monthlyFlow || [];

  let buckets = flow.map((row) => ({
    ym: row.ym,
    count: Number(row.txn_count || 0),
    total: Number(row.total_volume || 0),
    credit: Number(row.credit_volume || 0),
    debit: Number(row.debit_volume || 0),
  }));

  if (!buckets.length && state.transactions.length) {
    const map = new Map();
    for (const t of state.transactions) {
      const ym = String(t.txn_timestamp || '').slice(0, 7);
      if (!ym) continue;
      const prev = map.get(ym) || { ym, count: 0, total: 0, credit: 0, debit: 0 };
      const amt = Number(t.amount || 0);
      prev.count += 1;
      prev.total += amt;
      if (t.txn_type === 'Deposit' || t.txn_type === 'Transfer_In') prev.credit += amt;
      else prev.debit += amt;
      map.set(ym, prev);
    }
    buckets = Array.from(map.values()).sort((a, b) => a.ym.localeCompare(b.ym));
  }

  if (!buckets.length) {
    wrap.innerHTML = `<div class="muted" style="padding:36px 0; text-align:center;">No transaction flow data yet.</div>`;
    return;
  }

  if (buckets.length === 1) {
    buckets = [{ ym: 'Prior', count: 0, total: 0, credit: 0, debit: 0 }, ...buckets];
  }

  const shortMonths = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const fullMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const items = buckets.map((b) => {
    if (b.ym === 'Prior') {
      return { ...b, shortLabel: 'START', fullLabel: 'Opening Baseline' };
    }
    const [y, m] = String(b.ym).split('-');
    const idx = Number(m) - 1;
    return {
      ...b,
      shortLabel: shortMonths[idx] || b.ym,
      fullLabel: `${fullMonths[idx] || b.ym} ${y}`,
    };
  });

  const totals = items.map((d) => d.total);
  const credits = items.map((d) => d.credit);
  const maxVal = Math.max(...totals, ...credits, 10000);

  const W = 620;
  const H = 205;
  const padL = 54;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toPoints = (vals) =>
    vals.map((v, i) => {
      const x = padL + (vals.length === 1 ? plotW / 2 : (i / (vals.length - 1)) * plotW);
      const y = padT + plotH - (v / maxVal) * plotH;
      return { x, y };
    });

  const smoothPath = (pts) => {
    if (!pts.length) return '';
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  };

  const mainPts = toPoints(totals);
  const secPts = toPoints(credits);
  const mainD = smoothPath(mainPts);
  const secD = smoothPath(secPts);
  const areaD = `${mainD} L ${mainPts[mainPts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${mainPts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? '#262c38' : '#eef2f6';
  const secStroke = isDark ? '#475569' : '#cbd5e1';
  const mainStroke = isDark ? '#f43f5e' : '#9e0b18';
  const dotFill = isDark ? '#e6192a' : '#b8000e';
  const dotRing = isDark ? '#161a22' : '#ffffff';

  const yTicks = [0, 0.33, 0.66, 1].map((frac) => {
    const val = Math.round(maxVal * frac);
    const y = padT + plotH - frac * plotH;
    const label = val >= 100000 ? `${(val / 100000).toFixed(1)}L` : val >= 1000 ? `${Math.round(val / 1000)}k` : String(val);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${gridColor}" stroke-width="1" />
            <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="#94a3b8">${label}</text>`;
  }).join('');

  const xLabels = mainPts
    .map((pt, idx) => `<text x="${pt.x.toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#94a3b8">${items[idx].shortLabel}</text>`)
    .join('');

  const dots = mainPts
    .map(
      (pt, idx) =>
        `<circle class="chart-dot" data-idx="${idx}" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4" fill="${dotFill}" stroke="${dotRing}" stroke-width="1.75" />`
    )
    .join('');

  const sliceW = items.length > 1 ? plotW / (items.length - 1) : plotW;
  const hitZones = mainPts
    .map((pt, idx) => {
      const rx = Math.max(padL - 10, pt.x - sliceW / 2);
      const rw = Math.min(W - padR + 10 - rx, sliceW);
      return `<rect class="chart-hit" data-idx="${idx}" x="${rx.toFixed(1)}" y="${padT}" width="${rw.toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:pointer;" />`;
    })
    .join('');

  wrap.innerHTML = `
    <div class="chart-stage">
      <svg class="chart-box-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="meridianAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${dotFill}" stop-opacity="${isDark ? '0.28' : '0.18'}" />
            <stop offset="100%" stop-color="${dotFill}" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${yTicks}
        <path d="${areaD}" fill="url(#meridianAreaGrad)" />
        <line id="chart-crosshair" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" stroke="#e6192a" stroke-width="1" stroke-dasharray="3 3" opacity="0" />
        <path d="${secD}" fill="none" stroke="${secStroke}" stroke-width="1.75" stroke-dasharray="4 4" />
        <path d="${mainD}" fill="none" stroke="${mainStroke}" stroke-width="2.5" stroke-linecap="round" />
        <circle id="chart-active-halo" cx="0" cy="0" r="9" fill="rgba(219,0,17,0.16)" opacity="0" />
        ${dots}
        ${xLabels}
        ${hitZones}
      </svg>
      <div id="chart-tooltip" class="chart-tooltip hidden"></div>
    </div>`;

  const stage = wrap.querySelector('.chart-stage');
  const tooltip = wrap.querySelector('#chart-tooltip');
  const crosshair = wrap.querySelector('#chart-crosshair');
  const halo = wrap.querySelector('#chart-active-halo');
  const dotEls = wrap.querySelectorAll('.chart-dot');

  const showPoint = (idx) => {
    const item = items[idx];
    const pt = mainPts[idx];
    crosshair.setAttribute('x1', pt.x.toFixed(1));
    crosshair.setAttribute('x2', pt.x.toFixed(1));
    crosshair.setAttribute('opacity', '0.75');

    halo.setAttribute('cx', pt.x.toFixed(1));
    halo.setAttribute('cy', pt.y.toFixed(1));
    halo.setAttribute('opacity', '1');

    dotEls.forEach((d, i) => d.setAttribute('r', i === idx ? '5.5' : '4'));

    tooltip.innerHTML = `
      <div class="chart-tooltip-head">
        <span>${esc(item.fullLabel)}</span>
        <span class="muted">${item.count} txns</span>
      </div>
      <div class="chart-tooltip-row"><span>Total Volume</span><strong>${formatINR(item.total, 0)}</strong></div>
      <div class="chart-tooltip-row"><span>Credits</span><strong class="credit">${formatINR(item.credit, 0)}</strong></div>
      <div class="chart-tooltip-row"><span>Debits / EMIs</span><strong class="debit">${formatINR(item.debit, 0)}</strong></div>
    `;
    tooltip.classList.remove('hidden');

    const pctX = pt.x / W;
    const stageW = stage.clientWidth || W;
    const tipW = tooltip.offsetWidth || 195;
    let leftPx = pctX * stageW - tipW / 2;
    leftPx = Math.max(8, Math.min(stageW - tipW - 8, leftPx));
    tooltip.style.left = `${Math.round(leftPx)}px`;
  };

  const hidePoint = () => {
    tooltip.classList.add('hidden');
    crosshair.setAttribute('opacity', '0');
    halo.setAttribute('opacity', '0');
    dotEls.forEach((d) => d.setAttribute('r', '4'));
  };

  wrap.querySelectorAll('.chart-hit').forEach((rect) => {
    const idx = Number(rect.dataset.idx);
    rect.addEventListener('mouseenter', () => showPoint(idx));
    rect.addEventListener('focus', () => showPoint(idx));
  });
  stage.addEventListener('mouseleave', hidePoint);
}

function renderRecentActivity() {
  const listEl = document.getElementById('recent-activity-list');
  const recent = state.transactions.slice(0, 4);
  if (!recent.length) {
    listEl.innerHTML = `<div class="muted" style="padding:12px 0;">No recent transactions recorded.</div>`;
    return;
  }

  listEl.innerHTML = recent
    .map((t) => {
      const isCredit = t.txn_type === 'Deposit' || t.txn_type === 'Transfer_In';
      return `
        <div class="activity-row">
          <div class="activity-left">
            <div class="activity-arrow-box ${isCredit ? 'in' : 'out'}">${isCredit ? '↗' : '↘'}</div>
            <div style="min-width:0;">
              <div class="activity-title">${esc(t.merchant_or_counterparty)}</div>
              <div class="activity-sub">${esc(t.txn_timestamp)} &bull; ${esc(t.channel.replace(/_/g, ' '))} &bull; ${esc(t.full_name)}</div>
            </div>
          </div>
          <div class="activity-amount">${formatINR(t.amount)}</div>
        </div>`;
    })
    .join('');
}

function renderFeaturedCard() {
  const acct = state.accounts[0];
  if (!acct) {
    document.getElementById('featured-card-balance').textContent = '₹0.00';
    return;
  }
  const num = String(acct.account_number || '0001');
  const tail = num.slice(-4);
  document.getElementById('featured-card-type').textContent = acct.account_type.replace(/_/g, ' ').toUpperCase();
  document.getElementById('featured-card-number').textContent = `•••• •••• •••• ${tail}`;
  document.getElementById('featured-card-balance').textContent = formatINR(acct.balance);
  document.getElementById('featured-card-holder').textContent = acct.full_name;
  document.getElementById('featured-card-branch').textContent = acct.branch_name;
}

/* ============================================================================
   REFERENCE DATA & DROPDOWNS
   ============================================================================ */
async function loadReferenceData() {
  const [branches, customers, accounts, products, loans] = await Promise.all([
    apiFetch('/branches'),
    apiFetch('/customers'),
    apiFetch('/accounts'),
    apiFetch('/loan-products'),
    apiFetch('/loans'),
  ]);
  state.branches = branches;
  state.customers = customers;
  state.accounts = accounts;
  state.products = products;
  state.loans = loans;

  populateModalDropdowns();
  renderAccountsCards();
  renderLoansTable();
  renderFeaturedCard();
}

function populateModalDropdowns() {
  const branchOpts = state.branches
    .map((b) => `<option value="${b.branch_id}">${esc(b.branch_name)} (${esc(b.region_type)})</option>`)
    .join('');
  document.getElementById('acc-branch-select').innerHTML = branchOpts;
  document.getElementById('cust-branch-select').innerHTML = branchOpts;
  document.getElementById('loan-branch-select').innerHTML = branchOpts;

  const custOpts = state.customers
    .map((c) => `<option value="${c.customer_id}">${esc(c.full_name)} (Score: ${c.credit_score})</option>`)
    .join('');
  document.getElementById('acc-customer-select').innerHTML = custOpts;
  document.getElementById('loan-customer-select').innerHTML = custOpts;

  const acctOpts = state.accounts
    .map(
      (a) =>
        `<option value="${a.account_id}">${esc(a.account_number)} — ${esc(a.full_name)} (${formatINR(a.balance)})</option>`
    )
    .join('');
  document.getElementById('txn-account-select').innerHTML = acctOpts;
  initQuickFromPicker();

  document.getElementById('loan-product-select').innerHTML = state.products
    .map((p) => `<option value="${p.product_id}">${esc(p.product_name)} (${p.base_interest_rate}%)</option>`)
    .join('');

  document.getElementById('rep-loan-select').innerHTML = state.loans
    .map(
      (l) =>
        `<option value="${l.loan_id}">#${l.loan_id} — ${esc(l.full_name)} (${esc(l.product_name)}, Bal: ${formatINR(l.outstanding_balance)})</option>`
    )
    .join('');
}

/* ============================================================================
   QUICK TRANSFER ACCOUNT DROPDOWN
   ============================================================================ */
let quickPickerBound = false;

function renderQuickFromList(filter = '') {
  const listEl = document.getElementById('quick-from-list');
  if (!listEl) return;

  const q = filter.trim().toLowerCase();
  const matches = q
    ? state.accounts.filter(
        (a) =>
          String(a.account_number || '').toLowerCase().includes(q) ||
          String(a.full_name || '').toLowerCase().includes(q)
      )
    : state.accounts;

  if (!matches.length) {
    listEl.innerHTML = '<div class="quick-select-empty">No matching accounts</div>';
    return;
  }

  listEl.innerHTML = matches
    .map((a) => {
      const isSelected = Number(state.quickFromAccountId) === Number(a.account_id);
      return `
        <button
          type="button"
          class="quick-select-option ${isSelected ? 'active' : ''}"
          role="option"
          aria-selected="${isSelected ? 'true' : 'false'}"
          data-account-id="${a.account_id}"
        >
          <span class="quick-select-opt-name">${esc(a.full_name)}</span>
          <span class="quick-select-opt-meta">
            <span>${esc(a.account_number)}</span>
            <span>${formatINR(a.balance)}</span>
          </span>
        </button>
      `;
    })
    .join('');
}

function setQuickFromAccount(accountId) {
  const hiddenInput = document.getElementById('quick-from-account');
  const labelEl = document.getElementById('quick-from-label');
  const balanceEl = document.getElementById('quick-from-balance');
  const acct =
    state.accounts.find((a) => Number(a.account_id) === Number(accountId)) || state.accounts[0] || null;

  if (!acct) {
    state.quickFromAccountId = null;
    hiddenInput.value = '';
    labelEl.textContent = 'No accounts available';
    balanceEl.textContent = '';
    return;
  }

  state.quickFromAccountId = acct.account_id;
  hiddenInput.value = String(acct.account_id);
  labelEl.textContent = `${acct.account_number} · ${acct.full_name}`;
  balanceEl.textContent = formatINR(acct.balance);

  document.querySelectorAll('#quick-from-list .quick-select-option').forEach((opt) => {
    const active = Number(opt.dataset.accountId) === Number(acct.account_id);
    opt.classList.toggle('active', active);
    opt.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

function toggleQuickFromMenu(forceOpen) {
  const picker = document.getElementById('quick-from-picker');
  const trigger = document.getElementById('quick-from-trigger');
  const menu = document.getElementById('quick-from-menu');
  if (!picker || !trigger || !menu) return;

  const isOpen = typeof forceOpen === 'boolean' ? forceOpen : menu.classList.contains('hidden');
  if (isOpen && !state.accounts.length) return;

  menu.classList.toggle('hidden', !isOpen);
  picker.classList.toggle('open', isOpen);
  trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

  if (isOpen) {
    const searchInput = document.getElementById('quick-from-search');
    if (searchInput) {
      searchInput.value = '';
      renderQuickFromList('');
      searchInput.focus();
    } else {
      const activeOpt = menu.querySelector('.quick-select-option.active');
      if (activeOpt) activeOpt.scrollIntoView({ block: 'nearest' });
    }
  }
}

function initQuickFromPicker() {
  const menu = document.getElementById('quick-from-menu');
  const picker = document.getElementById('quick-from-picker');
  const trigger = document.getElementById('quick-from-trigger');
  if (!menu || !picker || !trigger) return;

  const showSearch = state.accounts.length > 6;
  menu.innerHTML = `
    ${showSearch ? '<div class="quick-select-search"><input type="text" id="quick-from-search" placeholder="Search account or holder..." autocomplete="off" /></div>' : ''}
    <div class="quick-select-list" id="quick-from-list"></div>
  `;

  setQuickFromAccount(state.quickFromAccountId);
  renderQuickFromList('');

  const searchInput = document.getElementById('quick-from-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => renderQuickFromList(e.target.value));
  }

  if (!quickPickerBound) {
    quickPickerBound = true;

    trigger.addEventListener('click', () => toggleQuickFromMenu());

    menu.addEventListener('click', (e) => {
      const opt = e.target.closest('.quick-select-option');
      if (!opt) return;
      setQuickFromAccount(opt.dataset.accountId);
      toggleQuickFromMenu(false);
      trigger.focus();
    });

    document.addEventListener('click', (e) => {
      if (!picker.contains(e.target)) {
        toggleQuickFromMenu(false);
      }
    });

    picker.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        toggleQuickFromMenu(false);
        trigger.focus();
      }
    });
  }
}

/* ============================================================================
   ACCOUNT CARDS & TRANSACTIONS
   ============================================================================ */
function renderAccountsCards() {
  const q = state.accountSearch.trim().toLowerCase();
  let list = state.accounts;

  if (state.accountTypeFilter !== 'ALL') {
    list = list.filter((a) => a.account_type === state.accountTypeFilter);
  }
  if (q) {
    list = list.filter(
      (a) =>
        a.account_number.toLowerCase().includes(q) ||
        a.full_name.toLowerCase().includes(q) ||
        a.branch_name.toLowerCase().includes(q)
    );
  }

  const displayed = state.user?.role === 'Customer' || q || state.accountTypeFilter !== 'ALL' ? list : list.slice(0, 6);
  const grid = document.getElementById('account-cards-grid');

  if (!displayed.length) {
    grid.innerHTML = `<div class="card muted" style="grid-column: 1 / -1;">No matching accounts found.</div>`;
    return;
  }

  grid.innerHTML = displayed
    .map((a) => {
      const statusBadge = a.status === 'Active' ? 'badge-green' : a.status === 'Frozen' ? 'badge-amber' : 'badge-gray';
      return `
        <div class="account-tile">
          <div class="account-tile-top">
            <div>
              <div class="account-type-label">${esc(a.account_type.replace(/_/g, ' '))}</div>
              <div class="account-holder">${esc(a.full_name)}</div>
              <div class="account-meta-line">${esc(a.account_number)} &bull; ${esc(a.branch_name)}</div>
            </div>
            <span class="badge ${statusBadge}">${esc(a.status)}</span>
          </div>
          <div class="account-balance-row">
            <div>
              <div class="account-balance-label">Available Balance</div>
              <div class="account-balance-val">${formatINR(a.balance)}</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm quick-txn-btn" data-account-id="${a.account_id}" ${a.status !== 'Active' ? 'disabled' : ''}>
              ↗ Transfer
            </button>
          </div>
        </div>`;
    })
    .join('');

  grid.querySelectorAll('.quick-txn-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('txn-account-select').value = btn.dataset.accountId;
      openModal('modal-txn');
    });
  });
}

document.querySelectorAll('#account-type-filters .filter-rect').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#account-type-filters .filter-rect').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    state.accountTypeFilter = btn.dataset.acctFilter;
    renderAccountsCards();
  });
});

document.getElementById('account-search-input').addEventListener('input', (e) => {
  state.accountSearch = e.target.value;
  renderAccountsCards();
});

async function loadTransactionsAndAudits() {
  const isManager = state.user?.role === 'Bank_Manager';
  const [txns, audits] = await Promise.all([
    apiFetch(`/transactions?channel=${encodeURIComponent(state.txnChannelFilter)}&limit=80`),
    isManager ? apiFetch('/audit-alerts') : Promise.resolve([]),
  ]);
  state.transactions = txns;
  state.audits = audits;
  document.getElementById('aml-count-badge').textContent = audits.length;
  renderTransactionsTable();
  renderRecentActivity();
  if (isManager) renderAuditsTable();
}

function renderTransactionsTable() {
  const q = state.txnSearch.trim().toLowerCase();
  let list = state.transactions;

  if (q) {
    list = list.filter(
      (t) =>
        String(t.txn_id).includes(q) ||
        t.full_name.toLowerCase().includes(q) ||
        t.account_number.toLowerCase().includes(q) ||
        t.merchant_or_counterparty.toLowerCase().includes(q)
    );
  }

  document.querySelector('#transactions-table tbody').innerHTML = list.length
    ? list
        .map(
          (t) => `
          <tr>
            <td>#${t.txn_id}</td>
            <td>${esc(t.txn_timestamp)}</td>
            <td>${esc(t.account_number)}</td>
            <td><strong>${esc(t.full_name)}</strong></td>
            <td>${esc(t.txn_type.replace(/_/g, ' '))}</td>
            <td><span class="badge badge-blue">${esc(t.channel.replace(/_/g, ' '))}</span></td>
            <td><strong>${formatINR(t.amount)}</strong></td>
            <td>${esc(t.merchant_or_counterparty)}</td>
          </tr>`
        )
        .join('')
    : '<tr><td colspan="8" class="muted">No transactions match the current filter.</td></tr>';
}

function renderAuditsTable() {
  document.querySelector('#audit-table tbody').innerHTML = state.audits.length
    ? state.audits
        .map(
          (a) => `
          <tr>
            <td>#${a.audit_id}</td>
            <td>${esc(a.logged_at)}</td>
            <td>${esc(a.account_number)}</td>
            <td><strong>${esc(a.full_name)}</strong></td>
            <td><span class="badge badge-gray">${esc(a.channel.replace(/_/g, ' '))}</span></td>
            <td><strong>${formatINR(a.amount)}</strong></td>
            <td><span class="badge badge-red">${esc(a.alert_reason)}</span></td>
          </tr>`
        )
        .join('')
    : '<tr><td colspan="7" class="muted">No AML trigger alerts logged yet.</td></tr>';
}

document.querySelectorAll('#txn-channel-pills .filter-rect').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#txn-channel-pills .filter-rect').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    state.txnChannelFilter = btn.dataset.channel;
    loadTransactionsAndAudits();
  });
});

document.getElementById('txn-search-input').addEventListener('input', (e) => {
  state.txnSearch = e.target.value;
  renderTransactionsTable();
});

/* ============================================================================
   LOANS & WEAK-ENTITY REPAYMENTS
   ============================================================================ */
function renderLoansTable() {
  const q = state.loanSearch.trim().toLowerCase();
  let list = state.loans;

  if (state.loanStatusFilter !== 'ALL') {
    list = list.filter((l) => l.loan_status === state.loanStatusFilter);
  }
  if (q) {
    list = list.filter(
      (l) =>
        l.full_name.toLowerCase().includes(q) ||
        l.product_name.toLowerCase().includes(q) ||
        l.branch_name.toLowerCase().includes(q)
    );
  }

  const tbody = document.querySelector('#loans-table tbody');
  tbody.innerHTML = list.length
    ? list
        .map((l) => {
          const statusBadge =
            l.loan_status === 'Active'
              ? 'badge-green'
              : l.loan_status === 'Closed'
              ? 'badge-blue'
              : l.loan_status === 'Overdue'
              ? 'badge-amber'
              : 'badge-red';
          const selectedCls = Number(state.selectedLoanId) === Number(l.loan_id) ? 'selected' : '';
          return `
            <tr class="clickable ${selectedCls}" data-loan-id="${l.loan_id}">
              <td>#${l.loan_id}</td>
              <td><strong>${esc(l.full_name)}</strong></td>
              <td>${esc(l.branch_name)}</td>
              <td>${esc(l.product_name)}</td>
              <td>${esc(l.category.replace(/_/g, ' '))} ${l.is_green_or_social ? '<span class="badge badge-green">ESG</span>' : ''}</td>
              <td>${formatINR(l.principal_amount)}</td>
              <td>${l.interest_rate}%</td>
              <td><strong>${formatINR(l.outstanding_balance)}</strong></td>
              <td><span class="badge ${statusBadge}">${esc(l.loan_status)}</span></td>
            </tr>`;
        })
        .join('')
    : '<tr><td colspan="9" class="muted">No loans match the selected criteria.</td></tr>';

  tbody.querySelectorAll('tr.clickable').forEach((row) => {
    row.addEventListener('click', () => loadRepayments(row.dataset.loanId));
  });
}

document.querySelectorAll('#loan-status-filters .filter-rect').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#loan-status-filters .filter-rect').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    state.loanStatusFilter = btn.dataset.loanStatus;
    renderLoansTable();
  });
});

document.getElementById('loan-search-input').addEventListener('input', (e) => {
  state.loanSearch = e.target.value;
  renderLoansTable();
});

async function loadRepayments(loanId) {
  state.selectedLoanId = Number(loanId);
  renderLoansTable();

  const loan = state.loans.find((l) => Number(l.loan_id) === Number(loanId));
  const strip = document.getElementById('loan-detail-strip');
  const quickEmiBtn = document.getElementById('quick-emi-btn');
  const isStaff = state.user && (state.user.role === 'Bank_Manager' || state.user.role === 'Teller');

  if (loan) {
    document.getElementById('repayments-heading').textContent = `EMI Schedule — Loan #${loan.loan_id} (${loan.full_name})`;
    strip.classList.remove('hidden');
    strip.innerHTML = `
      <div><div class="summary-kv-label">Borrower</div><div class="summary-kv-val">${esc(loan.full_name)}</div></div>
      <div><div class="summary-kv-label">Product</div><div class="summary-kv-val">${esc(loan.product_name)}</div></div>
      <div><div class="summary-kv-label">Sanctioned Principal</div><div class="summary-kv-val">${formatINR(loan.principal_amount)}</div></div>
      <div><div class="summary-kv-label">Outstanding Balance</div><div class="summary-kv-val">${formatINR(loan.outstanding_balance)}</div></div>
      <div><div class="summary-kv-label">Interest / Status</div><div class="summary-kv-val">${loan.interest_rate}% &bull; ${esc(loan.loan_status)}</div></div>
    `;
    if (isStaff) {
      quickEmiBtn.classList.remove('hidden');
      quickEmiBtn.onclick = () => {
        document.getElementById('rep-loan-select').value = String(loan.loan_id);
        openModal('modal-repayment');
      };
    }
  } else {
    document.getElementById('repayments-heading').textContent = `EMI Schedule — Loan #${loanId}`;
    strip.classList.add('hidden');
    quickEmiBtn.classList.add('hidden');
  }

  const rows = await apiFetch(`/loans/${loanId}/repayments`);
  document.querySelector('#repayments-table tbody').innerHTML = rows.length
    ? rows
        .map((r) => {
          const badge =
            r.payment_status === 'Paid' ? 'badge-green' : r.payment_status === 'Late' ? 'badge-amber' : 'badge-red';
          return `
            <tr>
              <td>#${r.loan_id}</td>
              <td>Installment #${r.installment_no}</td>
              <td>${esc(r.due_date)}</td>
              <td>${esc(r.paid_date || '—')}</td>
              <td><strong>${formatINR(r.emi_amount)}</strong></td>
              <td>${formatINR(r.principal_component)}</td>
              <td>${formatINR(r.interest_component)}</td>
              <td><span class="badge ${badge}">${esc(r.payment_status)}</span></td>
            </tr>`;
        })
        .join('')
    : '<tr><td colspan="8" class="muted">No installments recorded for this loan yet.</td></tr>';
}

/* ============================================================================
   SQL ANALYTICS & TERMINAL (BANK MANAGER)
   ============================================================================ */
async function loadAnalyticsQueries() {
  const queries = await apiFetch('/analytics/queries');
  const list = document.getElementById('query-list');
  list.innerHTML = queries
    .map(
      (q, idx) => `
      <button class="query-item ${idx === 0 ? 'active' : ''}" data-qid="${q.id}" type="button">
        <div class="query-item-title">Q${q.id}: ${esc(q.title)}</div>
        <div class="query-item-meta">${esc(q.category)}</div>
      </button>`
    )
    .join('');

  list.querySelectorAll('.query-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      list.querySelectorAll('.query-item').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      runCuratedQuery(btn.dataset.qid);
    });
  });

  if (queries.length > 0) {
    runCuratedQuery(queries[0].id);
  }
}

async function runCuratedQuery(id) {
  const data = await apiFetch(`/analytics/queries/${id}/run`);
  document.getElementById('active-query-title').textContent = `Q${data.query.id}: ${data.query.title}`;
  document.getElementById('active-query-time').textContent = `${data.rowCount} rows • ${data.executionMs} ms`;
  document.getElementById('active-query-insight').textContent = `Business Insight: ${data.query.insight}`;
  document.getElementById('active-query-sql').textContent = data.query.sql;
  renderDynamicTable('analytics-result-table', data.columns, data.rows);
}

function renderDynamicTable(tableId, columns, rows) {
  const table = document.getElementById(tableId);
  table.querySelector('thead').innerHTML = columns.length
    ? `<tr>${columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>`
    : '';
  table.querySelector('tbody').innerHTML = rows.length
    ? rows
        .map(
          (row) =>
            `<tr>${columns
              .map((c) => `<td>${row[c] === null || row[c] === undefined ? '<span class="muted">NULL</span>' : esc(row[c])}</td>`)
              .join('')}</tr>`
        )
        .join('')
    : '<tr><td colspan="10" class="muted">0 rows returned</td></tr>';
}

document.querySelectorAll('.chip-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById('terminal-sql-input').value = btn.dataset.sql;
    executeTerminalSql();
  });
});

document.getElementById('run-terminal-sql').addEventListener('click', executeTerminalSql);

async function executeTerminalSql() {
  const errEl = document.getElementById('terminal-error');
  const metaEl = document.getElementById('terminal-meta');
  errEl.classList.add('hidden');
  try {
    const sql = document.getElementById('terminal-sql-input').value;
    const res = await apiFetch('/sql/execute', { method: 'POST', body: JSON.stringify({ sql }) });
    metaEl.textContent = `${res.rowCount} rows returned in ${res.executionMs} ms`;
    renderDynamicTable('terminal-result-table', res.columns, res.rows);
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  }
}

/* ============================================================================
   FORM SUBMISSIONS (QUICK TRANSFER + MODALS)
   ============================================================================ */
document.getElementById('quick-transfer-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  if (!payload.account_id) {
    showBanner('Please select a source account.', 'error');
    return;
  }
  payload.txn_type = 'Transfer_Out';
  payload.description = 'Quick Transfer';
  payload.is_flagged = false;
  try {
    const res = await apiFetch('/transactions', { method: 'POST', body: JSON.stringify(payload) });
    const extra = res.audit_triggered ? ` | AML Trigger Fired: ${res.audit_alert.alert_reason}` : '';
    showBanner(`${res.message} (New Balance: ${formatINR(res.new_balance)}${extra})`, 'success');
    e.target.reset();
    setQuickFromAccount(state.quickFromAccountId);
    toggleQuickFromMenu(false);
    await refreshAll();
  } catch (err) {
    showBanner(err.message, 'error');
  }
});

document.getElementById('txn-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());
  payload.is_flagged = fd.get('is_flagged') === 'on';
  try {
    const res = await apiFetch('/transactions', { method: 'POST', body: JSON.stringify(payload) });
    const extra = res.audit_triggered ? ` | AML Trigger Fired: ${res.audit_alert.alert_reason}` : '';
    closeAllModals();
    showBanner(`${res.message} (New Balance: ${formatINR(res.new_balance)}${extra})`, 'success');
    e.target.reset();
    await refreshAll();
  } catch (err) {
    showBanner(err.message, 'error');
  }
});

document.getElementById('account-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  try {
    const res = await apiFetch('/accounts', { method: 'POST', body: JSON.stringify(payload) });
    closeAllModals();
    showBanner(res.message, 'success');
    e.target.reset();
    await refreshAll();
  } catch (err) {
    showBanner(err.message, 'error');
  }
});

document.getElementById('customer-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  try {
    const res = await apiFetch('/customers', { method: 'POST', body: JSON.stringify(payload) });
    closeAllModals();
    showBanner(res.message, 'success');
    e.target.reset();
    await refreshAll();
  } catch (err) {
    showBanner(err.message, 'error');
  }
});

document.getElementById('loan-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  try {
    const res = await apiFetch('/loans', { method: 'POST', body: JSON.stringify(payload) });
    closeAllModals();
    showBanner(res.message, 'success');
    await refreshAll();
  } catch (err) {
    showBanner(err.message, 'error');
  }
});

document.getElementById('repayment-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  try {
    const res = await apiFetch('/repayments', { method: 'POST', body: JSON.stringify(payload) });
    closeAllModals();
    showBanner(
      `${res.message} — Loan #${res.updated_loan.loan_id} Status: ${res.updated_loan.loan_status}, Outstanding: ${formatINR(res.updated_loan.outstanding_balance)}`,
      'success'
    );
    await refreshAll();
    await loadRepayments(payload.loan_id);
  } catch (err) {
    showBanner(err.message, 'error');
  }
});

document.getElementById('refresh-all-btn').addEventListener('click', refreshAll);

/* ============================================================================
   BOOT
   ============================================================================ */
async function refreshAll() {
  await Promise.all([loadOverview(), loadReferenceData(), loadTransactionsAndAudits()]);
}

(async function init() {
  updateLoginRoleUI('Customer');
  localStorage.removeItem(TOKEN_KEY);

  if (state.token) {
    try {
      const res = await apiFetch('/auth/me');
      state.user = res.user;
      await enterAuthenticatedApp();
      return;
    } catch {
      signOut(true);
    }
  }
})();
