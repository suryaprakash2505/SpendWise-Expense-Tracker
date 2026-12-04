(function () {
  if (!EM.user) return;
  const { $, esc, money, svg } = EM;
  const monthInput = $('#month');
  monthInput.value = EM.currentMonth();
  let budgets = [];

  function render() {
    const overall = budgets.find((b) => b.category === 'Overall');
    $('#overall').innerHTML = overall
      ? `<div class="card stat"><div class="stat-top"><span>Overall budget</span><span class="stat-icon">${svg('target')}</span></div><div class="stat-value">${money(overall.limit)}</div><div class="stat-sub">Monthly limit</div></div>
         <div class="card stat"><div class="stat-top"><span>Spent</span><span class="stat-icon expense">${svg('down')}</span></div><div class="stat-value expense-text">${money(overall.spent)}</div><div class="stat-sub">${overall.percent}% used</div></div>
         <div class="card stat"><div class="stat-top"><span>${overall.remaining < 0 ? 'Over budget by' : 'Remaining'}</span><span class="stat-icon ${overall.remaining < 0 ? 'warn' : 'income'}">${svg('piggy')}</span></div><div class="stat-value ${overall.remaining < 0 ? 'expense-text' : 'income-text'}">${money(Math.abs(overall.remaining))}</div><div class="stat-sub">${overall.status === 'ok' ? 'On track' : overall.status === 'warning' ? 'Approaching limit' : 'Limit exceeded'}</div></div>`
      : '';

    const list = $('#list');
    if (!budgets.length) { list.innerHTML = '<div class="empty"><b>No budgets for this month</b>Click "Set budget" to create an overall or category budget.</div>'; return; }
    list.innerHTML = budgets.map((b) => `
      <div class="budget-row" data-id="${esc(b._id)}">
        <div class="top"><span style="display:flex;gap:8px;align-items:center"><span class="dot" style="background:${EM.COLORS[b.category] || '#888'}"></span><b>${esc(b.category)}</b>
          <span class="badge ${b.status}">${b.status === 'ok' ? 'On track' : b.status === 'warning' ? 'Near limit' : 'Exceeded'}</span></span>
          <span style="display:flex;gap:6px"><button class="icon-btn" data-edit aria-label="Edit ${esc(b.category)} budget">${svg('edit')}</button><button class="icon-btn danger" data-del aria-label="Delete ${esc(b.category)} budget">${svg('trash')}</button></span></div>
        <div class="progress ${b.status}" role="progressbar" aria-valuenow="${Math.min(b.percent, 100)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.min(b.percent, 100)}%"></span></div>
        <div class="top" style="margin:8px 0 0"><span class="muted">${money(b.spent)} of ${money(b.limit)} (${b.percent}%)</span><span class="${b.remaining < 0 ? 'expense-text' : 'income-text'}"><b>${b.remaining < 0 ? `${money(-b.remaining)} over` : `${money(b.remaining)} left`}</b></span></div>
      </div>`).join('');
  }

  async function saveBudget(category, limit) {
    await EM.api('/budgets', { method: 'POST', body: { month: monthInput.value, category, limit } });
  }

  function openForm(existing) {
    const cats = ['Overall', ...EM.EXPENSE_CATEGORIES];
    const m = EM.modal(existing ? 'Edit budget' : 'Set a budget', `
      <form id="b-form" novalidate><div class="form-error" id="b-error" hidden role="alert"></div>
        <div class="form-grid">
          <div class="field"><label for="b-cat">Category</label><select id="b-cat" ${existing ? 'disabled' : ''}>${EM.options(cats, existing ? existing.category : 'Overall')}</select><div class="field-hint">"Overall" is your total monthly budget.</div></div>
          <div class="field"><label for="b-limit">Monthly limit</label><input id="b-limit" type="number" step="0.01" min="1" inputmode="decimal" required value="${existing ? existing.limit : ''}"></div>
        </div>
        <p class="field-hint" style="margin-top:10px">For ${esc(EM.monthLabel(monthInput.value))}. Setting a budget for a category that already has one updates it.</p>
        <div class="modal-actions"><button type="button" class="btn ghost" data-cancel>Cancel</button><button class="btn" type="submit" id="b-save">Save budget</button></div></form>`);
    m.el.querySelector('[data-cancel]').onclick = m.close;
    m.el.querySelector('#b-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = m.el.querySelector('#b-error');
      const limit = Number(m.el.querySelector('#b-limit').value);
      if (!Number.isFinite(limit) || limit <= 0) { err.textContent = 'Enter a limit greater than 0.'; err.hidden = false; return; }
      const btn = m.el.querySelector('#b-save');
      btn.disabled = true;
      try {
        await saveBudget(existing ? existing.category : m.el.querySelector('#b-cat').value, limit);
        m.close(); EM.toast('Budget saved', 'success'); load();
      } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
    });
  }

  async function loadSuggestions() {
    const box = $('#suggestions');
    box.innerHTML = '<div class="skeleton"></div><div class="skeleton" style="width:70%"></div>';
    try {
      const r = await EM.api('/ai/analyze', { method: 'POST', body: { month: monthInput.value } });
      const have = new Set(budgets.map((b) => b.category));
      const items = (r.budgetSuggestions || []).filter((s) => !have.has(s.category));
      if (!r.budgetSuggestions || !r.budgetSuggestions.length) { box.innerHTML = '<div class="empty"><b>Not enough history yet</b>Suggestions appear once you have spending from previous months.</div>'; return; }
      if (!items.length) { box.innerHTML = '<div class="empty"><b>All set</b>You already have budgets for your top categories.</div>'; return; }
      box.innerHTML = items.map((s) => `
        <div class="tx-item"><div class="tx-main"><b>${esc(s.category)}</b><span>Avg. ${money(s.average)} / month</span></div>
        <div class="tx-amt">${money(s.suggested)}</div><button class="btn ghost sm" data-apply="${esc(s.category)}" data-limit="${s.suggested}">Apply</button></div>`).join('');
    } catch (e) { box.innerHTML = `<div class="empty"><b>Suggestions unavailable</b>${esc(e.message)}</div>`; }
  }

  async function load() {
    try {
      const r = await EM.api('/budgets', { params: { month: monthInput.value } });
      budgets = r.budgets;
      $('#alerts').innerHTML = r.alerts.map((a) => `<div class="alert ${a.status}">${svg('alert')}<span>${esc(a.message)}</span></div>`).join('');
      render();
    } catch (e) { EM.toast(e.message, 'error'); }
    loadSuggestions();
  }

  $('#add-btn').onclick = () => openForm(null);
  monthInput.addEventListener('change', () => { if (monthInput.value) load(); });
  $('#list').addEventListener('click', async (e) => {
    const row = e.target.closest('[data-id]');
    if (!row) return;
    const b = budgets.find((x) => x._id === row.dataset.id);
    if (e.target.closest('[data-edit]')) openForm(b);
    if (e.target.closest('[data-del]') && await EM.confirm(`Delete the ${b.category} budget?`)) {
      try { await EM.api(`/budgets/${b._id}`, { method: 'DELETE' }); EM.toast('Budget deleted', 'success'); load(); } catch (ex) { EM.toast(ex.message, 'error'); }
    }
  });
  $('#suggestions').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-apply]');
    if (!btn) return;
    btn.disabled = true;
    try { await saveBudget(btn.dataset.apply, Number(btn.dataset.limit)); EM.toast('Budget applied', 'success'); load(); } catch (ex) { EM.toast(ex.message, 'error'); btn.disabled = false; }
  });
  load();
})();
