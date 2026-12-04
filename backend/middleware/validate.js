const { HttpError } = require('./error');
const C = require('../config/constants');

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const isMonth = (s) => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

function parseDate(v) {
  if (typeof v !== 'string' || !v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getUTCFullYear();
  return y >= 2000 && y <= 2100 ? d : null;
}

function parseAmount(v, max = 1e9) {
  if (typeof v !== 'number' && typeof v !== 'string') return null;
  const n = Number(v);
  if (v === '' || !Number.isFinite(n) || n <= 0 || n > max) return null;
  return Math.round(n * 100) / 100;
}

function fail(next, errors) {
  return next(new HttpError(400, errors[0], errors));
}

// Validates + sanitizes an expense / income body into req.clean
function transaction(kind) {
  const field = kind === 'expense' ? 'category' : 'source';
  const options = kind === 'expense' ? C.EXPENSE_CATEGORIES : C.INCOME_SOURCES;
  const label = kind === 'expense' ? 'Category' : 'Income source';
  return (req, res, next) => {
    const b = req.body || {};
    const errors = [];
    const title = str(b.title);
    if (title.length < 1 || title.length > 100) errors.push('Title is required (max 100 characters)');
    const amount = parseAmount(b.amount);
    if (amount === null) errors.push('Amount must be a positive number');
    const value = str(b[field]);
    if (!options.includes(value)) errors.push(`${label} must be one of: ${options.join(', ')}`);
    const date = parseDate(b.date);
    if (!date) errors.push('A valid date is required');
    const paymentMethod = b.paymentMethod === undefined || b.paymentMethod === '' ? 'Other' : str(b.paymentMethod);
    if (!C.PAYMENT_METHODS.includes(paymentMethod)) errors.push('Invalid payment method');
    const description = str(b.description);
    if (description.length > 500) errors.push('Description is too long (max 500 characters)');
    if (errors.length) return fail(next, errors);
    req.clean = { title, amount, [field]: value, date, paymentMethod, description };
    next();
  };
}

function register(req, res, next) {
  const b = req.body || {};
  const errors = [];
  const name = str(b.name);
  const email = str(b.email).toLowerCase();
  const password = typeof b.password === 'string' ? b.password : '';
  const currency = b.currency ? str(b.currency) : 'INR';
  if (name.length < 2 || name.length > 60) errors.push('Name must be 2-60 characters');
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 120) errors.push('Please provide a valid email');
  if (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.push('Password must be 8-72 characters and include a letter and a number');
  }
  if (!C.CURRENCIES.includes(currency)) errors.push('Unsupported currency');
  if (errors.length) return fail(next, errors);
  req.clean = { name, email, password, currency };
  next();
}

function login(req, res, next) {
  const b = req.body || {};
  const email = str(b.email).toLowerCase();
  const password = typeof b.password === 'string' ? b.password : '';
  if (!email || !password) return fail(next, ['Email and password are required']);
  req.clean = { email, password };
  next();
}

function budget(req, res, next) {
  const b = req.body || {};
  const errors = [];
  const month = str(b.month);
  const category = str(b.category) || C.OVERALL;
  const limit = parseAmount(b.limit);
  if (!isMonth(month)) errors.push('Month must be in YYYY-MM format');
  if (![C.OVERALL, ...C.EXPENSE_CATEGORIES].includes(category)) errors.push('Invalid budget category');
  if (limit === null) errors.push('Budget limit must be a positive number');
  if (errors.length) return fail(next, errors);
  req.clean = { month, category, limit };
  next();
}

module.exports = { transaction, register, login, budget, parseDate, parseAmount, isMonth };
