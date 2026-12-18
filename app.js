/* مصاريفي — ملف واحد */
/* مصاريفي — النواة: البيانات، الحسابات، المساعدة، الراوتر */
'use strict';

const KEY = 'masareef.v1';
const VERSION = '1.0';
const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const DAYS = ['الأحد','الاتنين','التلات','الأربع','الخميس','الجمعة','السبت'];
const PALETTE = ['#10B981','#38BDF8','#F59E0B','#F43F5E','#A78BFA','#22D3EE','#FB923C','#34D399','#F472B6','#818CF8','#FBBF24','#4ADE80','#60A5FA','#E879F9'];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- data defaults ---------------- */
function defaults() {
  const w = (id, name, icon, opening) => ({ id, name, icon, opening: opening || 0 });
  const c = (id, name, icon, kind, scope) => ({ id, name, icon, kind, scope: scope || 'both' });
  return {
    v: 1,
    theme: 'dark',
    currency: 'جنيه',
    createdAt: Date.now(),
    lastBackup: null,
    wallets: [
      w('cash', 'كاش', '💵'),
      w('vf', 'فودافون كاش', '📱'),
      w('insta', 'انستاباي', '🏦'),
      w('bank', 'بنك', '🏧')
    ],
    cats: [
      c('food', 'أكل وشرب', '🍽️', 'expense'),
      c('grocery', 'بقالة', '🛒', 'expense', 'home'),
      c('home', 'مستلزمات البيت', '🧺', 'expense', 'home'),
      c('rent', 'إيجار', '🏠', 'expense', 'home'),
      c('bills', 'فواتير (كهربا/غاز/نت)', '💡', 'expense', 'home'),
      c('transport', 'مواصلات', '🚕', 'expense'),
      c('health', 'صحة ودوا', '💊', 'expense'),
      c('celia', 'سيليا', '🧸', 'expense', 'home'),
      c('clothes', 'لبس', '👕', 'expense'),
      c('fun', 'خروجات وترفيه', '🎉', 'expense', 'personal'),
      c('family', 'أهل وقرايب', '🎁', 'expense'),
      c('work', 'شغل المصنع', '🏭', 'expense', 'personal'),
      c('other', 'أخرى', '📦', 'expense'),
      c('factory', 'دخل المصنع', '🏭', 'income', 'personal'),
      c('salary', 'مرتب', '💼', 'income', 'personal'),
      c('sales', 'مبيعات', '🛍️', 'income', 'personal'),
      c('gift', 'هدية / مساعدة', '🎁', 'income', 'personal'),
      c('other_in', 'دخل تاني', '➕', 'income', 'personal')
    ],
    tx: [],
    goals: [],
    bills: [],
    budgets: {},
    viewMonth: monthKey(todayISO())
  };
}

let S = load();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const base = defaults();
      const out = Object.assign(base, d);
      out.wallets = Array.isArray(d.wallets) && d.wallets.length ? d.wallets : base.wallets;
      out.cats = Array.isArray(d.cats) && d.cats.length ? d.cats : base.cats;
      out.tx = Array.isArray(d.tx) ? d.tx : [];
      out.goals = Array.isArray(d.goals) ? d.goals : [];
      out.bills = Array.isArray(d.bills) ? d.bills : [];
      out.budgets = d.budgets && typeof d.budgets === 'object' ? d.budgets : {};
      if (out.currency === 'ج.م') out.currency = 'جنيه';
      return out;
    }
  } catch (e) { console.warn('load failed', e); }
  return defaults();
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('مش قادر أحفظ البيانات — المساحة على الجهاز ممكن تكون مليانة'); }
  }, 60);
}

/* ---------------- dates & numbers ---------------- */
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function monthKey(iso) { return String(iso).slice(0, 7); }
function thisMonth() { return monthKey(todayISO()); }
function addMonths(mk, n) {
  const [y, m] = mk.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function monthLabel(mk) {
  const [y, m] = mk.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}
function monthShort(mk) { return MONTHS[Number(mk.split('-')[1]) - 1].slice(0, 4); }
function dateLabel(iso) {
  const t = todayISO();
  if (iso === t) return 'النهاردة';
  const d = new Date(iso + 'T12:00:00');
  const y = new Date(Date.now() - 864e5);
  if (iso === `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`) return 'امبارح';
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
function num(n) { return nf.format(Math.round((Number(n) || 0) * 100) / 100); }
function money(n) { return `<bdi>${num(n)} ${S.currency}</bdi>`; }
function moneyShort(n) {
  const a = Math.abs(n);
  if (a >= 1e6) return num(n / 1e6) + ' مليون';
  if (a >= 1e4) return num(n / 1e3) + ' ألف';
  return num(n);
}
function toNum(v) {
  if (typeof v === 'number') return v;
  const s = String(v == null ? '' : v)
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[،,\s]/g, '')
    .replace(/[^\d.\-]/g, '');
  const n = parseFloat(s);
  return isFinite(n) ? n : 0;
}

/* ---------------- lookups ---------------- */
const cat = (id) => S.cats.find((c) => c.id === id) || { id: 'other', name: 'أخرى', icon: '📦', kind: 'expense', scope: 'both' };
const wal = (id) => S.wallets.find((w) => w.id === id) || S.wallets[0] || { id: 'cash', name: 'كاش', icon: '💵', opening: 0 };
const goal = (id) => S.goals.find((g) => g.id === id);
const catColor = (id) => {
  const i = S.cats.findIndex((c) => c.id === id);
  return PALETTE[(i < 0 ? 0 : i) % PALETTE.length];
};

/* ---------------- totals ---------------- */
function txOf(mk, opt) {
  opt = opt || {};
  return S.tx.filter((t) => {
    if (mk && monthKey(t.date) !== mk) return false;
    if (opt.kind && t.kind !== opt.kind) return false;
    if (opt.scope && opt.scope !== 'all' && t.scope !== opt.scope) return false;
    return true;
  });
}
function sum(arr) { return arr.reduce((a, t) => a + (Number(t.amount) || 0), 0); }
function monthStats(mk) {
  const all = txOf(mk);
  const income = sum(all.filter((t) => t.kind === 'income'));
  const expense = sum(all.filter((t) => t.kind === 'expense'));
  const saved = sum(all.filter((t) => t.kind === 'save'));
  const unsaved = sum(all.filter((t) => t.kind === 'unsave'));
  const personal = sum(all.filter((t) => t.kind === 'expense' && t.scope === 'personal'));
  const home = sum(all.filter((t) => t.kind === 'expense' && t.scope === 'home'));
  return { income, expense, saved, unsaved, left: income - expense, personal, home, count: all.length };
}
function walletBalance(w) {
  const opening = Number(w.opening) || 0;
  let b = opening;
  for (const t of S.tx) {
    if (t.kind === 'income' && t.walletId === w.id) b += t.amount;
    if (t.kind === 'expense' && t.walletId === w.id) b -= t.amount;
    if (t.kind === 'save' && t.walletId === w.id) b -= t.amount;
    if (t.kind === 'unsave' && t.walletId === w.id) b += t.amount;
    if (t.kind === 'transfer') {
      if (t.walletId === w.id) b -= t.amount;
      if (t.toWalletId === w.id) b += t.amount;
    }
  }
  return b;
}
function totalBalance() { return S.wallets.reduce((a, w) => a + walletBalance(w), 0); }
function totalSaved() { return S.goals.reduce((a, g) => a + (Number(g.saved) || 0), 0); }
function byCategory(mk, kind) {
  const map = new Map();
  for (const t of txOf(mk, { kind: kind || 'expense' })) {
    const k = t.catId || 'other';
    map.set(k, (map.get(k) || 0) + t.amount);
  }
  return Array.from(map.entries()).map(([id, v]) => ({ id, value: v, cat: cat(id) })).sort((a, b) => b.value - a.value);
}

/* ---------------- theme ---------------- */
function applyTheme() {
  document.documentElement.dataset.theme = S.theme === 'light' ? 'light' : 'dark';
  const btn = $('#btn-theme');
  if (btn) btn.textContent = S.theme === 'light' ? '☀️' : '🌙';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', S.theme === 'light' ? '#F4F6F9' : '#0B0F14');
}
function toggleTheme() {
  S.theme = S.theme === 'light' ? 'dark' : 'light';
  applyTheme(); save(); render();
}

/* ---------------- toast ---------------- */
let toastT = null;
function toast(msg) {
  const box = $('#toast');
  if (!box) return;
  box.innerHTML = `<div>${esc(msg)}</div>`;
  const el = box.firstElementChild;
  requestAnimationFrame(() => el.classList.add('on'));
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.classList.remove('on'); }, 2200);
}

