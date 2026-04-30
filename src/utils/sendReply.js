const axios = require('axios');
const logger = require('./logger');

const GRAPH_API_VERSION = 'v21.0';
const BASE_URL = `https://graph.instagram.com/${GRAPH_API_VERSION}`;

// Sends a text DM to an Instagram user (for DMs and story-reply responses).
// recipientId — the sender's Instagram-Scoped User ID (IGSID) from the webhook event.
async function sendReply(recipientId, text) {
  const url = `${BASE_URL}/${process.env.IG_USER_ID}/messages`;

  const payload = {
    recipient: { id: recipientId },
    message: { text },
  };

  try {
    const response = await axios.post(url, payload, {
      params: { access_token: process.env.PAGE_ACCESS_TOKEN },
      headers: { 'Content-Type': 'application/json' },
    });

    logger.info(`DM reply sent to ${recipientId}: "${text}"`);
    logger.debug('Graph API response:', response.data);
    return response.data;
  } catch (err) {
    const apiError = err.response?.data?.error || err.message;
    logger.error(`Failed to send DM to ${recipientId}:`, apiError);
    throw err;
  }
}

// Posts a public reply to an Instagram comment.
// commentId — the comment ID from change.value.id in the webhook payload.
async function sendCommentReply(commentId, text) {
  const url = `${BASE_URL}/${commentId}/replies`;

  try {
    const response = await axios.post(url, null, {
      params: {
        message: text,
        access_token: process.env.PAGE_ACCESS_TOKEN,
      },
    });

    logger.info(`Comment reply sent to comment ${commentId}: "${text}"`);
    logger.debug('Graph API response:', response.data);
    return response.data;
  } catch (err) {
    const apiError = err.response?.data?.error || err.message;
    logger.error(`Failed to reply to comment ${commentId}:`, apiError);
    throw err;
  }
}

module.exports = { sendReply, sendCommentReply };
