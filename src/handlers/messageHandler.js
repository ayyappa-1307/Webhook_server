const { sendReply } = require('../utils/sendReply');
const logger = require('../utils/logger');

// Keyword → reply map. Keys are lowercase substrings to match against.
// Checked in order — first match wins.
const KEYWORD_REPLIES = [
  {
    keywords: ['price', 'cost', 'fee', 'how much'],
    reply: '💰 Our course pricing starts at $49. DM us "JOIN" to get the full breakdown and current offers!',
  },
  {
    keywords: ['course', 'learn', 'training', 'program'],
    reply: '📚 Check out our course here: https://yoursite.com/courses — Enroll now and get started today!',
  },
  {
    keywords: ['join', 'enroll', 'register', 'sign up'],
    reply: '🎉 Ready to join? Click here to enroll: https://yoursite.com/enroll — See you inside!',
  },
  {
    keywords: ['hi', 'hello', 'hey', 'hlo', 'hii'],
    reply: '👋 Hello! How can I help you today? Ask me about our courses, pricing, or anything else!',
  },
];

const FALLBACK_REPLY =
  "Thanks for reaching out! 🙏 We'll get back to you shortly. " +
  "For quick answers, try asking about 'course', 'price', or 'join'.";

// Returns the matching reply text for a given message, or the fallback.
function getReplyText(messageText) {
  const lower = messageText.toLowerCase().trim();

  for (const { keywords, reply } of KEYWORD_REPLIES) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return reply;
    }
  }

  return FALLBACK_REPLY;
}

// Handles a single DM messaging event object from the webhook payload.
async function handleMessage(messagingEvent) {
  const senderId = messagingEvent.sender?.id;
  const messageText = messagingEvent.message?.text;

  // Skip echo events (messages sent by the page itself)
  if (messagingEvent.message?.is_echo) {
    logger.debug('Skipping echo message');
    return;
  }

  // Skip delivery/read receipts that have no text
  if (!messageText) {
    logger.debug(`Event from ${senderId} has no text (delivery/read receipt?)`);
    return;
  }

  logger.info(`DM from ${senderId}: "${messageText}"`);

  const replyText = getReplyText(messageText);
  await sendReply(senderId, replyText);
}

// Handles a story_mention change event.
async function handleStoryMention(change) {
  const senderId = change.value?.from?.id;
  if (!senderId) return;

  logger.info(`Story mention from user: ${senderId}`);
  await sendReply(
    senderId,
    '❤️ Thanks for mentioning us in your story! We appreciate the love!'
  );
}

// Handles a comment change event.
async function handleComment(change) {
  const commenterId = change.value?.from?.id;
  const commentText = change.value?.text || '';

  if (!commenterId) return;

  logger.info(`Comment from ${commenterId}: "${commentText}"`);

  // Only auto-reply if the comment contains a keyword worth responding to
  const lower = commentText.toLowerCase();
  if (KEYWORD_REPLIES.some(({ keywords }) => keywords.some((kw) => lower.includes(kw)))) {
    const replyText = getReplyText(commentText);
    await sendReply(commenterId, replyText);
  }
}

module.exports = { handleMessage, handleStoryMention, handleComment };
