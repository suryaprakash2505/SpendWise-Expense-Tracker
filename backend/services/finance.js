// All financial totals are computed here (never by the AI).
const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const Income = require('../models/Income');
const Budget = require('../models/Budget');
const { OVERALL } = require('../config/constants');

const oid = (id) => new mongoose.Types.ObjectId(String(id));
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const round1 = (n) => Math.round((n + Number.EPSILON) * 10) / 10;
const pad = (n) => String(n).padStart(2, '0');

const currentMonth = () => {
  const d = new Date();
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
};
const monthRange = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return { start: new Date(Date.UTC(y, mo - 1, 1)), end: new Date(Date.UTC(y, mo, 1)) };
};
const shiftMonth = (m, delta) => {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
};
const daysInMonth = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return new Date(Date.UTC(y, mo, 0)).getUTCDate();
};
const monthLabel = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
};

const matchFor = (userId, start, end) => {
  const m = { userId: oid(userId) };
  if (start || end) {
    m.date = {};
    if (start) m.date.$gte = start;
    if (end) m.date.$lt = end;
  }
  return m;
};

async function totalFor(Model, userId, start, end) {
  const r = await Model.aggregate([
    { $match: matchFor(userId, start, end) },
    { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  return { total: round2(r[0] ? r[0].total : 0), count: r[0] ? r[0].count : 0 };
}

async function groupTotals(Model, field, userId, start, end) {
  const r = await Model.aggregate([
    { $match: matchFor(userId, start, end) },
    { $group: { _id: `$${field}`, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);
  return r.map((x) => ({ name: x._id, total: round2(x.total), count: x.count }));
}

const withPercent = (list, total) =>
  list.map((x) => ({ ...x, percent: total > 0 ? round1((x.total / total) * 100) : 0 }));

const categoryTotals = async (userId, start, end) => {
  const list = await groupTotals(Expense, 'category', userId, start, end);
  const total = list.reduce((s, x) => s + x.total, 0);
  return withPercent(list.map((x) => ({ category: x.name, total: x.total, count: x.count })), total);
};

const sourceTotals = async (userId, start, end) => {
  const list = await groupTotals(Income, 'source', userId, start, end);
  const total = list.reduce((s, x) => s + x.total, 0);
  return withPercent(list.map((x) => ({ source: x.name, total: x.total, count: x.count })), total);
};

// Returns { 'YYYY-MM' | 'YYYY-MM-DD': total }
async function series(Model, userId, start, end, format) {
  const r = await Model.aggregate([
    { $match: matchFor(userId, start, end) },
    { $group: { _id: { $dateToString: { format, date: '$date' } }, total: { $sum: '$amount' } } },
  ]);
  const out = {};
  r.forEach((x) => { out[x._id] = round2(x.total); });
  return out;
}

async function budgetProgress(userId, month, cats, expenseTotal) {
  const { start, end } = monthRange(month);
  const [budgets, catList] = await Promise.all([
    Budget.find({ userId, month }).lean(),
    cats || categoryTotals(userId, start, end),
  ]);
  const spentBy = {};
  catList.forEach((c) => { spentBy[c.category] = c.total; });
  const totalSpent = expenseTotal !== undefined ? expenseTotal : catList.reduce((s, c) => s + c.total, 0);
  return budgets
    .map((b) => {
      const spent = round2(b.category === OVERALL ? totalSpent : spentBy[b.category] || 0);
      const percent = round1((spent / b.limit) * 100);
      return {
        _id: b._id, month: b.month, category: b.category, limit: b.limit, spent,
        remaining: round2(b.limit - spent), percent,
        status: percent >= 100 ? 'exceeded' : percent >= 80 ? 'warning' : 'ok',
      };
    })
    .sort((a, b) => (a.category === OVERALL ? -1 : b.category === OVERALL ? 1 : b.percent - a.percent));
}

const budgetAlerts = (budgets, monthName) =>
  budgets
    .filter((b) => b.status !== 'ok')
    .map((b) => ({
      category: b.category, status: b.status, percent: b.percent, limit: b.limit, spent: b.spent,
      message:
        b.status === 'exceeded'
          ? `${b.category === OVERALL ? 'Your overall budget' : `Your ${b.category} budget`} for ${monthName} has been exceeded (${b.percent}% used).`
          : `You've used ${b.percent}% of your ${b.category === OVERALL ? 'overall' : b.category} budget for ${monthName}.`,
    }));

// Everything the dashboard, AI analysis and chatbot need for one month
async function snapshot(userId, month) {
  const { start, end } = monthRange(month);
  const prev = shiftMonth(month, -1);
  const prevR = monthRange(prev);
  const hist3 = monthRange(shiftMonth(month, -3));

  const [inc, exp, cats, prevExp, prevInc, prevCats, histCats, histSeries] = await Promise.all([
    totalFor(Income, userId, start, end),
    totalFor(Expense, userId, start, end),
    categoryTotals(userId, start, end),
    totalFor(Expense, userId, prevR.start, prevR.end),
    totalFor(Income, userId, prevR.start, prevR.end),
    categoryTotals(userId, prevR.start, prevR.end),
    categoryTotals(userId, hist3.start, start),
    series(Expense, userId, hist3.start, start, '%Y-%m'),
  ]);
  const budgets = await budgetProgress(userId, month, cats, exp.total);

  const monthsWithData = Object.values(histSeries).filter((v) => v > 0).length;
  const avg3 = monthsWithData ? round2(Object.values(histSeries).reduce((s, v) => s + v, 0) / monthsWithData) : 0;

  // Expense prediction: blend current pace with historical average
  const now = currentMonth();
  const dim = daysInMonth(month);
  let projected;
  let method;
  if (month < now) {
    projected = exp.total; method = 'actual';
  } else if (month > now) {
    projected = avg3; method = 'history';
  } else {
    const elapsed = Math.max(1, Math.min(new Date().getUTCDate(), dim));
    const pace = (exp.total / elapsed) * dim;
    if (avg3 > 0) {
      const w = elapsed / dim;
      projected = w * pace + (1 - w) * avg3;
      method = 'pace+history';
    } else {
      projected = pace; method = 'pace';
    }
    projected = Math.max(projected, exp.total);
  }
  projected = round2(projected);

  const savings = round2(inc.total - exp.total);
  const monthsDivisor = monthsWithData || 1;
  const budgetSuggestions = histCats.slice(0, 8).map((c) => {
    const avg = c.total / monthsDivisor;
    return { category: c.category, average: round2(avg), suggested: Math.max(10, Math.ceil((avg * 1.05) / 10) * 10) };
  });

  return {
    month, monthName: monthLabel(month), prevMonth: prev, prevMonthName: monthLabel(prev),
    income: inc.total, expense: exp.total, expenseCount: exp.count, incomeCount: inc.count,
    savings, savingsRate: inc.total > 0 ? round1((savings / inc.total) * 100) : null,
    categories: cats, topCategory: cats[0] || null,
    prev: { income: prevInc.total, expense: prevExp.total, categories: prevCats },
    expenseChangePercent: prevExp.total > 0 ? round1(((exp.total - prevExp.total) / prevExp.total) * 100) : null,
    prediction: { projected, average3Months: avg3, method },
    budgets, alerts: budgetAlerts(budgets, monthLabel(month)), budgetSuggestions,
  };
}

module.exports = {
  oid, round2, round1, pad, currentMonth, monthRange, shiftMonth, daysInMonth, monthLabel,
  totalFor, categoryTotals, sourceTotals, series, budgetProgress, budgetAlerts, snapshot,
};