/* ---------------- sheet ---------------- */
let sheetOpen = false;
function openSheet(html, onMount) {
  const root = $('#sheet-root');
  root.innerHTML = `<div class="backdrop" id="bk"></div><div class="sheet" id="sh"><div class="handle"></div>${html}</div>`;
  const bk = $('#bk'), sh = $('#sh');
  requestAnimationFrame(() => { bk.classList.add('on'); sh.classList.add('on'); });
  bk.addEventListener('click', closeSheet);
  sheetOpen = true;
  if (onMount) onMount(sh);
  return sh;
}
function updateSheet(html, onMount) {
  const sh = $('#sh');
  if (!sh) return openSheet(html, onMount);
  sh.innerHTML = '<div class="handle"></div>' + html;
  if (onMount) onMount(sh);
  return sh;
}
function closeSheet() {
  const root = $('#sheet-root');
  const bk = $('#bk'), sh = $('#sh');
  if (!sh) return;
  bk && bk.classList.remove('on');
  sh.classList.remove('on');
  sheetOpen = false;
  setTimeout(() => { root.innerHTML = ''; }, 260);
}

/* ---------------- router ---------------- */
const routes = {};
let currentRoute = '#/';
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
function render() {
  const hash = location.hash || '#/';
  currentRoute = hash;
  const path = hash.replace(/^#/, '').split('?')[0] || '/';
  const fn = routes[path] || routes['/'];
  const view = $('#view');
  view.innerHTML = '';
  const node = fn();
  if (typeof node === 'string') view.innerHTML = node;
  else if (node) view.appendChild(node);
  $$('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.go === hash || (hash === '#/' && b.dataset.go === '#/')));
  if ($('#m-next') || $('#m-prev')) bindMonthBar();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

/* ---------------- shared UI ---------------- */
function monthBar() {
  const mk = S.viewMonth || thisMonth();
  const right = '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
  const left = '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>';
  return `<div class="monthbar">
    <button id="m-prev" aria-label="الشهر اللي فات">${right}</button>
    <b>${monthLabel(mk)}</b>
    <button id="m-next" aria-label="الشهر اللي بعده">${left}</button>
  </div>`;
}
function bindMonthBar() {
  const mk = S.viewMonth || thisMonth();
  const nx = $('#m-next'), pv = $('#m-prev');
  if (nx) nx.onclick = () => { S.viewMonth = addMonths(mk, 1); save(); render(); };
  if (pv) pv.onclick = () => { S.viewMonth = addMonths(mk, -1); save(); render(); };
}
function emptyBox(icon, title, sub) {
  return `<div class="empty"><span class="i">${icon}</span><b>${esc(title)}</b>${sub ? `<div class="small" style="margin-top:4px">${esc(sub)}</div>` : ''}</div>`;
}
/* مصاريفي — الشاشات */
'use strict';

/* ---------- عناصر مشتركة ---------- */
function txRow(t) {
  const isSave = t.kind === 'save' || t.kind === 'unsave';
  const c = isSave
    ? { icon: '🎯', name: 'مدخرات' + (goal(t.goalId) ? ' — ' + goal(t.goalId).name : '') }
    : cat(t.catId);
  const sign = t.kind === 'income' || t.kind === 'unsave' ? '+' : '−';
  const cls = t.kind === 'income' ? 'inc' : t.kind === 'expense' ? 'exp' : 'sav';
  const w = wal(t.walletId);
  const sub = [isSave ? (t.kind === 'save' ? 'تحويل للمدخرات' : 'سحب من المدخرات') : w.name];
  if (!isSave && t.note) sub.unshift(t.note);
  const scopeTag = !isSave && t.kind === 'expense'
    ? `<span class="tag ${t.scope === 'home' ? 'h' : 'p'}">${t.scope === 'home' ? 'البيت' : 'شخصي'}</span>`
    : '';
  return `<div class="item" data-tx="${t.id}">
    <div class="avatar" style="border-color:${catColor(t.catId || 'other')}33;background:${catColor(t.catId || 'other')}18">${c.icon || '📦'}</div>
    <div class="t"><b>${esc(c.name)}</b><span>${esc(sub.join(' • '))}</span></div>
    ${scopeTag}
    <div class="amt ${cls}">${sign}${num(t.amount)}</div>
  </div>`;
}
function groupByDay(list) {
  const map = new Map();
  list.forEach((t) => { const k = t.date; if (!map.has(k)) map.set(k, []); map.get(k).push(t); });
  return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
}
function fmtMonth(mk) {
  if (!mk || !/^\d{4}-\d{2}$/.test(mk)) return mk || '';
  return monthLabel(mk);
}
function ring(pct, size, color, label) {
  const r = size / 2 - 5, c = size / 2, circ = 2 * Math.PI * r;
  const on = clamp(pct, 0, 100) / 100 * circ;
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}">
      <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="5"/>
      <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"
        stroke-dasharray="${on} ${circ - on}" />
    </svg><span>${label != null ? label : Math.round(pct) + '%'}</span></div>`;
}

/* ================= الرئيسية ================= */
function viewHome() {
  const mk = S.viewMonth || thisMonth();
  const st = monthStats(mk);
  const bal = totalBalance();
  const saved = totalSaved();
  const pct = st.income > 0 ? clamp((st.expense / st.income) * 100, 0, 100) : 0;
  const good = st.left >= 0;
  const dueBills = S.bills.filter((b) => b.active !== false && b.lastPaid !== mk);
  const budgetCats = Object.keys(S.budgets || {}).filter((id) => Number(S.budgets[id]) > 0);
  const cats = byCategory(mk, 'expense');
  const recent = S.tx.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.created || 0) - (a.created || 0))).slice(0, 6);
  const maxCat = cats.length ? cats[0].value : 1;

  let html = monthBar();

  html += `<div class="hero">
    <div class="lbl">فاضل من ${monthLabel(mk)}</div>
    <div class="big">${num(st.left)}<small>${esc(S.currency)}</small></div>
    <div class="pill ${good ? 'good' : 'bad'}">${good ? '✅' : '⚠️'} ${st.income > 0 ? `صرفت <bdi>${Math.round(pct)}%</bdi> من دخلك` : 'لسه مسجلتش دخل الشهر ده'}</div>
    <div class="hero-grid">
      <div class="k inc"><span>الدخل</span><b>${moneyShort(st.income)}</b></div>
      <div class="k exp"><span>المصروف</span><b>${moneyShort(st.expense)}</b></div>
      <div class="k sav"><span>ادخرت</span><b>${moneyShort(st.saved)}</b></div>
    </div>
  </div>

  <div class="quick">
    <button class="pri" data-act="add-expense"><span class="i">➖</span>مصروف</button>
    <button data-act="add-income"><span class="i">➕</span>دخل</button>
    <button data-act="add-save"><span class="i">🎯</span>مدخرات</button>
  </div>

  <div class="card" style="margin-top:14px">
    <div class="between">
      <div>
        <div class="small muted">فلوسك دلوقتي (كل المحافظ)</div>
        <div style="font-size:24px;font-weight:800;letter-spacing:-.5px">${money(bal)}</div>
      </div>
      <div style="text-align:left">
        <div class="small muted">مدخراتك</div>
        <div style="font-size:18px;font-weight:800;color:var(--gold)">${money(saved)}</div>
      </div>
    </div>
    <div class="chips" style="margin-top:10px">
      ${S.wallets.map((w) => `<span class="chip">${w.icon} ${esc(w.name)} · ${num(walletBalance(w))}</span>`).join('')}
    </div>
  </div>`;

  if (dueBills.length) {
    html += `<div class="section" style="margin-top:16px">
      <div class="section-head"><h2>فواتير وثوابت الشهر</h2><span class="more">${dueBills.length}</span></div>
      <div class="card"><div class="list">
      ${dueBills.map((b) => `<div class="item">
        <div class="avatar">${cat(b.catId).icon}</div>
        <div class="t"><b>${esc(b.name)}</b><span>يوم ${b.day} · ${esc(cat(b.catId).name)}</span></div>
        <div class="amt exp">${num(b.amount)}</div>
        <button class="chip on" data-bill="${b.id}" style="margin-inline-start:6px">سجلتها</button>
      </div>`).join('')}
      </div></div>
    </div>`;
  }

  if (budgetCats.length) {
    html += `<div class="section"><div class="section-head"><h2>ميزانية الشهر</h2><a class="more" href="#/settings">تعديل</a></div><div class="card">`;
    budgetCats.slice(0, 5).forEach((id) => {
      const b = Number(S.budgets[id]) || 0;
      const spent = cats.find((c) => c.id === id)?.value || 0;
      const p = b > 0 ? clamp((spent / b) * 100, 0, 100) : 0;
      const over = spent > b;
      const cls = over ? 'over' : p > 80 ? 'warn' : '';
      html += `<div style="padding:9px 0">
        <div class="between"><div class="small"><b>${cat(id).icon} ${esc(cat(id).name)}</b></div>
        <div class="small ${over ? 'amt exp' : 'muted'}">صرفت <bdi>${num(spent)}</bdi> من <bdi>${num(b)}</bdi></div></div>
        <div class="bar"><i class="${cls}" style="width:${over ? 100 : p}%"></i></div>
      </div>`;
    });
    html += `</div></div>`;
  }

  html += `<div class="section">
    <div class="section-head"><h2>أعلى فئات الصرف</h2><a class="more" href="#/reports">التقارير</a></div>
    <div class="card">`;
  if (!cats.length) {
    html += emptyBox('🧾', 'لسه مفيش مصاريف الشهر ده', 'ابدأ بإضافة أول مصروف من الزر الأخضر.');
  } else {
    cats.slice(0, 4).forEach((c) => {
      html += `<div style="padding:8px 0">
        <div class="between"><div class="small"><b>${c.cat.icon} ${esc(c.cat.name)}</b></div>
        <div class="small muted"><bdi>${num(c.value)}</bdi> · <bdi>${Math.round((c.value / st.expense) * 100)}%</bdi></div></div>
        <div class="bar"><i style="width:${clamp((c.value / maxCat) * 100, 3, 100)}%;background:${catColor(c.id)}"></i></div>
      </div>`;
    });
  }
  html += `</div></div>`;

  html += `<div class="section">
    <div class="section-head"><h2>آخر الحركات</h2><a class="more" href="#/tx">الكل</a></div>
    <div class="card">${recent.length ? `<div class="list">${recent.map(txRow).join('')}</div>` : emptyBox('📭', 'مفيش حركات لسه', 'أي مصروف أو دخل بتسجله هيظهر هنا.')}</div>
  </div>`;

  const node = document.createElement('div');
  node.innerHTML = html;
  node.querySelectorAll('[data-act]').forEach((b) => {
    b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'add-save') openSaveSheet();
      else openTxSheet(null, a === 'add-income' ? 'income' : 'expense');
    };
  });
  node.querySelectorAll('[data-bill]').forEach((b) => { b.onclick = () => payBill(b.dataset.bill); });
  node.querySelectorAll('[data-tx]').forEach((r) => { r.onclick = () => openTxSheet(S.tx.find((t) => t.id === r.dataset.tx)); });
  return node;
}

function payBill(id) {
  const b = S.bills.find((x) => x.id === id);
  if (!b) return;
  const mk = S.viewMonth || thisMonth();
  const [y, m] = mk.split('-').map(Number);
  const day = Math.min(b.day || 1, new Date(y, m, 0).getDate());
  const date = `${mk}-${String(day).padStart(2, '0')}`;
  S.tx.push({
    id: uid(), kind: 'expense', amount: Number(b.amount) || 0, catId: b.catId,
    walletId: b.walletId || S.wallets[0].id, date, note: b.name, scope: b.scope || 'home',
    created: Date.now()
  });
  b.lastPaid = mk;
  save(); render(); toast('اتسجلت: ' + b.name);
}

/* ================= الحركات ================= */
let txFilter = { kind: 'all', scope: 'all', q: '' };

function viewTx() {
  const mk = S.viewMonth || thisMonth();
  let list = txOf(mk);
  if (txFilter.kind !== 'all') {
    list = txFilter.kind === 'save'
      ? list.filter((t) => t.kind === 'save' || t.kind === 'unsave')
      : list.filter((t) => t.kind === txFilter.kind);
  }
  if (txFilter.scope !== 'all') list = list.filter((t) => t.scope === txFilter.scope);
  if (txFilter.q.trim()) {
    const q = txFilter.q.trim();
    list = list.filter((t) => (cat(t.catId).name + ' ' + (t.note || '') + ' ' + wal(t.walletId).name).includes(q));
  }
  list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.created || 0) - (a.created || 0)));
  const st = monthStats(mk);
  const groups = groupByDay(list);

  const node = document.createElement('div');
  node.innerHTML = `
    ${monthBar()}
    <div class="seg" id="f-kind">
      <button data-k="all" class="${txFilter.kind === 'all' ? 'on' : ''}">الكل</button>
      <button data-k="expense" class="${txFilter.kind === 'expense' ? 'on' : ''}">مصروف</button>
      <button data-k="income" class="${txFilter.kind === 'income' ? 'on' : ''}">دخل</button>
      <button data-k="save" class="${txFilter.kind === 'save' ? 'on' : ''}">مدخرات</button>
    </div>
    <div class="search"><span class="i">🔍</span><input id="q" placeholder="دوّر على حركة…" value="${esc(txFilter.q)}"></div>
    <div class="chips" id="f-scope">
      <button class="chip ${txFilter.scope === 'all' ? 'on' : ''}" data-s="all">الكل</button>
      <button class="chip ${txFilter.scope === 'personal' ? 'on' : ''}" data-s="personal">شخصي</button>
      <button class="chip ${txFilter.scope === 'home' ? 'on' : ''}" data-s="home">البيت</button>
    </div>
    <div class="card" style="margin-top:10px">
      <div class="between small">
        <span class="muted">${list.length} حركة</span>
        <span>مصروف <b class="amt exp">−${num(st.expense)}</b> · دخل <b class="amt inc">+${num(st.income)}</b></span>
      </div>
    </div>
    <div class="section" style="margin-top:12px">
      ${groups.length ? groups.map(([day, items]) => {
        const tot = items.reduce((a, t) => a + (t.kind === 'income' || t.kind === 'unsave' ? t.amount : -t.amount), 0);
        return `<div class="dayhead"><span>${dateLabel(day)}</span><span class="amt">${tot >= 0 ? '+' : '−'}${num(Math.abs(tot))}</span></div>
          <div class="card" style="padding:2px 12px"><div class="list">${items.map(txRow).join('')}</div></div>`;
      }).join('<div style="height:10px"></div>') : `<div class="card">${emptyBox('🔎', 'مفيش حركات بالفلتر ده', 'جرّب تغيّر الشهر أو الفلتر.')}</div>`}
    </div>`;

  node.querySelectorAll('#f-kind button').forEach((b) => {
    b.onclick = () => { txFilter.kind = b.dataset.k; render(); };
  });
  node.querySelectorAll('#f-scope button').forEach((b) => {
    b.onclick = () => { txFilter.scope = b.dataset.s; render(); };
  });
  const q = node.querySelector('#q');
  if (q) q.oninput = () => {
    txFilter.q = q.value;
    const pos = q.selectionStart;
    render();
    const nq = $('#q');
    if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) {} }
  };
  node.querySelectorAll('[data-tx]').forEach((r) => { r.onclick = () => openTxSheet(S.tx.find((t) => t.id === r.dataset.tx)); });
  return node;
}

/* ================= المدخرات ================= */
function viewSavings() {
  const total = totalSaved();
  const target = S.goals.reduce((a, g) => a + (Number(g.target) || 0), 0);
  const pct = target > 0 ? (total / target) * 100 : 0;

  let html = `<div class="hero" style="background:linear-gradient(150deg,#2A1F0B 0%,#3A2A0E 45%,#1B1508 100%);border-color:#4A3812">
    <div class="lbl">مدخراتك كلها</div>
    <div class="big" style="color:#FCD34D">${num(total)}<small>${esc(S.currency)}</small></div>
    <div class="pill ${pct >= 100 ? 'good' : ''}">${S.goals.length ? `من هدف <bdi>${num(target)}</bdi> · <bdi>${Math.round(pct)}%</bdi>` : 'ابدأ أول هدف ادخار'}</div>
  </div>

  <div class="section" style="margin-top:16px">
    <div class="section-head"><h2>أهدافك</h2><button class="more" id="new-goal">+ هدف جديد</button></div>
    <div class="card">`;

  if (!S.goals.length) {
    html += emptyBox('🎯', 'مفيش أهداف لسه', 'اعمل هدف زي «طوارئ» أو «مدرسة سيليا» وابدأ تحوش له.');
  } else {
    S.goals.forEach((g) => {
      const p = g.target > 0 ? clamp((g.saved / g.target) * 100, 0, 100) : 0;
      const col = g.color || '#F59E0B';
      html += `<div class="goal">
        <div class="top">
          ${ring(p, 46, col)}
          <div class="nm"><b>${esc(g.icon || '🎯')} ${esc(g.name)}</b>
            <span><bdi>${num(g.saved)}</bdi> من <bdi>${num(g.target)}</bdi>${g.deadline ? ' · ' + fmtMonth(g.deadline) : ''}</span></div>
        </div>
        <div class="acts">
          <button class="p" data-dep="${g.id}">+ حوش</button>
          <button data-wd="${g.id}">− اسحب</button>
          <button data-edit-goal="${g.id}">تعديل</button>
        </div>
      </div>`;
    });
  }
  html += `</div></div>`;

  const moves = S.tx.filter((t) => t.kind === 'save' || t.kind === 'unsave')
    .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  html += `<div class="section"><div class="section-head"><h2>آخر التحويلات</h2></div><div class="card">${
    moves.length ? `<div class="list">${moves.map(txRow).join('')}</div>` : emptyBox('📭', 'لسه مفيش تحويلات', 'أول ما تحوّل مبلغ لأي هدف هيظهر هنا.')
  }</div></div>
  <div class="card"><div class="small muted">المدخرات بتتسجل كتحويل من محفظة لمبلغ محجوز — يعني بتقل من «فلوسك دلوقتي» وتزيد في مدخراتك، ومش بتتحسب مصروف.</div></div>`;

  const node = document.createElement('div');
  node.innerHTML = html;
  node.querySelector('#new-goal').onclick = () => openGoalSheet(null);
  node.querySelectorAll('[data-dep]').forEach((b) => { b.onclick = () => openSaveSheet(b.dataset.dep); });
  node.querySelectorAll('[data-wd]').forEach((b) => { b.onclick = () => openWithdrawSheet(b.dataset.wd); });
  node.querySelectorAll('[data-edit-goal]').forEach((b) => { b.onclick = () => openGoalSheet(b.dataset.editGoal); });
  return node;
}

/* ================= التقارير ================= */
function viewReports() {
  const mk = S.viewMonth || thisMonth();
  const st = monthStats(mk);
  const prev = monthStats(addMonths(mk, -1));
  const cats = byCategory(mk, 'expense');
  const top = cats.slice(0, 6);
  const otherVal = cats.slice(6).reduce((a, c) => a + c.value, 0);
  const items = top.map((c) => ({ name: c.cat.name, value: c.value, color: catColor(c.id) }));
  if (otherVal > 0) items.push({ name: 'أخرى', value: otherVal, color: '#64748B' });
  const total = items.reduce((a, i) => a + i.value, 0);
  const diff = prev.expense > 0 ? Math.round(((st.expense - prev.expense) / prev.expense) * 100) : null;

  let html = monthBar();
  html += `<div class="card">
    <div class="between"><div><div class="small muted">مصروف الشهر</div>
      <div style="font-size:26px;font-weight:800">${money(st.expense)}</div></div>
      <div style="text-align:left" class="small ${diff == null ? 'muted' : diff > 0 ? 'amt exp' : 'amt inc'}">
        ${diff == null ? 'مفيش مقارنة' : `<bdi>${diff > 0 ? '+' : ''}${diff}%</bdi> عن الشهر اللي فات`}</div>
    </div>
    ${total ? donutSvg(items) : ''}
  </div>`;

  if (total) {
    html += `<div class="section"><div class="section-head"><h2>المصروف على إيه؟</h2></div><div class="card">
      <div class="legend">${items.map((i) => `<div class="lg"><span class="dot" style="background:${i.color}"></span>
        <span>${esc(i.name)}</span><b><bdi>${num(i.value)}</bdi> <span class="dim"><bdi>${Math.round((i.value / total) * 100)}%</bdi></span></b></div>`).join('')}</div>
    </div></div>`;
  }

  const pShare = st.expense > 0 ? (st.personal / st.expense) * 100 : 0;
  html += `<div class="section"><div class="section-head"><h2>شخصي مقابل البيت</h2></div><div class="card">
    <div class="between small"><span>شخصي · ${money(st.personal)}</span><span>البيت · ${money(st.home)}</span></div>
    <div class="spl" style="background:linear-gradient(to left, var(--gold) 0 ${100 - pShare}%, var(--blue) ${100 - pShare}% 100%)"></div>
    <div class="hint">${st.expense ? (pShare >= 50 ? 'أغلب الصرف على نفسك الشهر ده.' : 'أغلب الصرف على البيت الشهر ده.') : 'لسه مفيش مصاريف.'}</div>
  </div></div>`;

  const months = [];
  for (let i = 5; i >= 0; i--) months.push(addMonths(mk, -i));
  const vals = months.map((m) => monthStats(m).expense);
  const mx = Math.max.apply(null, vals.concat([1]));
  html += `<div class="section"><div class="section-head"><h2>آخر ٦ شهور</h2></div><div class="card">
    <div class="hbars">${months.map((m, i) => `<div class="col">
      <div class="b ${vals[i] ? '' : 'empty'}" style="height:${Math.max(3, (vals[i] / mx) * 100)}%"></div>
      <span style="font-size:9.5px">${MONTHS[Number(m.split('-')[1]) - 1]}</span></div>`).join('')}</div>
  </div></div>`;

  html += `<div class="section"><div class="section-head"><h2>تصدير</h2></div><div class="card">
    <button class="btn ghost" id="csv">⬇️ نزّل الشهر ده Excel/CSV</button>
    <div class="hint">الملف بيفتح في Excel أو Google Sheets، وفيه كل حركات ${monthLabel(mk)}.</div>
  </div></div>`;

  const node = document.createElement('div');
  node.innerHTML = html;
  const btn = node.querySelector('#csv');
  if (btn) btn.onclick = () => exportCSV(mk);
  return node;
}

function donutSvg(items) {
  const size = 168, c = size / 2, r = c - 14, circ = 2 * Math.PI * r;
  const total = items.reduce((a, i) => a + i.value, 0) || 1;
  let off = 0;
  const segs = items.map((i) => {
    const len = (i.value / total) * circ;
    const s = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${i.color}" stroke-width="18"
      stroke-dasharray="${Math.max(0, len - 2)} ${circ - Math.max(0, len - 2)}" stroke-dashoffset="${-off}"
      transform="rotate(-90 ${c} ${c})" stroke-linecap="round"/>`;
    off += len;
    return s;
  }).join('');
  return `<div class="donutwrap" style="margin-top:14px">
    <div style="position:relative;width:${size}px;height:${size}px;flex:0 0 auto">
      <svg width="${size}" height="${size}">${segs}</svg>
      <div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center">
        <div><div class="tiny muted">الإجمالي</div><div style="font-weight:800;font-size:14px">${moneyShort(total)}</div></div>
      </div>
    </div>
    <div class="legend">${items.slice(0, 5).map((i) => `<div class="lg"><span class="dot" style="background:${i.color}"></span>
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(i.name)}</span>
      <b><bdi>${Math.round((i.value / total) * 100)}%</bdi></b></div>`).join('')}</div>
  </div>`;
}

