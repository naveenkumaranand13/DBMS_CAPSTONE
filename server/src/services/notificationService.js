const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Create one in-app notification. Failures here should never break the main
 * action (e.g. approving an allotment), so callers use `safeNotify`.
 */
async function createNotification({ user, type = 'system', title, message, link, meta }) {
  if (!user) return null;
  return Notification.create({ user, type, title, message, link, meta });
}

/** Fan a notification out to every active user with a given role. */
async function notifyRole(role, payload) {
  const users = await User.find({ role, isActive: true }).select('_id').lean();
  if (!users.length) return [];
  return Notification.insertMany(
    users.map((user) => ({
      user: user._id,
      type: payload.type || 'system',
      title: payload.title,
      message: payload.message,
      link: payload.link,
      meta: payload.meta,
    }))
  );
}

/** Never let a notification error roll back a business operation. */
async function safeNotify(action) {
  try {
    return await action();
  } catch (error) {
    console.error('[notification] failed:', error.message);
    return null;
  }
}

module.exports = { createNotification, notifyRole, safeNotify };
