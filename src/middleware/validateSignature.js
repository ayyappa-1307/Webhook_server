const crypto = require('crypto');
const logger = require('../utils/logger');

// Validates the X-Hub-Signature-256 header that Meta attaches to every POST.
// Meta computes: HMAC-SHA256(rawBody, APP_SECRET) and sends it as "sha256=<hex>".
// We must verify this BEFORE parsing the body — which is why express.raw() is used
// on the webhook route instead of express.json().
function validateSignature(req, res, next) {
  const signature = req.headers['x-hub-signature-256'];

  if (!signature) {
    logger.warn('Missing X-Hub-Signature-256 header — request rejected');
    return res.status(401).json({ error: 'Missing signature header' });
  }

  const appSecret = process.env.APP_SECRET;
  if (!appSecret) {
    logger.error('APP_SECRET is not set — cannot validate signature');
    return res.status(500).json({ error: 'Server misconfiguration' });
  }

  // req.body is the raw Buffer because we use express.raw() on this route
  const expectedHash =
    'sha256=' +
    crypto.createHmac('sha256', appSecret).update(req.body).digest('hex');

  // Use timingSafeEqual to prevent timing attacks
  const sigBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedHash);

  if (
    sigBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
  ) {
    logger.warn('Signature mismatch — possible spoofed request');
    return res.status(403).json({ error: 'Invalid signature' });
  }

  logger.debug('Signature validated successfully');
  next();
}

module.exports = { validateSignature };
