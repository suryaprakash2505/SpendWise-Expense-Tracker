const express = require('express');
const Budget = require('../models/Budget');
const validate = require('../middleware/validate');
const finance = require('../services/finance');
const { asyncHandler, HttpError } = require('../middleware/error');

const router = express.Router();

// GET /api/budgets?month=YYYY-MM  -> budgets with live spent / remaining / status
router.get('/', asyncHandler(async (req, res) => {
  const month = validate.isMonth(req.query.month) ? req.query.month : finance.currentMonth();
  const budgets = await finance.budgetProgress(req.user._id, month);
  res.json({ month, budgets, alerts: finance.budgetAlerts(budgets, finance.monthLabel(month)) });
}));

// POST creates a budget, or updates the limit if one already exists for that month + category
router.post('/', validate.budget, asyncHandler(async (req, res) => {
  const { month, category, limit } = req.clean;
  const doc = await Budget.findOneAndUpdate(
    { userId: req.user._id, month, category },
    { $set: { limit }, $setOnInsert: { userId: req.user._id, month, category } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.status(201).json(doc);
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const limit = validate.parseAmount(req.body && req.body.limit);
  if (limit === null) throw new HttpError(400, 'Budget limit must be a positive number');
  const doc = await Budget.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { limit }, { new: true, runValidators: true });
  if (!doc) throw new HttpError(404, 'Budget not found');
  res.json(doc);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const doc = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!doc) throw new HttpError(404, 'Budget not found');
  res.json({ message: 'Deleted' });
}));

module.exports = router;
