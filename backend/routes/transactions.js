const express = require('express');
const { asyncHandler, HttpError } = require('../middleware/error');
const validate = require('../middleware/validate');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Shared CRUD router for expenses and income. Every query is scoped to req.user._id.
module.exports = function transactionRouter(Model, kind) {
  const router = express.Router();
  const field = kind === 'expense' ? 'category' : 'source';
  const check = validate.transaction(kind);
  const notFound = () => new HttpError(404, `${kind === 'expense' ? 'Expense' : 'Income'} not found`);

  router.get('/', asyncHandler(async (req, res) => {
    const q = req.query;
    const filter = { userId: req.user._id };
    const search = typeof q.search === 'string' ? q.search.trim().slice(0, 100) : '';
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: rx }, { description: rx }];
    }
    const cat = typeof q.category === 'string' ? q.category : '';
    if (cat) filter[field] = cat;
    if (typeof q.paymentMethod === 'string' && q.paymentMethod) filter.paymentMethod = q.paymentMethod;
    const from = validate.parseDate(q.from);
    const to = validate.parseDate(q.to);
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) {
        const next = new Date(to);
        next.setUTCDate(next.getUTCDate() + 1);
        filter.date.$lt = next;
      }
    }
    const page = Math.max(1, parseInt(q.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(q.limit, 10) || 20));

    const [items, total, agg] = await Promise.all([
      Model.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Model.countDocuments(filter),
      Model.aggregate([{ $match: filter }, { $group: { _id: null, sum: { $sum: '$amount' } } }]),
    ]);
    res.json({
      items, total, page, pages: Math.max(1, Math.ceil(total / limit)),
      sum: agg[0] ? Math.round(agg[0].sum * 100) / 100 : 0,
    });
  }));

  router.post('/', check, asyncHandler(async (req, res) => {
    const doc = await Model.create({ userId: req.user._id, ...req.clean });
    res.status(201).json(doc);
  }));

  router.put('/:id', check, asyncHandler(async (req, res) => {
    const doc = await Model.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, req.clean, { new: true, runValidators: true });
    if (!doc) throw notFound();
    res.json(doc);
  }));

  router.delete('/:id', asyncHandler(async (req, res) => {
    const doc = await Model.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!doc) throw notFound();
    res.json({ message: 'Deleted' });
  }));

  return router;
};
