require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const auth = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/error');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET must be set (16+ characters). Copy .env.example to .env and edit it.');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
}));
if (process.env.CLIENT_ORIGIN) app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json({ limit: '10kb' }));

const limiter = (windowMs, max) => rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many requests. Please slow down.' } });

app.use('/api/auth', limiter(15 * 60 * 1000, 40), require('./routes/auth'));
app.use('/api/expenses', auth, require('./routes/expenses'));
app.use('/api/income', auth, require('./routes/income'));
app.use('/api/budgets', auth, require('./routes/budgets'));
app.use('/api/reports', auth, require('./routes/reports'));
app.use('/api/ai', auth, limiter(60 * 1000, 30), require('./routes/ai'));
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', notFound);

// Frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.use(errorHandler);

const port = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(port, () => console.log(`SpendWise running at http://localhost:${port}`)))
  .catch((err) => {
    console.error('Failed to start:', err.message);
    process.exit(1);
  });