function exportCSV(mk) {
  const rows = [['التاريخ', 'النوع', 'الفئة', 'البيت/شخصي', 'المحفظة', 'المبلغ', 'ملاحظة']];
  txOf(mk).slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((t) => {
    const kind = { expense: 'مصروف', income: 'دخل', save: 'تحويل لمدخرات', unsave: 'سحب من مدخرات', transfer: 'تحويل' }[t.kind] || t.kind;
    rows.push([t.date, kind, cat(t.catId).name, t.scope === 'home' ? 'البيت' : 'شخصي', wal(t.walletId).name, t.amount, t.note || '']);
  });
  const csv = '\ufeff' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  download(`masareef-${mk}.csv`, csv, 'text/csv;charset=utf-8');
}

function download(name, content, type) {
  const blob = new Blob([content], { type: type || 'application/octet-stream' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* ================= الإعدادات ================= */
function viewSettings() {
  const expCats = S.cats.filter((c) => c.kind === 'expense');
  const incCats = S.cats.filter((c) => c.kind === 'income');
  const lastB = S.lastBackup ? new Date(S.lastBackup).toLocaleDateString('ar-EG') : 'لسه معملتش نسخة';

  const node = document.createElement('div');
  node.innerHTML = `
  <div class="section">
    <div class="card">
      <div class="kv"><span class="l">الوضع الليلي</span><button class="chip ${S.theme !== 'light' ? 'on' : ''}" id="th">${S.theme === 'light' ? 'مقفول' : 'شغال'}</button></div>
      <div class="kv"><span class="l">العملة</span><span class="v">${esc(S.currency)}</span></div>
      <div class="kv"><span class="l">عدد الحركات المسجلة</span><span class="v">${S.tx.length}</span></div>
      <div class="kv"><span class="l">آخر نسخة احتياطية</span><span class="v small">${esc(lastB)}</span></div>
    </div>
  </div>

  <div class="section">
    <div class="section-head"><h2>المحافظ</h2><button class="more" id="new-wallet">+ محفظة</button></div>
    <div class="card"><div class="list">
      ${S.wallets.map((w) => `<div class="item" data-wallet="${w.id}">
        <div class="avatar">${w.icon}</div>
        <div class="t"><b>${esc(w.name)}</b><span>رصيد أول المدة: ${num(w.opening || 0)}</span></div>
        <div class="amt">${num(walletBalance(w))}</div>
      </div>`).join('')}
    </div></div>
  </div>

  <div class="section">
    <div class="section-head"><h2>الفواتير والثوابت</h2><button class="more" id="new-bill">+ ثابت</button></div>
    <div class="card">${S.bills.length ? `<div class="list">${S.bills.map((b) => `<div class="item" data-bill-edit="${b.id}">
        <div class="avatar">${cat(b.catId).icon}</div>
        <div class="t"><b>${esc(b.name)}</b><span>كل شهر يوم ${b.day} · ${esc(cat(b.catId).name)}</span></div>
        <div class="amt exp">${num(b.amount)}</div>
      </div>`).join('')}</div>` : emptyBox('📅', 'مفيش ثوابت', 'ضيف الإيجار أو النت أو الكهربا مرة واحدة، والتطبيق يفكّرك بيها كل شهر.')}</div>
  </div>

  <div class="section">
    <div class="section-head"><h2>فئات المصروف</h2><button class="more" id="new-cat-e">+ فئة</button></div>
    <div class="card"><div class="list">
      ${expCats.map((c) => `<div class="item" data-cat="${c.id}">
        <div class="avatar">${c.icon}</div>
        <div class="t"><b>${esc(c.name)}</b><span>${S.budgets[c.id] ? 'ميزانية ' + num(S.budgets[c.id]) : (c.scope === 'home' ? 'البيت' : c.scope === 'personal' ? 'شخصي' : 'البيت وشخصي')}</span></div>
        <div class="amt">${num(byCategory(thisMonth(), 'expense').find((x) => x.id === c.id)?.value || 0)}</div>
      </div>`).join('')}
    </div></div>
  </div>

  <div class="section">
    <div class="section-head"><h2>فئات الدخل</h2><button class="more" id="new-cat-i">+ فئة</button></div>
    <div class="card"><div class="list">
      ${incCats.map((c) => `<div class="item" data-cat="${c.id}">
        <div class="avatar">${c.icon}</div>
        <div class="t"><b>${esc(c.name)}</b><span>دخل</span></div>
      </div>`).join('')}
    </div></div>
  </div>

  <div class="section">
    <div class="section-head"><h2>النسخ الاحتياطي</h2></div>
    <div class="card">
      <button class="btn ghost" id="exp-json">⬇️ نزّل نسخة احتياطية (JSON)</button>
      <div style="height:9px"></div>
      <button class="btn ghost" id="imp-json">⬆️ استرجاع من نسخة</button>
      <input type="file" id="imp-file" accept="application/json,.json" class="sr">
      <div class="hint">بياناتك كلها متخزنة على موبايلك بس — مش على أي سيرفر. خد نسخة كل فترة عشان لو مسحت بيانات المتصفح ما تضيعش.</div>
    </div>
  </div>

  <div class="section">
    <div class="card">
      <div class="kv"><span class="l">الإصدار</span><span class="v">${VERSION}</span></div>
      <div class="kv"><span class="l">إعلانات</span><span class="v">مفيش ❌</span></div>
      <div class="kv"><span class="l">بياناتك على السيرفر</span><span class="v">مفيش ❌</span></div>
    </div>
  </div>

  <div class="section">
    <button class="btn danger" id="reset">امسح كل البيانات وأبدأ من جديد</button>
  </div>
  <div style="height:14px"></div>`;

  node.querySelector('#th').onclick = toggleTheme;
  node.querySelector('#new-wallet').onclick = () => openWalletSheet(null);
  node.querySelectorAll('[data-wallet]').forEach((r) => { r.onclick = () => openWalletSheet(r.dataset.wallet); });
  node.querySelector('#new-bill').onclick = () => openBillSheet(null);
  node.querySelectorAll('[data-bill-edit]').forEach((r) => { r.onclick = () => openBillSheet(r.dataset.billEdit); });
  node.querySelector('#new-cat-e').onclick = () => openCatSheet(null, 'expense');
  node.querySelector('#new-cat-i').onclick = () => openCatSheet(null, 'income');
  node.querySelectorAll('[data-cat]').forEach((r) => { r.onclick = () => openCatSheet(r.dataset.cat); });
  node.querySelector('#exp-json').onclick = () => {
    download(`masareef-backup-${todayISO()}.json`, JSON.stringify(S, null, 1), 'application/json');
    S.lastBackup = Date.now(); save(); render(); toast('نزلت النسخة ✅');
  };
  node.querySelector('#imp-json').onclick = () => node.querySelector('#imp-file').click();
  node.querySelector('#imp-file').onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const d = JSON.parse(fr.result);
        if (!d || !Array.isArray(d.tx)) throw new Error('ملف مش صحيح');
        if (!confirm('هيتم استبدال البيانات الحالية بالنسخة دي. تكمل؟')) return;
        localStorage.setItem(KEY, JSON.stringify(d));
        location.reload();
      } catch (err) { toast('الملف مش نسخة صحيحة'); }
    };
    fr.readAsText(f);
  };
  node.querySelector('#reset').onclick = () => {
    if (!confirm('هيتم مسح كل الحركات والمدخرات والأهداف نهائي. متأكد؟')) return;
    if (!confirm('آخر تأكيد: مفيش رجوع بعد المسح. تكمل؟')) return;
    localStorage.removeItem(KEY);
    location.reload();
  };
  return node;
}

