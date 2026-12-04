const mongoose = require('mongoose');
const { EXPENSE_CATEGORIES, OVERALL } = require('../config/constants');

const budgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  month: { type: String, required: true, match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be YYYY-MM'] },
  // "Overall" is the total monthly budget; otherwise a category budget
  category: { type: String, required: true, enum: { values: [OVERALL, ...EXPENSE_CATEGORIES], message: 'Invalid budget category' } },
  limit: { type: Number, required: [true, 'Budget limit is required'], min: [1, 'Budget must be at least 1'], max: 1e9 },
  createdAt: { type: Date, default: Date.now },
});
budgetSchema.index({ userId: 1, month: 1, category: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
