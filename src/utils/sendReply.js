const axios = require('axios');
const logger = require('./logger');

const { PAGE_ACCESS_TOKEN, IG_USER_ID } = process.env;

// Sends a text reply to an Instagram user via the Messenger Platform endpoint.
// recipientId — the sender's Instagram-Scoped ID (IGSID) from the webhook event.
async function sendReply(recipientId, text) {
  const url = `https://graph.facebook.com/v19.0/${IG_USER_ID}/messages`;

  const payload = {
    recipient: { id: recipientId },
    message: { text },
  };

  try {
    const response = await axios.post(url, payload, {
      params: { access_token: PAGE_ACCESS_TOKEN },
      headers: { 'Content-Type': 'application/json' },
    });

    logger.info(`Reply sent to ${recipientId} → "${text}"`);
    logger.debug('Graph API response:', response.data);
    return response.data;
  } catch (err) {
    const apiError = err.response?.data?.error || err.message;
    logger.error(`Failed to send reply to ${recipientId}:`, apiError);
    throw err;
  }
}

module.exports = { sendReply };
