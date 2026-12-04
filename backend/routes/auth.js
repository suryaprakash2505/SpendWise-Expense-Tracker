const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { asyncHandler, HttpError } = require('../middleware/error');
const { CURRENCIES } = require('../config/constants');

const router = express.Router();

const sign = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, currency: u.currency });

router.post('/register', validate.register, asyncHandler(async (req, res) => {
  const { name, email, password, currency } = req.clean;
  if (await User.exists({ email })) throw new HttpError(409, 'An account with this email already exists');
  const hash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, password: hash, currency });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
}));

router.post('/login', validate.login, asyncHandler(async (req, res) => {
  const { email, password } = req.clean;
  const user = await User.findOne({ email }).select('+password');
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw new HttpError(401, 'Invalid email or password');
  res.json({ token: sign(user), user: publicUser(user) });
}));

router.get('/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

router.put('/me', auth, asyncHandler(async (req, res) => {
  const { name, currency } = req.body || {};
  if (typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 60) req.user.name = name.trim();
  if (CURRENCIES.includes(currency)) req.user.currency = currency;
  await req.user.save();
  res.json({ user: publicUser(req.user) });
}));

module.exports = router;
