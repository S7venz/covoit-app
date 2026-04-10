const admin = require('firebase-admin');
const pool = require('../config/database');

// Initialize Firebase Admin — expects FIREBASE_SERVICE_ACCOUNT env var (JSON string)
// or a firebase-service-account.json file in the backend folder
let firebaseInitialized = false;

function initFirebase() {
  if (firebaseInitialized) return;
  try {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
      ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
      : require('../firebase-service-account.json');

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    firebaseInitialized = true;
    console.log('Firebase Admin initialized');
  } catch (err) {
    console.warn('Firebase Admin not initialized:', err.message);
  }
}

initFirebase();

/**
 * Save a notification in DB and send push via FCM
 */
async function sendNotification({ userId, title, body, type = 'booking', data = {} }) {
  const conn = await pool.getConnection();
  try {
    // Save in DB
    await conn.query(
      'INSERT INTO notifications (user_id, title, body, type, data) VALUES (?, ?, ?, ?, ?)',
      [userId, title, body, type, JSON.stringify(data)]
    );

    // Get user's FCM token
    const [user] = await conn.query('SELECT fcm_token FROM users WHERE id = ?', [userId]);
    if (!user?.fcm_token || !firebaseInitialized) return;

    // Send push notification
    await admin.messaging().send({
      token: user.fcm_token,
      notification: { title, body },
      data: { type, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])) },
      android: {
        priority: 'high',
        notification: {
          channelId: 'covoitapp_default',
          sound: 'default',
        },
      },
    });
  } catch (err) {
    // Don't throw — notification failure shouldn't break the main flow
    console.error('Notification error:', err.message);
  } finally {
    conn.release();
  }
}

/**
 * Get all notifications for a user
 */
async function getUserNotifications(userId) {
  const conn = await pool.getConnection();
  try {
    const rows = await conn.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [userId]
    );
    return rows;
  } finally {
    conn.release();
  }
}

/**
 * Mark notification as read
 */
async function markAsRead(notificationId, userId) {
  const conn = await pool.getConnection();
  try {
    await conn.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );
  } finally {
    conn.release();
  }
}

/**
 * Mark all notifications as read
 */
async function markAllAsRead(userId) {
  const conn = await pool.getConnection();
  try {
    await conn.query('UPDATE notifications SET is_read = TRUE WHERE user_id = ?', [userId]);
  } finally {
    conn.release();
  }
}

/**
 * Get unread count
 */
async function getUnreadCount(userId) {
  const conn = await pool.getConnection();
  try {
    const [row] = await conn.query(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = FALSE',
      [userId]
    );
    return row.count;
  } finally {
    conn.release();
  }
}

module.exports = { sendNotification, getUserNotifications, markAsRead, markAllAsRead, getUnreadCount };
