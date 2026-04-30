const { sendReply, sendCommentReply } = require('../utils/sendReply');
const logger = require('../utils/logger');

// Keyword → reply map. Checked in order — first match wins.
const KEYWORD_REPLIES = [
  {
    keywords: ['price', 'cost', 'fee', 'how much'],
    reply: 'Our course pricing starts at $49. DM us "JOIN" to get the full breakdown and current offers!',
  },
  {
    keywords: ['course', 'learn', 'training', 'program'],
    reply: 'Check out our course here: https://yoursite.com/courses — Enroll now and get started today!',
  },
  {
    keywords: ['join', 'enroll', 'register', 'sign up'],
    reply: 'Ready to join? Click here to enroll: https://yoursite.com/enroll — See you inside!',
  },
  {
    keywords: ['hi', 'hello', 'hey', 'hlo', 'hii'],
    reply: 'Hello! How can I help you today? Ask me about our courses, pricing, or anything else!',
  },
];

const FALLBACK_REPLY =
  "Thanks for reaching out! We'll get back to you shortly. " +
  "For quick answers, try asking about 'course', 'price', or 'join'.";

const STORY_MENTION_REPLY =
  'Thanks for mentioning us in your story! We really appreciate the love!';

const STORY_REPLY_REPLY =
  'Thanks for replying to our story! How can we help you today?';

function getReplyText(messageText) {
  const lower = (messageText || '').toLowerCase().trim();
  for (const { keywords, reply } of KEYWORD_REPLIES) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return reply;
    }
  }
  return FALLBACK_REPLY;
}

// Handles a DM messaging event (including story replies which arrive as messaging events).
async function handleMessage(messagingEvent) {
  const senderId = messagingEvent.sender?.id;
  const messageText = messagingEvent.message?.text;

  // Skip echo events (messages sent by the account itself)
  if (messagingEvent.message?.is_echo) {
    logger.debug('Skipping echo message');
    return;
  }

  // Skip delivery/read receipts that have no text
  if (!messageText) {
    logger.debug(`Event from ${senderId} has no text (delivery/read receipt?)`);
    return;
  }

  const isStoryReply = !!messagingEvent.message?.reply_to?.story;
  if (isStoryReply) {
    logger.info(`Story reply DM from ${senderId}: "${messageText}"`);
    await sendReply(senderId, STORY_REPLY_REPLY);
    return;
  }

  logger.info(`DM from ${senderId}: "${messageText}"`);
  const replyText = getReplyText(messageText);
  await sendReply(senderId, replyText);
}

// Handles a story_mention change event — someone mentioned you in their story.
async function handleStoryMention(change) {
  const senderId = change.value?.from?.id;
  if (!senderId) return;

  logger.info(`Story mention from user: ${senderId}`);
  await sendReply(senderId, STORY_MENTION_REPLY);
}

// Handles a comment change event — replies publicly to the comment thread.
async function handleComment(change) {
  const commenterId = change.value?.from?.id;
  const commentId = change.value?.id;
  const commentText = change.value?.text || '';

  if (!commenterId || !commentId) {
    logger.debug('Comment event missing commenter ID or comment ID — skipping');
    return;
  }

  logger.info(`Comment ${commentId} from ${commenterId}: "${commentText}"`);

  const replyText = getReplyText(commentText);
  await sendCommentReply(commentId, replyText);
}

module.exports = { handleMessage, handleStoryMention, handleComment };
