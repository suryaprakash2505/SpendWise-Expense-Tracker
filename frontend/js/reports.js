(function () {
  if (!EM.user) return;
  const { $, $$, esc, money, svg } = EM;
  const monthInput = $('#month');
  const yearSel = $('#year');
  monthInput.value = EM.currentMonth();
  const thisYear = new Date().getFullYear();
  yearSel.innerHTML = Array.from({ length: 6 }, (_, i) => thisYear - i).map((y) => `<option value="${y}">${y}</option>`).join('');

  let period = 'daily';
  let data = null;
  let csvRows = [];
  const cache = {};

  const rate = (r) => (r === null || r === undefined ? '—' : `${r}%`);
  const dayLabel = (iso) => String(Number(iso.slice(8)));
  const fmtShort = (iso) => EM.fmtDate(iso).replace(/,? \d{4}$/, '');

  function stat(label, value, sub, icon, tone) {
    return `<div class="card stat"><div class="stat-top"><span>${label}</span><span class="stat-icon ${tone}">${svg(icon)}</span></div><div class="stat-value ${tone === 'income' ? 'income-text' : tone === 'expense' ? 'expense-text' : ''}">${value}</div><div class="stat-sub">${sub}</div></div>`;
  }

  const tableHtml = (heads, rows) => `<table class="table"><thead><tr>${heads.map((h, i) => `<th class="${i ? 'num' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-label="${esc(heads[i])}" class="${i ? 'num' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  const barOpts = (stacked) => ({
    plugins: { legend: { position: 'bottom' }, tooltip: EM.tooltipMoney },
    scales: { y: { beginAtZero: true, stacked: !!stacked, ticks: { callback: (v) => EM.moneyShort(v) } }, x: { grid: { display: false } } },
  });
  const dataset = (label, values, color) => ({ label, data: values, backgroundColor: EM.cssVar(color), borderRadius: 5, maxBarThickness: 30 });

  function render() {
    if (!data) return;
    const t = data.totals;
    const isYear = period === 'yearly';
    $('#stats').innerHTML =
      stat('Income', money(t.income), isYear ? data.year : EM.monthLabel(data.month), 'up', 'income') +
      stat('Expenses', money(t.expenses), isYear ? `Avg ${money(t.avgMonthlyExpense)} / month` : `Avg ${money(t.avgDailyExpense)} / day`, 'down', 'expense') +
      stat('Savings', money(t.savings), 'Income − expenses', 'piggy', t.savings < 0 ? 'warn' : 'income') +
      stat('Savings rate', rate(t.savingsRate), t.savingsRate === null ? 'No income recorded' : t.savingsRate >= 20 ? 'Healthy' : 'Aim for 20%+', 'target', '');

    let title; let tableTitle; let heads; let rows; let chartCfg;
    if (period === 'daily') {
      title = 'Daily expenses'; tableTitle = `Daily report — ${EM.monthLabel(data.month)}`;
      const days = data.daily;
      heads = ['Date', 'Income', 'Expenses', 'Net'];
      rows = days.filter((d) => d.income || d.expense).map((d) => [fmtShort(d.date), money(d.income), money(d.expense), money(d.income - d.expense)]);
      csvRows = [heads, ...days.map((d) => [d.date, d.income, d.expense, +(d.income - d.expense).toFixed(2)])];
      chartCfg = { type: 'bar', data: { labels: days.map((d) => dayLabel(d.date)), datasets: [dataset('Expenses', days.map((d) => d.expense), '--expense')] }, options: barOpts() };
    } else if (period === 'weekly') {
      title = 'Weekly income vs expenses'; tableTitle = `Weekly report — ${EM.monthLabel(data.month)}`;
      heads = ['Week', 'Income', 'Expenses', 'Net'];
      const wk = data.weekly;
      rows = wk.map((w) => [`Week ${w.week} (${fmtShort(w.from)} – ${fmtShort(w.to)})`, money(w.income), money(w.expense), money(w.income - w.expense)]);
      csvRows = [['Week', 'From', 'To', 'Income', 'Expenses', 'Net'], ...wk.map((w) => [w.week, w.from, w.to, w.income, w.expense, +(w.income - w.expense).toFixed(2)])];
      chartCfg = { type: 'bar', data: { labels: wk.map((w) => `Week ${w.week}`), datasets: [dataset('Income', wk.map((w) => w.income), '--income'), dataset('Expenses', wk.map((w) => w.expense), '--expense')] }, options: barOpts() };
    } else if (period === 'monthly') {
      title = 'This month vs last month'; tableTitle = `Monthly comparison — ${EM.monthLabel(data.month)}`;
      const p = data.previous;
      heads = ['Measure', EM.monthLabel(data.month, true), EM.monthLabel(p.month, true), 'Change'];
      const chg = (a, b) => (b ? `${a >= b ? '+' : ''}${(((a - b) / b) * 100).toFixed(1)}%` : '—');
      const defs = [['Income', t.income, p.income], ['Expenses', t.expenses, p.expenses], ['Savings', t.savings, p.savings]];
      rows = defs.map(([n, a, b]) => [n, money(a), money(b), chg(a, b)]);
      csvRows = [heads, ...defs.map(([n, a, b]) => [n, a, b, chg(a, b)])];
      chartCfg = { type: 'bar', data: { labels: ['Income', 'Expenses', 'Savings'], datasets: [
        { label: EM.monthLabel(p.month, true), data: [p.income, p.expenses, p.savings], backgroundColor: EM.cssVar('--border'), borderRadius: 5, maxBarThickness: 40 },
        { label: EM.monthLabel(data.month, true), data: [t.income, t.expenses, t.savings], backgroundColor: EM.cssVar('--primary'), borderRadius: 5, maxBarThickness: 40 }] }, options: barOpts() };
    } else {
      title = 'Income, expenses & savings'; tableTitle = `Yearly report — ${data.year}`;
      heads = ['Month', 'Income', 'Expenses', 'Savings'];
      rows = data.months.map((m) => [EM.monthLabel(m.month), money(m.income), money(m.expense), money(m.savings)]);
      csvRows = [heads, ...data.months.map((m) => [m.month, m.income, m.expense, m.savings])];
      chartCfg = { type: 'bar', data: { labels: data.months.map((m) => EM.monthLabel(m.month, true).split(' ')[0]), datasets: [dataset('Income', data.months.map((m) => m.income), '--income'), dataset('Expenses', data.months.map((m) => m.expense), '--expense'),
        { type: 'line', label: 'Savings', data: data.months.map((m) => m.savings), borderColor: EM.cssVar('--primary'), backgroundColor: EM.cssVar('--primary'), tension: .3, pointRadius: 3 }] }, options: barOpts() };
    }
    $('#main-title').textContent = title;
    $('#table-title').textContent = tableTitle;
    $('#table').innerHTML = rows.length ? tableHtml(heads, rows) : '<div class="empty"><b>No activity</b>Nothing recorded for this period.</div>';
    EM.drawChart('main-chart', chartCfg);

    // categories
    const cats = data.categories;
    const box = $('#cat-box');
    if (!cats.length) {
      box.innerHTML = '<div class="empty"><b>No expenses</b>Category spending will appear here.</div>';
      $('#cat-table').innerHTML = '<div class="empty">No category data for this period.</div>';
    } else {
      if (!box.querySelector('canvas')) box.innerHTML = '<canvas id="cat-chart" role="img" aria-label="Spending by category chart"></canvas>';
      EM.drawChart('cat-chart', {
        type: 'doughnut',
        data: { labels: cats.map((c) => c.category), datasets: [{ data: cats.map((c) => c.total), backgroundColor: cats.map((c) => EM.COLORS[c.category] || '#888'), borderColor: EM.cssVar('--surface'), borderWidth: 2 }] },
        options: { cutout: '60%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, usePointStyle: true } }, tooltip: { callbacks: { label: (c) => ` ${c.label}: ${money(c.parsed)}` } } } },
      });
      $('#cat-table').innerHTML = tableHtml(['Category', 'Spent', 'Share', 'Transactions'], cats.map((c) => [`<span class="dot" style="background:${EM.COLORS[c.category] || '#888'}"></span> ${esc(c.category)}`, money(c.total), `${c.percent}%`, c.count]));
    }
  }

  async function load() {
    const key = period === 'yearly' ? `y${yearSel.value}` : `m${monthInput.value}`;
    try {
      if (!cache[key]) {
        cache[key] = period === 'yearly' ? await EM.api('/reports/yearly', { params: { year: yearSel.value } }) : await EM.api('/reports/monthly', { params: { month: monthInput.value } });
      }
      data = cache[key];
      render();
    } catch (e) { EM.toast(e.message, 'error'); }
  }

  function downloadCsv() {
    if (!data) return;
    const cats = [[], ['Category', 'Spent', 'Share %', 'Transactions'], ...data.categories.map((c) => [c.category, c.total, c.percent, c.count])];
    const cell = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = [...csvRows, ...cats].map((r) => r.map(cell).join(',')).join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `spendwise-${period}-${period === 'yearly' ? yearSel.value : monthInput.value}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  $('#tabs').addEventListener('click', (e) => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    period = tab.dataset.period;
    $$('.tab').forEach((t) => t.classList.toggle('active', t === tab));
    const yearly = period === 'yearly';
    $('#year-wrap').hidden = !yearly;
    monthInput.parentElement.hidden = yearly;
    load();
  });
  monthInput.addEventListener('change', () => { if (monthInput.value) load(); });
  yearSel.addEventListener('change', load);
  $('#csv-btn').addEventListener('click', downloadCsv);
  EM.onThemeChange(() => render());
  load();
})();