routes['/'] = viewHome;
routes['/tx'] = viewTx;
routes['/savings'] = viewSavings;
routes['/reports'] = viewReports;
routes['/settings'] = viewSettings;
/* مصاريفي — الشيتات (إضافة/تعديل) */
'use strict';

const ICONS_EXP = ['🍽️','🛒','🧺','🏠','💡','🚕','💊','🧸','👕','🎉','🎁','🏭','📦','🚬','☕','📱','🧴','🐔','🔧','📚','💍','🛠️','🧹','🚗'];
const ICONS_INC = ['🏭','💼','🛍️','🎁','➕','💰','🏦','📈','🧾'];

/* ---------- إضافة / تعديل حركة ---------- */
function openTxSheet(tx, kindDefault) {
  const editing = !!tx;
  let k = tx ? tx.kind : (kindDefault || 'expense');
  let catId = tx ? tx.catId : null;
  let walletId = tx ? tx.walletId : (S.wallets[0] || {}).id;
  let scope = tx ? tx.scope : 'home';
  let amount = tx ? String(tx.amount) : '';
  let date = tx ? tx.date : todayISO();
  let note = tx ? (tx.note || '') : '';

  let first = true;
  const render = () => {
    const cats = S.cats.filter((c) => c.kind === k);
    const html = `
      <h3>${editing ? 'تعديل الحركة' : (k === 'income' ? 'دخل جديد' : 'مصروف جديد')}</h3>
      <div class="seg kind" id="k-kind">
        <button data-k="expense" class="${k === 'expense' ? 'on' : ''}">مصروف</button>
        <button data-k="income" class="${k === 'income' ? 'on' : ''}">دخل</button>
      </div>
      <div class="field" style="margin-top:14px">
        <label>المبلغ (${esc(S.currency)})</label>
        <input class="input amount" id="amt" inputmode="decimal" placeholder="0" value="${esc(amount)}" autocomplete="off" enterkeyhint="done">
        <div class="quickamt">${[50, 100, 200, 500].map((v) => `<button data-q="${v}">+${v}</button>`).join('')}</div>
      </div>
      <div class="field">
        <label>${k === 'income' ? 'مصدر الدخل' : 'صرفت على إيه؟'}</label>
        <div class="catgrid" id="cats">
          ${cats.map((c) => `<button data-cat="${c.id}" class="${catId === c.id ? 'on' : ''}"><span class="i">${c.icon}</span>${esc(c.name.split(' ')[0])}</button>`).join('')}
        </div>
      </div>
      ${k === 'expense' ? `<div class="field">
        <label>التابع لمين؟</label>
        <div class="chips" id="scope">
          <button class="chip ${scope === 'home' ? 'on' : ''}" data-s="home">🏠 البيت</button>
          <button class="chip ${scope === 'personal' ? 'on' : ''}" data-s="personal">👤 شخصي</button>
        </div>
      </div>` : ''}
      <div class="field">
        <label>من محفظة</label>
        <div class="chips" id="wal">
          ${S.wallets.map((w) => `<button class="chip ${walletId === w.id ? 'on' : ''}" data-w="${w.id}">${w.icon} ${esc(w.name)}</button>`).join('')}
        </div>
      </div>
      <div class="row" style="gap:9px">
        <div class="field" style="flex:1">
          <label>التاريخ</label>
          <input class="input" type="date" id="date" value="${esc(date)}">
        </div>
      </div>
      <div class="field">
        <label>ملاحظة (اختياري)</label>
        <input class="input" id="note" placeholder="مثال: عشاء بره" value="${esc(note)}">
      </div>
      <div class="savebar"><button class="btn" id="ok">${editing ? 'احفظ التعديل' : 'سجّل'}</button></div>
      ${editing ? `<div class="btnrow"><button class="btn danger" id="del">امسح الحركة</button></div>` : ''}
    `;
    const sh = (first ? openSheet : updateSheet)(html, (root) => {
      const amt = root.querySelector('#amt');
      root.querySelector('#k-kind').onclick = (e) => {
        const b = e.target.closest('button[data-k]');
        if (!b) return;
        amount = amt.value; k = b.dataset.k;
        if (!S.cats.find((c) => c.id === catId && c.kind === k)) catId = null;
        if (k === 'income') scope = 'personal';
        render();
      };
      root.querySelectorAll('[data-q]').forEach((b) => {
        b.onclick = () => { amount = String(toNum(amt.value) + Number(b.dataset.q)); render(); };
      });
      root.querySelector('#cats').onclick = (e) => {
        const b = e.target.closest('button[data-cat]');
        if (!b) return;
        amount = amt.value; catId = b.dataset.cat;
        const c = cat(catId);
        if (c.scope && c.scope !== 'both') scope = c.scope;
        render();
      };
      const sc = root.querySelector('#scope');
      if (sc) sc.onclick = (e) => {
        const b = e.target.closest('button[data-s]');
        if (!b) return;
        amount = amt.value; scope = b.dataset.s; render();
      };
      root.querySelector('#wal').onclick = (e) => {
        const b = e.target.closest('button[data-w]');
        if (!b) return;
        amount = amt.value; walletId = b.dataset.w; render();
      };
      root.querySelector('#date').onchange = (e) => { date = e.target.value || todayISO(); };
      root.querySelector('#note').oninput = (e) => { note = e.target.value; };
      root.querySelector('#ok').onclick = () => {
        const val = toNum(amt.value);
        if (!(val > 0)) { toast('اكتب المبلغ الأول'); amt.focus(); return; }
        if (!catId) { toast('اختار الفئة'); return; }
        if (editing) {
          Object.assign(tx, { kind: k, amount: val, catId, walletId, date, note: note.trim(), scope });
        } else {
          S.tx.push({ id: uid(), kind: k, amount: val, catId, walletId, date, note: note.trim(), scope, created: Date.now() });
        }
        save(); closeSheet(); render();
        toast(editing ? 'اتعدلت ✅' : `اتسجلت: ${num(val)} ${S.currency}`);
      };
      const del = root.querySelector('#del');
      if (del) del.onclick = () => {
        if (!confirm('متأكد إنك عايز تمسح الحركة دي؟')) return;
        S.tx = S.tx.filter((t) => t.id !== tx.id);
        save(); closeSheet(); render(); toast('اتمسحت');
      };
      setTimeout(() => { try { amt.focus(); } catch (e) {} }, 260);
    });
    first = false;
    return sh;
  };
  render();
}

