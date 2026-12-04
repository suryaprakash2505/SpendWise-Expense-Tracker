# SpendWise – AI-Powered Online Expense Tracker

Responsive expense tracker built with HTML5, CSS3 and Vanilla JavaScript (no frontend framework), a Node.js/Express REST API, MongoDB, Chart.js and an optional AI service (OpenAI-compatible).

## Quick start

Requirements: Node.js 18+ and a running MongoDB (local or Atlas).

```bash
cd backend
npm install
cp .env.example .env        # then edit JWT_SECRET, MONGODB_URI and (optionally) AI_API_KEY
npm start
```

Open http://localhost:5000. Express serves the `frontend/` folder, so no separate frontend server is needed.

## Folder structure

```
expense-tracker/
├── frontend/
│   ├── index.html            Landing page
│   ├── login.html, register.html
│   ├── dashboard.html        Totals, charts, budgets, recent transactions, AI insights
│   ├── expenses.html, income.html   (shared js/transactions.js)
│   ├── budgets.html, reports.html, ai-assistant.html
│   ├── css/style.css         Design tokens, light/dark theme, responsive layout
│   └── js/                   common.js (API client, shell, charts), theme.js, auth.js, dashboard.js, ...
└── backend/
    ├── server.js
    ├── config/               db.js, constants.js
    ├── models/               User, Expense, Income, Budget, AIInsight
    ├── middleware/           auth (JWT), validate, error
    ├── routes/               auth, expenses, income, budgets, reports, ai
    └── services/             finance.js (all totals), ai.js, assistant.js
```

## API

| Method | Endpoint | Notes |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Returns `{ token, user }` |
| GET/POST | /api/expenses, /api/income | GET supports `search, category, paymentMethod, from, to, page, limit` |
| PUT/DELETE | /api/expenses/:id, /api/income/:id | Owner only |
| GET/POST | /api/budgets | POST upserts by month + category |
| PUT/DELETE | /api/budgets/:id | |
| GET | /api/reports/summary, /monthly, /yearly | `?month=YYYY-MM` or `?year=YYYY` |
| POST | /api/ai/analyze, /chat, /categorize | |

All routes except `/api/auth/*` require `Authorization: Bearer <token>`. Every query is filtered by the authenticated `userId`.

## AI design

- The AI key lives only in the server `.env`; the browser never sees it.
- All totals, comparisons, predictions and budget alerts are computed in `services/finance.js`. The AI only receives aggregated figures (no titles, descriptions, names or emails) and is told to use only those numbers.
- AI output is validated (JSON shape, allowed categories, length limits).
- If no key is set, or the provider fails or times out, the app falls back to built-in rule-based insights, keyword categorization and exact data-driven chat answers, and tells the user why.
- Works with any OpenAI-compatible endpoint: set `AI_API_URL`, `AI_MODEL`, `AI_API_KEY`.

## Security notes

bcrypt password hashing (via `bcryptjs`, same algorithm, no native build), JWT (HS256, 7-day expiry), Helmet with a CSP, rate limiting on auth and AI routes, request size limit, server-side validation of every body, escaped regex search, and output escaping in the UI.
