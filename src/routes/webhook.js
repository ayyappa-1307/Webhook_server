const express = require('express');
const router = express.Router();

const { validateSignature } = require('../middleware/validateSignature');
const { parseWebhookEvent } = require('../handlers/eventParser');
const logger = require('../utils/logger');

// ─── GET /webhook ────────────────────────────────────────────────────────────
// Meta calls this once during webhook setup to verify ownership.
// We check the verify_token matches ours, then echo back hub.challenge.
router.get('/', (req, res) => {
  const mode      = req.query['hub.mode'];
  const token     = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  logger.info(`Webhook verification request — mode: ${mode}`);

  if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
    logger.info('Webhook verified successfully');
    return res.status(200).send(challenge);
  }

  logger.warn('Webhook verification failed — token mismatch or wrong mode');
  return res.status(403).json({ error: 'Verification failed' });
});

// ─── POST /webhook ───────────────────────────────────────────────────────────
// All live events arrive here. Middleware validates the HMAC signature first.
// express.raw() is applied at app level for this route so we get the raw buffer
// needed for signature verification before JSON parsing.
router.post(
  '/',
  validateSignature,
  async (req, res) => {
    // After signature validation, parse the raw Buffer into JSON
    let body;
    try {
      body = JSON.parse(req.body.toString('utf8'));
    } catch {
      logger.error('Failed to parse request body as JSON');
      return res.status(400).json({ error: 'Invalid JSON' });
    }

    logger.payload('Incoming webhook', body);

    // Respond 200 immediately — Meta retries if it doesn't get a fast 200.
    // All processing happens asynchronously after this point.
    res.status(200).json({ status: 'EVENT_RECEIVED' });

    // Process events async (non-blocking — errors are caught internally)
    parseWebhookEvent(body).catch((err) => {
      logger.error('Unhandled error in event processing:', err.message);
    });
  }
);

module.exports = router;
