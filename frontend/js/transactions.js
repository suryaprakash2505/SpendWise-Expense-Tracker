// Shared by expenses.html and income.html (body[data-kind]).
(function () {
  if (!EM.user) return;
  const { $, esc, money, svg } = EM;
  const kind = document.body.dataset.kind;
  const isExpense = kind === 'expense';
  const apiPath = isExpense ? '/expenses' : '/income';
  const field = isExpense ? 'category' : 'source';
  const options = isExpense ? EM.EXPENSE_CATEGORIES : EM.INCOME_SOURCES;
  const noun = isExpense ? 'expense' : 'income';
  const catLabel = isExpense ? 'Category' : 'Source';
  const state = { page: 1, items: [], total: 0, pages: 1, sum: 0 };

  $('#f-category').innerHTML = EM.options(options, '', `All ${isExpense ? 'categories' : 'sources'}`);
  $('#f-payment').innerHTML = EM.options(EM.PAYMENT_METHODS, '', 'All payment methods');

  const filters = () => ({
    search: $('#f-search').value.trim(), category: $('#f-category').value, paymentMethod: $('#f-payment').value,
    from: $('#f-from').value, to: $('#f-to').value, page: state.page, limit: 15,
  });

  function renderSummary() {
    const f = filters();
    const filtered = f.search || f.category || f.paymentMethod || f.from || f.to;
    $('#summary').innerHTML = `
      <div class="card stat"><div class="stat-top"><span>${filtered ? 'Filtered total' : `Total ${noun}`}</span><span class="stat-icon ${noun}">${svg(isExpense ? 'down' : 'up')}</span></div>
      <div class="stat-value ${isExpense ? 'expense-text' : 'income-text'}">${money(state.sum)}</div><div class="stat-sub">${state.total} transaction${state.total === 1 ? '' : 's'}</div></div>`;
  }

  function renderList() {
    const el = $('#list');
    if (!state.items.length) {
      el.innerHTML = `<div class="empty"><b>No ${noun} found</b>Try changing your filters, or add a new ${noun}.</div>`;
    } else {
      el.innerHTML = `<table class="table"><thead><tr><th>Title</th><th>${catLabel}</th><th>Date</th><th>Payment</th><th class="num">Amount</th><th></th></tr></thead><tbody>
      ${state.items.map((t) => `<tr data-id="${esc(t._id)}">
        <td data-label="Title" class="title-cell"><b>${esc(t.title)}</b>${t.description ? `<span title="${esc(t.description)}">${esc(t.description)}</span>` : ''}</td>
        <td data-label="${catLabel}"><span class="badge" style="background:${(EM.COLORS[t[field]] || '#888')}22;color:${EM.COLORS[t[field]] || 'inherit'}"><span class="dot" style="background:${EM.COLORS[t[field]] || '#888'}"></span>${esc(t[field])}</span></td>
        <td data-label="Date">${EM.fmtDate(t.date)}</td>
        <td data-label="Payment">${esc(t.paymentMethod)}</td>
        <td data-label="Amount" class="num ${isExpense ? 'expense-text' : 'income-text'}"><b>${isExpense ? '−' : '+'}${money(t.amount)}</b></td>
        <td class="actions"><button class="icon-btn" data-edit aria-label="Edit ${esc(t.title)}">${svg('edit')}</button> <button class="icon-btn danger" data-del aria-label="Delete ${esc(t.title)}">${svg('trash')}</button></td></tr>`).join('')}
      </tbody></table>`;
    }
    $('#pager').innerHTML = state.pages > 1
      ? `<span class="muted">Page ${state.page} of ${state.pages}</span><div style="display:flex;gap:8px"><button class="btn ghost sm" data-prev ${state.page <= 1 ? 'disabled' : ''}>Previous</button><button class="btn ghost sm" data-next ${state.page >= state.pages ? 'disabled' : ''}>Next</button></div>`
      : '';
  }

  async function load() {
    $('#list').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    try {
      const r = await EM.api(apiPath, { params: filters() });
      Object.assign(state, { items: r.items, total: r.total, pages: r.pages, sum: r.sum, page: r.page });
      renderSummary();
      renderList();
    } catch (e) {
      $('#list').innerHTML = `<div class="empty"><b>Could not load ${noun}</b>${esc(e.message)}</div>`;
    }
  }

  function openForm(item) {
    const editing = !!item;
    const m = EM.modal(`${editing ? 'Edit' : 'Add'} ${noun}`, `
      <form id="tx-form" novalidate>
        <div class="form-error" id="tx-error" role="alert" hidden></div>
        <div class="form-grid">
          <div class="field full"><label for="t-title">Title</label><input id="t-title" name="title" maxlength="100" required placeholder="${isExpense ? 'e.g. Dinner at Barbeque Nation' : 'e.g. March salary'}" value="${esc(item ? item.title : '')}"></div>
          <div class="field"><label for="t-amount">Amount</label><input id="t-amount" name="amount" type="number" step="0.01" min="0.01" inputmode="decimal" required value="${item ? item.amount : ''}"></div>
          <div class="field"><label for="t-date">Date</label><input id="t-date" name="date" type="date" required value="${item ? item.date.slice(0, 10) : EM.today()}"></div>
          <div class="field"><label for="t-cat">${catLabel}</label>
            <div class="inline-row"><select id="t-cat" name="${field}">${EM.options(options, item ? item[field] : options[0])}</select>
            ${isExpense ? `<button type="button" class="btn ghost sm" id="suggest" title="Suggest a category with AI">${svg('zap')} Suggest</button>` : ''}</div>
            <div class="field-hint" id="suggest-hint"></div></div>
          <div class="field"><label for="t-pay">Payment method</label><select id="t-pay" name="paymentMethod">${EM.options(EM.PAYMENT_METHODS, item ? item.paymentMethod : 'UPI')}</select></div>
          <div class="field full"><label for="t-desc">Description (optional)</label><textarea id="t-desc" name="description" maxlength="500">${esc(item ? item.description : '')}</textarea></div>
        </div>
        <div class="modal-actions"><button type="button" class="btn ghost" data-cancel>Cancel</button><button type="submit" class="btn" id="tx-save">${editing ? 'Save changes' : `Add ${noun}`}</button></div>
      </form>`);
    const form = m.el.querySelector('#tx-form');
    const hint = m.el.querySelector('#suggest-hint');
    let touchedCategory = editing;
    m.el.querySelector('[data-cancel]').onclick = m.close;
    form.elements[field].addEventListener('change', () => { touchedCategory = true; });

    async function suggest(auto) {
      const title = form.elements.title.value.trim();
      if (title.length < 2) { if (!auto) hint.textContent = 'Type a title first.'; return; }
      hint.textContent = 'Thinking…';
      try {
        const r = await EM.api('/ai/categorize', { method: 'POST', body: { title, description: form.elements.description.value.trim() } });
        if (!auto || !touchedCategory) form.elements[field].value = r.category;
        hint.textContent = r.confidence === 'low' ? `No strong match, defaulting to ${r.category}.` : `Suggested: ${r.category}${r.source === 'ai' ? ' (AI)' : ''}`;
        if (r.notice) hint.textContent += ` ${r.notice}`;
      } catch (e) { hint.textContent = e.message; }
    }
    if (isExpense) {
      m.el.querySelector('#suggest').onclick = () => suggest(false);
      form.elements.title.addEventListener('blur', () => { if (!touchedCategory) suggest(true); });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = m.el.querySelector('#tx-error');
      err.hidden = true;
      const v = Object.fromEntries(new FormData(form).entries());
      const amount = Number(v.amount);
      if (!v.title.trim()) { err.textContent = 'Please enter a title.'; err.hidden = false; return; }
      if (!Number.isFinite(amount) || amount <= 0) { err.textContent = 'Enter an amount greater than 0.'; err.hidden = false; return; }
      if (!v.date) { err.textContent = 'Please choose a date.'; err.hidden = false; return; }
      const save = m.el.querySelector('#tx-save');
      save.disabled = true;
      try {
        await EM.api(editing ? `${apiPath}/${item._id}` : apiPath, { method: editing ? 'PUT' : 'POST', body: { ...v, title: v.title.trim(), amount } });
        m.close();
        EM.toast(`${editing ? 'Changes saved' : `${noun[0].toUpperCase()}${noun.slice(1)} added`}`, 'success');
        load();
      } catch (ex) { err.textContent = ex.message; err.hidden = false; save.disabled = false; }
    });
  }

  // Events
  $('#add-btn').onclick = () => openForm(null);
  $('#list').addEventListener('click', async (e) => {
    const row = e.target.closest('tr[data-id]');
    if (!row) return;
    const item = state.items.find((t) => t._id === row.dataset.id);
    if (e.target.closest('[data-edit]')) openForm(item);
    if (e.target.closest('[data-del]') && await EM.confirm(`Delete "${item.title}"? This cannot be undone.`)) {
      try { await EM.api(`${apiPath}/${item._id}`, { method: 'DELETE' }); EM.toast('Deleted', 'success'); if (state.items.length === 1 && state.page > 1) state.page -= 1; load(); } catch (ex) { EM.toast(ex.message, 'error'); }
    }
  });
  $('#pager').addEventListener('click', (e) => {
    if (e.target.closest('[data-prev]')) { state.page -= 1; load(); }
    if (e.target.closest('[data-next]')) { state.page += 1; load(); }
  });
  let timer;
  const refilter = () => { state.page = 1; load(); };
  $('#f-search').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(refilter, 300); });
  ['#f-category', '#f-payment', '#f-from', '#f-to'].forEach((s) => $(s).addEventListener('change', refilter));
  $('#f-clear').onclick = () => { ['#f-search', '#f-category', '#f-payment', '#f-from', '#f-to'].forEach((s) => { $(s).value = ''; }); refilter(); };

  load();
  if (new URLSearchParams(location.search).get('add')) openForm(null);
})();
