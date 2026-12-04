const express = require('express');
const crypto = require('crypto');
const AIInsight = require('../models/AIInsight');
const validate = require('../middleware/validate');
const finance = require('../services/finance');
const ai = require('../services/ai');
const assistant = require('../services/assistant');
const { asyncHandler, HttpError } = require('../middleware/error');

const router = express.Router();

const moneyFormatter = (currency) => {
  const fmt = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency, maximumFractionDigits: 2 });
  return (n) => fmt.format(n);
};
const monthFrom = (body) => (validate.isMonth(body && body.month) ? body.month : finance.currentMonth());

// POST /api/ai/analyze  { month?, refresh? }
router.post('/analyze', asyncHandler(async (req, res) => {
  const month = monthFrom(req.body);
  const currency = req.user.currency;
  const snap = await finance.snapshot(req.user._id, month);
  const summary = { prediction: snap.prediction, budgetSuggestions: snap.budgetSuggestions, alerts: snap.alerts, expenseChangePercent: snap.expenseChangePercent };

  const fingerprint = crypto.createHash('sha1')
    .update(JSON.stringify([currency, snap.income, snap.expense, snap.categories, snap.budgets.map((b) => [b.category, b.limit]), snap.prev.expense]))
    .digest('hex');

  if (!(req.body && req.body.refresh)) {
    const cached = await AIInsight.findOne({ userId: req.user._id, month, fingerprint, source: 'ai' }).sort({ createdAt: -1 }).lean();
    if (cached) return res.json({ month, source: 'ai', cached: true, insights: cached.insights, ...summary });
  }

  let insights;
  let source = 'rules';
  let notice;
  if (snap.expense > 0 && ai.aiConfigured()) {
    try {
      insights = await ai.aiInsights(snap, currency);
      source = 'ai';
    } catch (err) {
      notice = 'The AI service is unavailable right now, so these insights were generated from built-in rules.';
    }
  } else if (snap.expense > 0) {
    notice = 'AI is not configured on the server; showing rule-based insights.';
  }
  if (!insights) insights = ai.ruleInsights(snap, moneyFormatter(currency));

  await AIInsight.create({ userId: req.user._id, month, fingerprint, source, insights });
  res.json({ month, source, notice, insights, ...summary });
}));

// POST /api/ai/chat  { message, month? }
router.post('/chat', asyncHandler(async (req, res) => {
  const message = req.body && typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (!message) throw new HttpError(400, 'Please type a question');
  if (message.length > 500) throw new HttpError(400, 'Question is too long (max 500 characters)');

  const snap = await finance.snapshot(req.user._id, monthFrom(req.body));
  const fmt = moneyFormatter(req.user.currency);
  const intent = assistant.detectIntent(message);
  const direct = assistant.answerFromData(intent, snap, fmt);
  if (direct) return res.json({ reply: direct, source: 'data', intent });

  // Open-ended question: ask the AI, falling back to built-in tips
  if (ai.aiConfigured()) {
    try {
      const reply = await ai.aiChat(message, snap, req.user.currency);
      return res.json({ reply, source: 'ai', intent });
    } catch (err) { /* fall through to rules */ }
  }
  if (intent === 'reduce') {
    const tips = ai.ruleInsights(snap, fmt).map((i) => `• ${i.text}`).join('\n');
    return res.json({
      reply: `Here are some ideas based on your data:\n${tips}`, source: 'rules', intent,
      notice: ai.aiConfigured() ? 'The AI service is unavailable, so I used built-in tips.' : undefined,
    });
  }
  res.json({
    reply: assistant.HELP, source: 'rules', intent,
    notice: ai.aiConfigured() ? 'The AI service is unavailable right now.' : undefined,
  });
}));

// POST /api/ai/categorize  { title, description? }
router.post('/categorize', asyncHandler(async (req, res) => {
  const b = req.body || {};
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  const description = typeof b.description === 'string' ? b.description.trim() : '';
  if (title.length < 2) throw new HttpError(400, 'Enter a description of at least 2 characters');
  if (title.length > 200 || description.length > 500) throw new HttpError(400, 'Text is too long');
  res.json(await ai.categorize(title, description));
}));

module.exports = router;
