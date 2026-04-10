const express = require('express');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { sendNotification } = require('../services/notifications');

const router = express.Router();

// Submit a rating
router.post('/', authenticateToken, async (req, res) => {
  const { trip_id, rated_user_id, score, comment } = req.body;
  if (!trip_id || !rated_user_id || !score) {
    return res.status(400).json({ error: 'trip_id, rated_user_id et score requis' });
  }
  if (score < 1 || score > 5) {
    return res.status(400).json({ error: 'Le score doit être entre 1 et 5' });
  }
  if (rated_user_id === req.user.id) {
    return res.status(400).json({ error: 'Vous ne pouvez pas vous noter vous-même' });
  }

  try {
    const conn = await pool.getConnection();

    // Check trip exists and is past departure
    const [trip] = await conn.query('SELECT departure_at FROM trips WHERE id = ?', [trip_id]);
    if (!trip) { conn.release(); return res.status(404).json({ error: 'Trajet introuvable' }); }
    if (new Date(trip.departure_at) > new Date()) {
      conn.release();
      return res.status(400).json({ error: 'Vous ne pouvez noter qu\'après le départ du trajet' });
    }

    await conn.query(
      'INSERT INTO ratings (trip_id, rated_user_id, rater_id, score, comment) VALUES (?, ?, ?, ?, ?)',
      [trip_id, rated_user_id, req.user.id, score, comment || null],
    );
    const [rating] = await conn.query(
      'SELECT * FROM ratings WHERE trip_id = ? AND rater_id = ? AND rated_user_id = ?',
      [trip_id, req.user.id, rated_user_id],
    );
    // Get rater name
    const [rater] = await conn.query('SELECT full_name FROM users WHERE id = ?', [req.user.id]);
    conn.release();

    // Notify rated user
    const stars = '★'.repeat(score) + '☆'.repeat(5 - score);
    sendNotification({
      userId: rated_user_id,
      title: 'Nouvelle note',
      body: `${rater?.full_name || 'Un utilisateur'} vous a donné ${stars} (${score}/5)`,
      type: 'rating',
      data: { trip_id, score: score.toString() },
    });

    res.status(201).json(rating);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Vous avez déjà noté ce conducteur pour ce trajet' });
    }
    res.status(500).json({ error: err.message });
  }
});

// Get average rating for a driver
router.get('/driver/:id', async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const rows = await conn.query(
      'SELECT score FROM ratings WHERE rated_user_id = ?',
      [req.params.id],
    );
    conn.release();

    if (rows.length === 0) return res.json({ average: null, count: 0 });

    const sum = rows.reduce((s, r) => s + r.score, 0);
    res.json({
      average: Math.round((sum / rows.length) * 10) / 10,
      count: rows.length,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
