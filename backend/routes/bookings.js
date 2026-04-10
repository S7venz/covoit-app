const express = require('express');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { sendNotification } = require('../services/notifications');

const router = express.Router();

router.post('/', authenticateToken, async (req, res) => {
  const { trip_id } = req.body;
  if (!trip_id) return res.status(400).json({ error: 'trip_id requis' });

  try {
    const conn = await pool.getConnection();
    const [trip] = await conn.query('SELECT * FROM trips WHERE id = ? AND status = ?', [trip_id, 'active']);
    if (!trip) { conn.release(); return res.status(404).json({ error: 'Trajet introuvable ou inactif' }); }
    if (trip.driver_id === req.user.id) { conn.release(); return res.status(400).json({ error: 'Vous ne pouvez pas réserver votre propre trajet' }); }

    const booked = await conn.query(
      "SELECT COUNT(*) AS cnt FROM bookings WHERE trip_id = ? AND status != 'cancelled'",
      [trip_id]
    );
    if (Number(booked[0].cnt) >= trip.seats) { conn.release(); return res.status(400).json({ error: 'Plus de places disponibles' }); }

    await conn.query('INSERT INTO bookings (trip_id, passenger_id) VALUES (?, ?)', [trip_id, req.user.id]);
    const [booking] = await conn.query(
      'SELECT * FROM bookings WHERE trip_id = ? AND passenger_id = ?',
      [trip_id, req.user.id]
    );
    // Get passenger name for notification
    const [passenger] = await conn.query('SELECT full_name FROM users WHERE id = ?', [req.user.id]);
    conn.release();

    // Notify driver
    sendNotification({
      userId: trip.driver_id,
      title: 'Nouvelle réservation',
      body: `${passenger?.full_name || 'Un passager'} a réservé votre trajet ${trip.origin} → ${trip.destination}`,
      type: 'booking',
      data: { trip_id },
    });

    res.status(201).json(booking);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Vous avez déjà réservé ce trajet' });
    res.status(500).json({ error: err.message });
  }
});

router.get('/my', authenticateToken, async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const bookings = await conn.query(`
      SELECT b.*, t.origin, t.destination, t.departure_at, t.price, u.full_name AS driver_name
      FROM bookings b
      JOIN trips t ON b.trip_id = t.id
      JOIN users u ON t.driver_id = u.id
      WHERE b.passenger_id = ?
      ORDER BY b.created_at DESC
    `, [req.user.id]);
    conn.release();
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/cancel', authenticateToken, async (req, res) => {
  try {
    const conn = await pool.getConnection();
    // Get booking + trip info before cancelling
    const [booking] = await conn.query(
      `SELECT b.*, t.origin, t.destination, t.driver_id FROM bookings b JOIN trips t ON b.trip_id = t.id WHERE b.id = ? AND b.passenger_id = ?`,
      [req.params.id, req.user.id]
    );
    await conn.query("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND passenger_id = ?", [req.params.id, req.user.id]);
    const [passenger] = await conn.query('SELECT full_name FROM users WHERE id = ?', [req.user.id]);
    conn.release();

    // Notify driver
    if (booking) {
      sendNotification({
        userId: booking.driver_id,
        title: 'Réservation annulée',
        body: `${passenger?.full_name || 'Un passager'} a annulé sa réservation pour ${booking.origin} → ${booking.destination}`,
        type: 'cancellation',
        data: { trip_id: booking.trip_id },
      });
    }

    res.json({ message: 'Réservation annulée' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
