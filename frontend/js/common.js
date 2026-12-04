/* SpendWise shared helpers: API client, session, theme, app shell, toasts, modals, charts. */
(function () {
  'use strict';

  const EXPENSE_CATEGORIES = ['Food', 'Shopping', 'Transportation', 'Healthcare', 'Education', 'Entertainment', 'Bills', 'Rent', 'Travel', 'Other'];
  const INCOME_SOURCES = ['Salary', 'Freelancing', 'Business', 'Investment returns', 'Other'];
  const PAYMENT_METHODS = ['Cash', 'Credit Card', 'Debit Card', 'UPI', 'Bank Transfer', 'Net Banking', 'Wallet', 'Other'];
  const COLORS = {
    Food: '#f59e0b', Shopping: '#ec4899', Transportation: '#3b82f6', Healthcare: '#ef4444', Education: '#8b5cf6',
    Entertainment: '#14b8a6', Bills: '#64748b', Rent: '#6366f1', Travel: '#06b6d4', Other: '#a3a3a3', Overall: '#5b5bf0',
    Salary: '#10b981', Freelancing: '#3b82f6', Business: '#8b5cf6', 'Investment returns': '#f59e0b',
  };

  /* ---------- icons ---------- */
  const ICONS = {
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    down: '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>',
    up: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    bar: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    edit: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    wallet: '<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    pie: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    piggy: '<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/><path d="M2 9v1c0 1.1.9 2 2 2h1"/>',
  };
  const svg = (name, cls) => `<svg class="icon ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  /* ---------- tiny utils ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  const pad = (n) => String(n).padStart(2, '0');
  const currentMonth = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const monthLabel = (m, short) => {
    const [y, mo] = m.split('-').map(Number);
    return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString(undefined, { month: short ? 'short' : 'long', year: short ? '2-digit' : 'numeric', timeZone: 'UTC' });
  };

  /* ---------- session ---------- */
  const getToken = () => store.get('et_token');
  const getUser = () => { try { return JSON.parse(store.get('et_user') || 'null'); } catch (e) { return null; } };
  const setSession = (token, user) => { store.set('et_token', token); store.set('et_user', JSON.stringify(user)); };
  const logout = () => { store.del('et_token'); store.del('et_user'); location.href = 'login.html'; };

  const money = (n, opts) => {
    const u = getUser();
    const cur = (u && u.currency) || 'INR';
    try {
      return new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency: cur, minimumFractionDigits: 0, maximumFractionDigits: 2, ...(opts || {}) }).format(n || 0);
    } catch (e) { return String(n); }
  };
  const moneyShort = (n) => money(n, { notation: 'compact', maximumFractionDigits: 1 });

  /* ---------- API ---------- */
  async function api(path, { method = 'GET', body, params } = {}) {
    const base = window.EM_API_BASE || '/api';
    const qs = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString() : '';
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    let res;
    try {
      res = await fetch(`${base}${path}${qs ? `?${qs}` : ''}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    } catch (e) {
      throw new Error('Cannot reach the server. Check your connection and try again.');
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* empty body */ }
    if (!res.ok) {
      if (res.status === 401 && !path.startsWith('/auth/')) { logout(); }
      const err = new Error((data && data.message) || `Request failed (${res.status})`);
      err.status = res.status;
      err.details = data && data.details;
      throw err;
    }
    return data;
  }

  /* ---------- toast / modal ---------- */
  function toast(message, type) {
    let wrap = $('.toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('role', 'status'); document.body.appendChild(wrap); }
    const t = document.createElement('div');
    t.className = `toast ${type || ''}`;
    t.textContent = message;
    wrap.appendChild(t);
    setTimeout(() => t.remove(), 3800);
  }

  function modal(title, html) {
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${html}</div>`;
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(back);
    const first = back.querySelector('input, select, textarea, button');
    if (first) first.focus();
    return { el: back.firstElementChild, close };
  }

  function confirmDialog(message, okLabel) {
    return new Promise((resolve) => {
      const m = modal('Please confirm', `<p class="muted">${esc(message)}</p><div class="modal-actions"><button class="btn ghost" data-no>Cancel</button><button class="btn danger" data-yes>${esc(okLabel || 'Delete')}</button></div>`);
      m.el.querySelector('[data-no]').onclick = () => { m.close(); resolve(false); };
      m.el.querySelector('[data-yes]').onclick = () => { m.close(); resolve(true); };
    });
  }

  /* ---------- theme ---------- */
  const themeListeners = [];
  const onThemeChange = (fn) => themeListeners.push(fn);
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    store.set('et_theme', t);
    $$('[data-theme-toggle]').forEach((b) => { b.innerHTML = svg(t === 'dark' ? 'sun' : 'moon'); b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); });
    themeListeners.forEach((fn) => fn(t));
  }
  const theme = () => document.documentElement.getAttribute('data-theme') || 'light';
  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  /* ---------- charts ---------- */
  const charts = {};
  function drawChart(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    if (!window.Chart) { canvas.parentElement.innerHTML = '<p class="muted">Charts could not be loaded. Check your internet connection.</p>'; return null; }
    Chart.defaults.color = cssVar('--text-muted');
    Chart.defaults.borderColor = cssVar('--border');
    Chart.defaults.font.family = cssVar('--font');
    if (charts[canvasId]) charts[canvasId].destroy();
    config.options = Object.assign({ responsive: true, maintainAspectRatio: false }, config.options);
    charts[canvasId] = new Chart(canvas, config);
    return charts[canvasId];
  }
  const tooltipMoney = { callbacks: { label: (c) => ` ${c.dataset.label ? `${c.dataset.label}: ` : ''}${money(c.parsed.y !== undefined && c.parsed.y !== null && c.chart.config.type !== 'doughnut' ? c.parsed.y : c.parsed)}` } };

  /* ---------- app shell (pages with <body data-app>) ---------- */
  const NAV = [
    ['dashboard', 'Dashboard', 'home'], ['expenses', 'Expenses', 'down'], ['income', 'Income', 'up'],
    ['budgets', 'Budgets', 'target'], ['reports', 'Reports', 'bar'], ['ai-assistant', 'AI Assistant', 'chat'],
  ];
  const brandHtml = (href) => `<a class="brand" href="${href}"><span class="brand-mark">${svg('wallet')}</span>SpendWise</a>`;

  function buildShell(user) {
    const page = document.body.dataset.page;
    const content = document.getElementById('content');
    const app = document.createElement('div');
    app.className = 'app';
    const initials = (user.name || '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
    app.innerHTML = `
      <aside class="sidebar" id="sidebar" aria-label="Main navigation">
        ${brandHtml('dashboard.html')}
        <nav class="nav">${NAV.map(([id, label, icon]) => `<a href="${id}.html" class="${id === page ? 'active' : ''}" ${id === page ? 'aria-current="page"' : ''}>${svg(icon)}${label}</a>`).join('')}</nav>
        <div class="sidebar-foot">
          <div class="user-chip"><div class="avatar">${esc(initials)}</div><div class="meta"><b>${esc(user.name)}</b><span>${esc(user.email)}</span></div></div>
          <button class="btn ghost block" id="logout-btn">${svg('logout')} Log out</button>
        </div>
      </aside>
      <div class="overlay" id="overlay"></div>
      <div class="main">
        <header class="topbar">
          <button class="icon-btn menu-btn" id="menu-btn" aria-label="Open menu" aria-controls="sidebar">${svg('menu')}</button>
          <div class="page-title">${esc(document.body.dataset.title || '')}</div>
          <button class="icon-btn" data-theme-toggle></button>
        </header>
      </div>`;
    app.querySelector('.main').appendChild(content);
    document.body.prepend(app);
    const sidebar = $('#sidebar');
    const overlay = $('#overlay');
    const toggle = (open) => { sidebar.classList.toggle('open', open); overlay.classList.toggle('show', open); };
    $('#menu-btn').onclick = () => toggle(!sidebar.classList.contains('open'));
    overlay.onclick = () => toggle(false);
    $$('.nav a').forEach((a) => a.addEventListener('click', () => toggle(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
    $('#logout-btn').onclick = logout;
  }

  /* ---------- boot ---------- */
  const EM = {
    EXPENSE_CATEGORIES, INCOME_SOURCES, PAYMENT_METHODS, COLORS, svg, $, $$, esc, store, api, money, moneyShort,
    fmtDate, monthLabel, currentMonth, today, toast, modal, confirm: confirmDialog, getToken, getUser, setSession, logout,
    onThemeChange, theme, cssVar, drawChart, tooltipMoney, brandHtml,
    user: getUser(),
    options: (list, selected, blank) => (blank ? `<option value="">${esc(blank)}</option>` : '') + list.map((o) => `<option value="${esc(o)}" ${o === selected ? 'selected' : ''}>${esc(o)}</option>`).join(''),
    button(btn, busy, label) { btn.disabled = busy; if (label) btn.innerHTML = label; },
  };
  window.EM = EM;

  if (document.body.hasAttribute('data-app')) {
    if (!getToken() || !EM.user) { EM.user = null; location.replace('login.html'); return; }
    buildShell(EM.user);
  }
  $$('[data-icon]').forEach((el) => { el.innerHTML = svg(el.dataset.icon); });
  $$('[data-theme-toggle]').forEach((b) => { b.addEventListener('click', () => setTheme(theme() === 'dark' ? 'light' : 'dark')); });
  setTheme(theme());
})();