/* ---------- تحويل للمدخرات ---------- */
function openSaveSheet(goalId) {
  let gid = goalId || (S.goals[0] && S.goals[0].id) || null;
  let walletId = (S.wallets[0] || {}).id;
  let amount = '';
  openSheet(`
    <h3>تحويل للمدخرات</h3>
    ${S.goals.length ? '' : `<div class="hint" style="margin-bottom:10px">مفيش أهداف لسه — اعمل هدف الأول من تبويب «المدخرات».</div>`}
    <div class="field"><label>المبلغ</label>
      <input class="input amount" id="amt" inputmode="decimal" placeholder="0" autocomplete="off">
      <div class="quickamt">${[100, 250, 500, 1000].map((v) => `<button data-q="${v}">+${v}</button>`).join('')}</div>
    </div>
    <div class="field"><label>الهدف</label>
      <div class="chips" id="goals">${S.goals.map((g) => `<button class="chip ${gid === g.id ? 'on' : ''}" data-g="${g.id}">${g.icon || '🎯'} ${esc(g.name)}</button>`).join('')}</div>
    </div>
    <div class="field"><label>من محفظة</label>
      <div class="chips" id="wal">${S.wallets.map((w) => `<button class="chip ${walletId === w.id ? 'on' : ''}" data-w="${w.id}">${w.icon} ${esc(w.name)}</button>`).join('')}</div>
    </div>
    <div class="savebar"><button class="btn" id="ok">حوّل للمدخرات</button></div>
    <div class="hint" style="margin-top:8px">المبلغ ده هيتخصم من رصيد المحفظة وهيتضاف لمدخراتك، ومش هيتحسب مصروف.</div>
  `, (root) => {
    const amt = root.querySelector('#amt');
    root.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => { amt.value = String(toNum(amt.value) + Number(b.dataset.q)); }; });
    const gl = root.querySelector('#goals');
    if (gl) gl.onclick = (e) => {
      const b = e.target.closest('button[data-g]'); if (!b) return;
      gid = b.dataset.g;
      root.querySelectorAll('#goals .chip').forEach((c) => c.classList.toggle('on', c === b));
    };
    root.querySelector('#wal').onclick = (e) => {
      const b = e.target.closest('button[data-w]'); if (!b) return;
      walletId = b.dataset.w;
      root.querySelectorAll('#wal .chip').forEach((c) => c.classList.toggle('on', c === b));
    };
    root.querySelector('#ok').onclick = () => {
      const val = toNum(amt.value);
      if (!(val > 0)) { toast('اكتب المبلغ'); return; }
      const g = goal(gid);
      if (!g) { toast('اختار هدف'); return; }
      g.saved = (Number(g.saved) || 0) + val;
      S.tx.push({ id: uid(), kind: 'save', amount: val, catId: 'other', walletId, date: todayISO(), note: g.name, scope: 'personal', goalId: g.id, created: Date.now() });
      save(); closeSheet(); render(); toast('اتحوش ' + num(val));
    };
    setTimeout(() => { try { amt.focus(); } catch (e) {} }, 260);
  });
}

