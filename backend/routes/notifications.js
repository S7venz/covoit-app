const express = require('express');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { getUserNotifications, markAsRead, markAllAsRead, getUnreadCount } = require('../services/notifications');

const router = express.Router();

// Save/update FCM token
router.put('/token', authenticateToken, async (req, res) => {
  const { fcm_token } = req.body;
  if (!fcm_token) return res.status(400).json({ error: 'fcm_token requis' });

  try {
    const conn = await pool.getConnection();
    await conn.query('UPDATE users SET fcm_token = ? WHERE id = ?', [fcm_token, req.user.id]);
    conn.release();
    res.json({ message: 'Token enregistré' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get user's notifications
router.get('/', authenticateToken, async (req, res) => {
  try {
    const notifications = await getUserNotifications(req.user.id);
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get unread count
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const count = await getUnreadCount(req.user.id);
    res.json({ count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark one as read
router.put('/:id/read', authenticateToken, async (req, res) => {
  try {
    await markAsRead(req.params.id, req.user.id);
    res.json({ message: 'Notification lue' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark all as read
router.put('/read-all', authenticateToken, async (req, res) => {
  try {
    await markAllAsRead(req.user.id);
    res.json({ message: 'Toutes les notifications lues' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
