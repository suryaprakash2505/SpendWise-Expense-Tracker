const mongoose = require('mongoose');
const { INCOME_SOURCES, PAYMENT_METHODS } = require('../config/constants');

const incomeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 100 },
  amount: { type: Number, required: [true, 'Amount is required'], min: [0.01, 'Amount must be greater than 0'], max: 1e9 },
  source: { type: String, required: true, enum: { values: INCOME_SOURCES, message: 'Invalid income source' } },
  date: { type: Date, required: [true, 'Date is required'] },
  paymentMethod: { type: String, enum: { values: PAYMENT_METHODS, message: 'Invalid payment method' }, default: 'Other' },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  createdAt: { type: Date, default: Date.now },
});
incomeSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('Income', incomeSchema);