function openWithdrawSheet(goalId) {
  const g = goal(goalId);
  if (!g) return;
  let walletId = (S.wallets[0] || {}).id;
  openSheet(`
    <h3>سحب من «${esc(g.name)}»</h3>
    <div class="field"><label>المبلغ</label>
      <input class="input amount" id="amt" inputmode="decimal" placeholder="0" autocomplete="off">
      <div class="hint">المتاح في الهدف: ${num(g.saved)} ${esc(S.currency)}</div>
    </div>
    <div class="field"><label>ترجع لمحفظة</label>
      <div class="chips" id="wal">${S.wallets.map((w) => `<button class="chip ${walletId === w.id ? 'on' : ''}" data-w="${w.id}">${w.icon} ${esc(w.name)}</button>`).join('')}</div>
    </div>
    <button class="btn" id="ok">اسحب</button>
  `, (root) => {
    const amt = root.querySelector('#amt');
    root.querySelector('#wal').onclick = (e) => {
      const b = e.target.closest('button[data-w]'); if (!b) return;
      walletId = b.dataset.w;
      root.querySelectorAll('#wal .chip').forEach((c) => c.classList.toggle('on', c === b));
    };
    root.querySelector('#ok').onclick = () => {
      let val = toNum(amt.value);
      if (!(val > 0)) { toast('اكتب المبلغ'); return; }
      val = Math.min(val, Number(g.saved) || 0);
      g.saved = (Number(g.saved) || 0) - val;
      S.tx.push({ id: uid(), kind: 'unsave', amount: val, catId: 'other', walletId, date: todayISO(), note: g.name, scope: 'personal', goalId: g.id, created: Date.now() });
      save(); closeSheet(); render(); toast('اتسحب ' + num(val));
    };
    setTimeout(() => { try { amt.focus(); } catch (e) {} }, 260);
  });
}

