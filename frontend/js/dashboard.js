(function () {
  if (!EM.user) return;
  const { $, esc, money, svg } = EM;
  $('#greet-name').textContent = EM.user.name.split(' ')[0];
  const monthInput = $('#month');
  monthInput.value = EM.currentMonth();
  let data = null;

  const stat = (label, value, sub, icon, tone) => `
    <div class="card stat"><div class="stat-top"><span>${label}</span><span class="stat-icon ${tone}">${svg(icon)}</span></div>
    <div class="stat-value ${tone === 'income' ? 'income-text' : tone === 'expense' ? 'expense-text' : ''}">${value}</div><div class="stat-sub">${sub}</div></div>`;

  function renderStats() {
    const t = data.totals;
    $('#stats').innerHTML =
      stat('Total income', money(t.income), `For ${EM.monthLabel(data.month)}`, 'up', 'income') +
      stat('Total expenses', money(t.expenses), `For ${EM.monthLabel(data.month)}`, 'down', 'expense') +
      stat('Available balance', money(t.balance), 'Across all time', 'wallet', '') +
      stat('Monthly savings', money(t.savings), t.savingsRate === null ? 'No income recorded' : `${t.savingsRate}% of income`, 'piggy', t.savings < 0 ? 'warn' : 'income');
  }

  function renderAlerts() {
    $('#alerts').innerHTML = data.alerts.map((a) => `<div class="alert ${a.status}">${svg('alert')}<span>${esc(a.message)}</span></div>`).join('');
  }

  function renderRecent() {
    const el = $('#recent');
    if (!data.recent.length) { el.innerHTML = '<div class="empty"><b>No transactions yet</b>Add your first expense or income to see it here.</div>'; return; }
    el.innerHTML = data.recent.map((t) => {
      const color = EM.COLORS[t.label] || '#888';
      return `<div class="tx-item"><div class="tx-ico" style="background:${color}22;color:${color}">${esc(t.label[0])}</div>
        <div class="tx-main"><b>${esc(t.title)}</b><span>${esc(t.label)} · ${EM.fmtDate(t.date)}</span></div>
        <div class="tx-amt ${t.type === 'income' ? 'income-text' : 'expense-text'}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</div></div>`;
    }).join('');
  }

  function renderBudgets() {
    const el = $('#budgets');
    if (!data.budgets.length) { el.innerHTML = '<div class="empty"><b>No budgets set</b>Create a budget to track your spending.</div>'; return; }
    el.innerHTML = data.budgets.slice(0, 5).map((b) => `
      <div class="budget-row"><div class="top"><b>${esc(b.category)}</b><span class="muted">${money(b.spent)} / ${money(b.limit)}</span></div>
      <div class="progress ${b.status}" role="progressbar" aria-valuenow="${Math.min(b.percent, 100)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.min(b.percent, 100)}%"></span></div></div>`).join('');
  }

  function renderCharts() {
    EM.drawChart('trend-chart', {
      type: 'bar',
      data: {
        labels: data.trend.map((m) => EM.monthLabel(m.month, true)),
        datasets: [
          { label: 'Income', data: data.trend.map((m) => m.income), backgroundColor: EM.cssVar('--income'), borderRadius: 6, maxBarThickness: 28 },
          { label: 'Expenses', data: data.trend.map((m) => m.expense), backgroundColor: EM.cssVar('--expense'), borderRadius: 6, maxBarThickness: 28 },
        ],
      },
      options: {
        plugins: { legend: { position: 'bottom' }, tooltip: EM.tooltipMoney },
        scales: { y: { beginAtZero: true, ticks: { callback: (v) => EM.moneyShort(v) } }, x: { grid: { display: false } } },
      },
    });
    const box = $('#cat-box');
    if (!data.categories.length) {
      if (!box.querySelector('.empty')) box.innerHTML = '<div class="empty"><b>No expenses this month</b>Your category breakdown will appear here.</div>';
      return;
    }
    if (!box.querySelector('canvas')) box.innerHTML = '<canvas id="cat-chart" role="img" aria-label="Category-wise expense pie chart"></canvas>';
    EM.drawChart('cat-chart', {
      type: 'doughnut',
      data: {
        labels: data.categories.map((c) => c.category),
        datasets: [{ data: data.categories.map((c) => c.total), backgroundColor: data.categories.map((c) => EM.COLORS[c.category] || '#888'), borderColor: EM.cssVar('--surface'), borderWidth: 2 }],
      },
      options: {
        cutout: '62%',
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, usePointStyle: true } }, tooltip: { callbacks: { label: (c) => ` ${c.label}: ${money(c.parsed)}` } } },
      },
    });
  }

  function render() { renderStats(); renderAlerts(); renderRecent(); renderBudgets(); renderCharts(); }

  async function loadInsights(refresh) {
    const box = $('#insights');
    box.innerHTML = '<div class="skeleton"></div><div class="skeleton" style="width:80%"></div><div class="skeleton" style="width:90%"></div>';
    try {
      const r = await EM.api('/ai/analyze', { method: 'POST', body: { month: monthInput.value, refresh: !!refresh } });
      const label = { tip: 'Tip', warning: 'Heads up', positive: 'Nice' };
      let html = r.insights.map((i) => `<div class="insight"><span class="badge ${i.type === 'warning' ? 'warning' : i.type === 'positive' ? 'positive' : 'primary'}">${label[i.type] || 'Tip'}</span><span>${esc(i.text)}</span></div>`).join('');
      if (r.prediction && r.prediction.projected > 0) {
        html += `<div class="insight"><span class="badge primary">Forecast</span><span>Estimated spending for ${esc(EM.monthLabel(r.month))}: <b>${money(r.prediction.projected)}</b></span></div>`;
      }
      html += `<div class="ai-tag">${svg('zap')} ${r.source === 'ai' ? 'Generated by AI from your summarised data' : 'Built-in rule-based insights'}</div>`;
      if (r.notice) html += `<div class="ai-tag">${svg('alert')} ${esc(r.notice)}</div>`;
      box.innerHTML = html;
    } catch (e) {
      box.innerHTML = `<div class="empty"><b>Insights unavailable</b>${esc(e.message)}</div>`;
    }
  }

  async function load() {
    try {
      data = await EM.api('/reports/summary', { params: { month: monthInput.value } });
      render();
    } catch (e) { EM.toast(e.message, 'error'); }
    loadInsights(false);
  }

  monthInput.addEventListener('change', () => { if (monthInput.value) load(); });
  $('#refresh-ai').addEventListener('click', () => loadInsights(true));
  EM.onThemeChange(() => { if (data) renderCharts(); });
  load();
})();
