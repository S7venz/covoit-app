const express = require('express');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Accès réservé aux administrateurs' });
  next();
}

router.use(authenticateToken, requireAdmin);

// Dashboard stats
router.get('/stats', async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [usersCount] = await conn.query('SELECT COUNT(*) AS count FROM users');
    const [tripsCount] = await conn.query('SELECT COUNT(*) AS count FROM trips');
    const [activeTrips] = await conn.query("SELECT COUNT(*) AS count FROM trips WHERE status = 'active'");
    const [bookingsCount] = await conn.query('SELECT COUNT(*) AS count FROM bookings');
    const [pendingBookings] = await conn.query("SELECT COUNT(*) AS count FROM bookings WHERE status = 'pending'");
    const recentUsers = await conn.query('SELECT id, email, full_name, role, created_at FROM users ORDER BY created_at DESC LIMIT 5');
    const recentTrips = await conn.query(`
      SELECT t.id, t.origin, t.destination, t.departure_at, t.status, t.price, t.seats, u.full_name AS driver_name
      FROM trips t JOIN users u ON t.driver_id = u.id
      ORDER BY t.created_at DESC LIMIT 5
    `);
    conn.release();

    res.json({
      users: Number(usersCount.count),
      trips: Number(tripsCount.count),
      activeTrips: Number(activeTrips.count),
      bookings: Number(bookingsCount.count),
      pendingBookings: Number(pendingBookings.count),
      recentUsers,
      recentTrips,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Users CRUD
router.get('/users', async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const users = await conn.query('SELECT id, email, full_name, avatar_url, phone, role, created_at FROM users ORDER BY created_at DESC');
    conn.release();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    const conn = await pool.getConnection();
    await conn.query('DELETE FROM users WHERE id = ? AND role != ?', [req.params.id, 'admin']);
    conn.release();
    res.json({ message: 'Utilisateur supprimé' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/users/:id/role', async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) return res.status(400).json({ error: 'Rôle invalide' });
  try {
    const conn = await pool.getConnection();
    await conn.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
    conn.release();
    res.json({ message: 'Rôle mis à jour' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Trips management
router.get('/trips', async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const trips = await conn.query(`
      SELECT t.*, u.full_name AS driver_name
      FROM trips t JOIN users u ON t.driver_id = u.id
      ORDER BY t.created_at DESC
    `);
    conn.release();
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/trips/:id', async (req, res) => {
  try {
    const conn = await pool.getConnection();
    await conn.query('DELETE FROM trips WHERE id = ?', [req.params.id]);
    conn.release();
    res.json({ message: 'Trajet supprimé' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bookings management
router.get('/bookings', async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const bookings = await conn.query(`
      SELECT b.*, t.origin, t.destination, t.departure_at,
             u.full_name AS passenger_name, d.full_name AS driver_name
      FROM bookings b
      JOIN trips t ON b.trip_id = t.id
      JOIN users u ON b.passenger_id = u.id
      JOIN users d ON t.driver_id = d.id
      ORDER BY b.created_at DESC
    `);
    conn.release();
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
