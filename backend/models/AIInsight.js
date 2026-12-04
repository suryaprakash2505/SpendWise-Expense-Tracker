const mongoose = require('mongoose');

const aiInsightSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  month: { type: String, required: true },
  // Hash of the figures the insights were based on; reused while data is unchanged
  fingerprint: { type: String, required: true },
  source: { type: String, enum: ['ai', 'rules'], required: true },
  insights: [{ _id: false, type: { type: String, enum: ['tip', 'warning', 'positive'] }, text: { type: String, maxlength: 400 } }],
  createdAt: { type: Date, default: Date.now },
});
aiInsightSchema.index({ userId: 1, month: 1, fingerprint: 1 });

module.exports = mongoose.model('AIInsight', aiInsightSchema);
