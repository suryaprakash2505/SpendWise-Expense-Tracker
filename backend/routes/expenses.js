const Expense = require('../models/Expense');
module.exports = require('./transactions')(Expense, 'expense');