/* ---------- هدف جديد/تعديل ---------- */
function openGoalSheet(id) {
  const g = id ? goal(id) : null;
  let icon = g ? (g.icon || '🎯') : '🎯';
  openSheet(`
    <h3>${g ? 'تعديل الهدف' : 'هدف ادخار جديد'}</h3>
    <div class="field"><label>اسم الهدف</label>
      <input class="input" id="name" placeholder="مثال: طوارئ / مدرسة سيليا / عمرة" value="${g ? esc(g.name) : ''}">
    </div>
    <div class="field"><label>المبلغ المستهدف</label>
      <input class="input" id="target" inputmode="decimal" placeholder="0" value="${g ? g.target : ''}">
    </div>
    <div class="field"><label>الشكل</label>
      <div class="chips" id="ic">${['🎯','🚨','🎓','🕋','🏠','🚗','✈️','💍','👶','💻','🏥','🎁'].map((i) => `<button class="chip ${icon === i ? 'on' : ''}" data-i="${i}">${i}</button>`).join('')}</div>
    </div>
    <div class="field"><label>تاريخ مستهدف (اختياري)</label>
      <input class="input" type="month" id="dl" value="${g && g.deadline ? g.deadline : ''}">
    </div>
    <div class="savebar"><button class="btn" id="ok">${g ? 'احفظ' : 'اعمل الهدف'}</button></div>
    ${g ? `<div class="btnrow"><button class="btn danger" id="del">امسح الهدف</button></div>` : ''}
  `, (root) => {
    root.querySelector('#ic').onclick = (e) => {
      const b = e.target.closest('button[data-i]'); if (!b) return;
      icon = b.dataset.i;
      root.querySelectorAll('#ic .chip').forEach((c) => c.classList.toggle('on', c === b));
    };
    root.querySelector('#ok').onclick = () => {
      const name = root.querySelector('#name').value.trim();
      const target = toNum(root.querySelector('#target').value);
      const deadline = root.querySelector('#dl').value || '';
      if (!name) { toast('اكتب اسم الهدف'); return; }
      if (!(target > 0)) { toast('اكتب المبلغ المستهدف'); return; }
      if (g) Object.assign(g, { name, target, icon, deadline });
      else S.goals.push({ id: uid(), name, target, saved: 0, icon, deadline, color: '#F59E0B', created: Date.now() });
      save(); closeSheet(); render(); toast('تم ✅');
    };
    const del = root.querySelector('#del');
    if (del) del.onclick = () => {
      if (!confirm('مسح الهدف؟ الحركات المرتبطة بيه هتفضل في السجل.')) return;
      S.goals = S.goals.filter((x) => x.id !== g.id);
      save(); closeSheet(); render();
    };
  });
}

/* ---------- محفظة ---------- */
function openWalletSheet(id) {
  const w = id ? S.wallets.find((x) => x.id === id) : null;
  let icon = w ? w.icon : '💵';
  openSheet(`
    <h3>${w ? 'تعديل محفظة' : 'محفظة جديدة'}</h3>
    <div class="field"><label>الاسم</label><input class="input" id="name" value="${w ? esc(w.name) : ''}" placeholder="مثال: كاش / فودافون كاش"></div>
    <div class="field"><label>الشكل</label>
      <div class="chips" id="ic">${['💵','📱','🏦','🏧','💳','🪙','🧾','👛'].map((i) => `<button class="chip ${icon === i ? 'on' : ''}" data-i="${i}">${i}</button>`).join('')}</div>
    </div>
    <div class="field"><label>رصيد أول المدة</label><input class="input" id="open" inputmode="decimal" value="${w ? (w.opening || 0) : ''}" placeholder="0"></div>
    <button class="btn" id="ok">${w ? 'احفظ' : 'أضف'}</button>
    ${w && S.wallets.length > 1 ? `<div class="btnrow"><button class="btn danger" id="del">امسح المحفظة</button></div>` : ''}
  `, (root) => {
    root.querySelector('#ic').onclick = (e) => {
      const b = e.target.closest('button[data-i]'); if (!b) return;
      icon = b.dataset.i;
      root.querySelectorAll('#ic .chip').forEach((c) => c.classList.toggle('on', c === b));
    };
    root.querySelector('#ok').onclick = () => {
      const name = root.querySelector('#name').value.trim();
      if (!name) { toast('اكتب الاسم'); return; }
      const opening = toNum(root.querySelector('#open').value);
      if (w) Object.assign(w, { name, icon, opening });
      else S.wallets.push({ id: uid(), name, icon, opening });
      save(); closeSheet(); render(); toast('تم ✅');
    };
    const del = root.querySelector('#del');
    if (del) del.onclick = () => {
      if (!confirm('مسح المحفظة؟ الحركات القديمة هتفضل موجودة بس مش هتتحسب على محفظة.')) return;
      S.wallets = S.wallets.filter((x) => x.id !== w.id);
      save(); closeSheet(); render();
    };
  });
}

