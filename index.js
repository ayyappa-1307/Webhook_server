require('dotenv').config();

const express = require('express');
const logger = require('./src/utils/logger');
const webhookRouter = require('./src/routes/webhook');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Required env-var guard ───────────────────────────────────────────────────
const REQUIRED_ENV = ['PAGE_ACCESS_TOKEN', 'VERIFY_TOKEN', 'APP_SECRET', 'IG_USER_ID'];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`[STARTUP] Missing required env vars: ${missing.join(', ')}`);
  console.error('[STARTUP] Copy .env.example → .env and fill in the values.');
  process.exit(1);
}

// ─── Middleware ───────────────────────────────────────────────────────────────
// Use raw body parser for the webhook route so we can validate the HMAC
// signature before touching the content. All other routes get JSON.
app.use('/webhook', express.raw({ type: 'application/json' }));
app.use(express.json());

// Simple request logger for every inbound request
app.use((req, _res, next) => {
  logger.info(`${req.method} ${req.originalUrl}`);
  next();
});

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/webhook', webhookRouter);

// Health check — useful for verifying the server is up behind ngrok
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 catch-all
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error handler
app.use((err, _req, res, _next) => {
  logger.error('Unhandled express error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`Instagram webhook server running on port ${PORT}`);
  logger.info(`Webhook URL: http://localhost:${PORT}/webhook`);
  logger.info('Set your ngrok URL as the webhook in Meta App Dashboard');
});
