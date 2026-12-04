const express = require('express');
const Expense = require('../models/Expense');
const Income = require('../models/Income');
const validate = require('../middleware/validate');
const f = require('../services/finance');
const { asyncHandler } = require('../middleware/error');

const router = express.Router();
const monthParam = (q) => (validate.isMonth(q.month) ? q.month : f.currentMonth());

// Dashboard data: lifetime balance, month totals, trend, categories, budgets, recent transactions
router.get('/summary', asyncHandler(async (req, res) => {
  const uid = req.user._id;
  const month = monthParam(req.query);
  const { start, end } = f.monthRange(month);
  const trendStart = f.monthRange(f.shiftMonth(month, -5)).start;

  const [lifeInc, lifeExp, inc, exp, cats, incSeries, expSeries, recentExp, recentInc] = await Promise.all([
    f.totalFor(Income, uid), f.totalFor(Expense, uid),
    f.totalFor(Income, uid, start, end), f.totalFor(Expense, uid, start, end),
    f.categoryTotals(uid, start, end),
    f.series(Income, uid, trendStart, end, '%Y-%m'), f.series(Expense, uid, trendStart, end, '%Y-%m'),
    Expense.find({ userId: uid }).sort({ date: -1, createdAt: -1 }).limit(8).lean(),
    Income.find({ userId: uid }).sort({ date: -1, createdAt: -1 }).limit(8).lean(),
  ]);
  const budgets = await f.budgetProgress(uid, month, cats, exp.total);

  const trend = [];
  for (let i = 5; i >= 0; i -= 1) {
    const m = f.shiftMonth(month, -i);
    trend.push({ month: m, income: incSeries[m] || 0, expense: expSeries[m] || 0 });
  }
  const recent = [
    ...recentExp.map((x) => ({ ...x, type: 'expense', label: x.category })),
    ...recentInc.map((x) => ({ ...x, type: 'income', label: x.source })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date) || new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  res.json({
    month,
    totals: {
      income: inc.total, expenses: exp.total, savings: f.round2(inc.total - exp.total),
      balance: f.round2(lifeInc.total - lifeExp.total),
      savingsRate: inc.total > 0 ? f.round1(((inc.total - exp.total) / inc.total) * 100) : null,
    },
    trend, categories: cats, budgets, alerts: f.budgetAlerts(budgets, f.monthLabel(month)), recent,
  });
}));

// Monthly report: daily + weekly breakdown, categories, income sources, comparison with previous month
router.get('/monthly', asyncHandler(async (req, res) => {
  const uid = req.user._id;
  const month = monthParam(req.query);
  const { start, end } = f.monthRange(month);
  const prev = f.monthRange(f.shiftMonth(month, -1));

  const [expDaily, incDaily, cats, sources, prevExp, prevInc] = await Promise.all([
    f.series(Expense, uid, start, end, '%Y-%m-%d'), f.series(Income, uid, start, end, '%Y-%m-%d'),
    f.categoryTotals(uid, start, end), f.sourceTotals(uid, start, end),
    f.totalFor(Expense, uid, prev.start, prev.end), f.totalFor(Income, uid, prev.start, prev.end),
  ]);
  const dim = f.daysInMonth(month);
  const daily = [];
  for (let d = 1; d <= dim; d += 1) {
    const key = `${month}-${f.pad(d)}`;
    daily.push({ date: key, expense: expDaily[key] || 0, income: incDaily[key] || 0 });
  }
  const weekly = [];
  daily.forEach((day, i) => {
    const w = Math.floor(i / 7);
    if (!weekly[w]) weekly[w] = { week: w + 1, from: day.date, to: day.date, expense: 0, income: 0 };
    weekly[w].to = day.date;
    weekly[w].expense = f.round2(weekly[w].expense + day.expense);
    weekly[w].income = f.round2(weekly[w].income + day.income);
  });
  const income = f.round2(daily.reduce((s, d) => s + d.income, 0));
  const expenses = f.round2(daily.reduce((s, d) => s + d.expense, 0));
  res.json({
    month,
    totals: {
      income, expenses, savings: f.round2(income - expenses),
      savingsRate: income > 0 ? f.round1(((income - expenses) / income) * 100) : null,
      avgDailyExpense: f.round2(expenses / dim),
    },
    previous: { month: f.shiftMonth(month, -1), income: prevInc.total, expenses: prevExp.total, savings: f.round2(prevInc.total - prevExp.total) },
    daily, weekly, categories: cats, sources,
  });
}));

router.get('/yearly', asyncHandler(async (req, res) => {
  const uid = req.user._id;
  const year = /^\d{4}$/.test(req.query.year || '') ? Number(req.query.year) : new Date().getUTCFullYear();
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year + 1, 0, 1));
  const [expS, incS, cats, sources] = await Promise.all([
    f.series(Expense, uid, start, end, '%Y-%m'), f.series(Income, uid, start, end, '%Y-%m'),
    f.categoryTotals(uid, start, end), f.sourceTotals(uid, start, end),
  ]);
  const months = [];
  for (let m = 1; m <= 12; m += 1) {
    const key = `${year}-${f.pad(m)}`;
    const income = incS[key] || 0;
    const expense = expS[key] || 0;
    months.push({ month: key, income, expense, savings: f.round2(income - expense) });
  }
  const income = f.round2(months.reduce((s, m) => s + m.income, 0));
  const expenses = f.round2(months.reduce((s, m) => s + m.expense, 0));
  const active = months.filter((m) => m.income || m.expense).length || 1;
  res.json({
    year,
    totals: {
      income, expenses, savings: f.round2(income - expenses),
      savingsRate: income > 0 ? f.round1(((income - expenses) / income) * 100) : null,
      avgMonthlyExpense: f.round2(expenses / active),
    },
    months, categories: cats, sources,
  });
}));

module.exports = router;