/* ---------- فئة ---------- */
function openCatSheet(id, kindDefault) {
  const c = id ? S.cats.find((x) => x.id === id) : null;
  let icon = c ? c.icon : (kindDefault === 'income' ? '💰' : '📦');
  let k = c ? c.kind : (kindDefault || 'expense');
  let scope = c ? c.scope : 'both';
  openSheet(`
    <h3>${c ? 'تعديل فئة' : 'فئة جديدة'}</h3>
    <div class="field"><label>الاسم</label><input class="input" id="name" value="${c ? esc(c.name) : ''}" placeholder="مثال: مدارس / بنزين"></div>
    <div class="field"><label>النوع</label>
      <div class="seg" id="kind">
        <button data-k="expense" class="${k === 'expense' ? 'on' : ''}">مصروف</button>
        <button data-k="income" class="${k === 'income' ? 'on' : ''}">دخل</button>
      </div>
    </div>
    <div class="field"><label>الشكل</label>
      <div class="chips" id="ic">${ICONS_EXP.concat(ICONS_INC).filter((v, i, a) => a.indexOf(v) === i).map((i) => `<button class="chip ${icon === i ? 'on' : ''}" data-i="${i}">${i}</button>`).join('')}</div>
    </div>
    <div class="field" id="scopefield"><label>التابع لمين؟</label>
      <div class="chips" id="scope">
        <button class="chip ${scope === 'both' ? 'on' : ''}" data-s="both">الاتنين</button>
        <button class="chip ${scope === 'home' ? 'on' : ''}" data-s="home">البيت</button>
        <button class="chip ${scope === 'personal' ? 'on' : ''}" data-s="personal">شخصي</button>
      </div>
    </div>
    <div class="field" id="budfield"><label>ميزانية شهرية (اختياري)</label>
      <input class="input" id="budget" inputmode="decimal" value="${c && S.budgets[c.id] ? S.budgets[c.id] : ''}" placeholder="مثال: 2000">
      <div class="hint">لو حددت ميزانية، التطبيق يوريك صرفت منها قد إيه وهيفضل لك كام.</div>
    </div>
    <button class="btn" id="ok">${c ? 'احفظ' : 'أضف'}</button>
    ${c ? `<div class="btnrow"><button class="btn danger" id="del">امسح الفئة</button></div>` : ''}
  `, (root) => {
    const toggleKind = () => {
      root.querySelector('#scopefield').style.display = k === 'income' ? 'none' : '';
      root.querySelector('#budfield').style.display = k === 'income' ? 'none' : '';
    };
    toggleKind();
    root.querySelector('#kind').onclick = (e) => {
      const b = e.target.closest('button[data-k]'); if (!b) return;
      k = b.dataset.k;
      root.querySelectorAll('#kind button').forEach((x) => x.classList.toggle('on', x === b));
      toggleKind();
    };
    root.querySelector('#ic').onclick = (e) => {
      const b = e.target.closest('button[data-i]'); if (!b) return;
      icon = b.dataset.i;
      root.querySelectorAll('#ic .chip').forEach((x) => x.classList.toggle('on', x === b));
    };
    root.querySelector('#scope').onclick = (e) => {
      const b = e.target.closest('button[data-s]'); if (!b) return;
      scope = b.dataset.s;
      root.querySelectorAll('#scope .chip').forEach((x) => x.classList.toggle('on', x === b));
    };
    root.querySelector('#ok').onclick = () => {
      const name = root.querySelector('#name').value.trim();
      if (!name) { toast('اكتب الاسم'); return; }
      const budget = toNum(root.querySelector('#budget').value);
      if (c) Object.assign(c, { name, icon, kind: k, scope });
      else S.cats.push({ id: uid(), name, icon, kind: k, scope: k === 'income' ? 'personal' : scope });
      const cid = c ? c.id : S.cats[S.cats.length - 1].id;
      if (k === 'expense' && budget > 0) S.budgets[cid] = budget;
      else delete S.budgets[cid];
      save(); closeSheet(); render(); toast('تم ✅');
    };
    const del = root.querySelector('#del');
    if (del) del.onclick = () => {
      if (!confirm('مسح الفئة؟ الحركات القديمة هتفضل موجودة.')) return;
      S.cats = S.cats.filter((x) => x.id !== c.id);
      delete S.budgets[c.id];
      save(); closeSheet(); render();
    };
  });
}

/* ---------- ثابت شهري ---------- */
function openBillSheet(id) {
  const b = id ? S.bills.find((x) => x.id === id) : null;
  let catId = b ? b.catId : 'bills';
  let walletId = b ? b.walletId : (S.wallets[0] || {}).id;
  openSheet(`
    <h3>${b ? 'تعديل ثابت' : 'ثابت شهري جديد'}</h3>
    <div class="field"><label>الاسم</label><input class="input" id="name" value="${b ? esc(b.name) : ''}" placeholder="مثال: إيجار / النت / كهربا"></div>
    <div class="field"><label>المبلغ المتوقع</label><input class="input" id="amount" inputmode="decimal" value="${b ? b.amount : ''}" placeholder="0"></div>
    <div class="field"><label>الفئة</label>
      <div class="chips" id="cats">${S.cats.filter((c) => c.kind === 'expense').map((c) => `<button class="chip ${catId === c.id ? 'on' : ''}" data-c="${c.id}">${c.icon} ${esc(c.name)}</button>`).join('')}</div>
    </div>
    <div class="field"><label>يوم الاستحقاق في الشهر</label><input class="input" id="day" inputmode="numeric" value="${b ? b.day : 1}" placeholder="1"></div>
    <div class="field"><label>من محفظة</label>
      <div class="chips" id="wal">${S.wallets.map((w) => `<button class="chip ${walletId === w.id ? 'on' : ''}" data-w="${w.id}">${w.icon} ${esc(w.name)}</button>`).join('')}</div>
    </div>
    <button class="btn" id="ok">${b ? 'احفظ' : 'أضف'}</button>
    ${b ? `<div class="btnrow"><button class="btn danger" id="del">امسح</button></div>` : ''}
  `, (root) => {
    root.querySelector('#cats').onclick = (e) => {
      const el = e.target.closest('button[data-c]'); if (!el) return;
      catId = el.dataset.c;
      root.querySelectorAll('#cats .chip').forEach((x) => x.classList.toggle('on', x === el));
    };
    root.querySelector('#wal').onclick = (e) => {
      const el = e.target.closest('button[data-w]'); if (!el) return;
      walletId = el.dataset.w;
      root.querySelectorAll('#wal .chip').forEach((x) => x.classList.toggle('on', x === el));
    };
    root.querySelector('#ok').onclick = () => {
      const name = root.querySelector('#name').value.trim();
      const amount = toNum(root.querySelector('#amount').value);
      const day = clamp(Math.round(toNum(root.querySelector('#day').value) || 1), 1, 31);
      if (!name) { toast('اكتب الاسم'); return; }
      if (b) Object.assign(b, { name, amount, catId, walletId, day });
      else S.bills.push({ id: uid(), name, amount, catId, walletId, day, scope: cat(catId).scope === 'personal' ? 'personal' : 'home', active: true, lastPaid: null });
      save(); closeSheet(); render(); toast('تم ✅');
    };
    const del = root.querySelector('#del');
    if (del) del.onclick = () => {
      S.bills = S.bills.filter((x) => x.id !== b.id);
      save(); closeSheet(); render();
    };
  });
}
/* مصاريفي — التشغيل */
'use strict';

(function boot() {
  applyTheme();

  // الراوتر
  window.addEventListener('hashchange', render);
  $$('#tabbar button').forEach((b) => {
    b.onclick = () => go(b.dataset.go);
  });
  $('#btn-theme').onclick = toggleTheme;
  $('#fab').onclick = () => openTxSheet(null, 'expense');

  // أول مرة: شهر العرض = الشهر الحالي
  if (!S.viewMonth) S.viewMonth = thisMonth();
  render();

  // خدمة العمل أوفلاين
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then((r) => {
        r.addEventListener('updatefound', () => {});
      }).catch(() => {});
    });
  }

  // زر التثبيت
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const hint = document.createElement('div');
    hint.className = 'card';
    hint.style.cssText = 'margin:0 14px 10px;max-width:640px';
    hint.innerHTML = '<div class="between"><div class="small"><b>ثبّت التطبيق على موبايلك</b><div class="muted tiny">يفتح من الشاشة الرئيسية ويشتغل من غير نت</div></div><button class="chip on" id="inst">تثبيت</button></div>';
    const main = $('#view');
    main.parentNode.insertBefore(hint, main.nextSibling);
    hint.querySelector('#inst').onclick = async () => {
      hint.remove();
      if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; }
    };
  });

  // تحديث تلقائي لما يبقى فيه إصدار جديد
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((r) => r && r.update());
    }
  });
})();
