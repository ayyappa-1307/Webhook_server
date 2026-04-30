const logger = require('../utils/logger');
const { handleMessage, handleStoryMention, handleComment } = require('./messageHandler');

// Parses a single entry from the webhook payload and dispatches to the correct handler.
// Meta sends events in two shapes:
//   1. entry[].messaging[]  — real-time DM/message events
//   2. entry[].changes[]    — field-level change notifications (comments, story mentions, etc.)
async function processEntry(entry) {
  // --- DM / Messaging events ---
  if (entry.messaging && entry.messaging.length > 0) {
    for (const messagingEvent of entry.messaging) {
      logger.payload('Messaging event', messagingEvent);
      await handleMessage(messagingEvent);
    }
  }

  // --- Field-change events (comments, story_mentions, media, etc.) ---
  if (entry.changes && entry.changes.length > 0) {
    for (const change of entry.changes) {
      logger.payload(`Change event [field: ${change.field}]`, change);

      switch (change.field) {
        case 'story_mentions':
          await handleStoryMention(change);
          break;

        case 'comments':
          await handleComment(change);
          break;

        case 'mentions':
          // Caption/comment mentions — handle same as comments for now
          await handleComment(change);
          break;

        default:
          logger.debug(`Unhandled change field: ${change.field}`);
      }
    }
  }
}

// Top-level dispatcher — receives the full parsed webhook body.
async function parseWebhookEvent(body) {
  if (body.object !== 'instagram') {
    logger.warn(`Received non-Instagram webhook object: ${body.object}`);
    return;
  }

  const entries = body.entry || [];
  logger.info(`Processing ${entries.length} entry/entries`);

  // Process all entries concurrently
  await Promise.all(entries.map(processEntry));
}

module.exports = { parseWebhookEvent };
