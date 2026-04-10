const express = require('express');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const trips = await conn.query(`
      SELECT t.*, u.full_name AS driver_name, u.avatar_url AS driver_avatar
      FROM trips t
      JOIN users u ON t.driver_id = u.id
      WHERE t.status = 'active'
      ORDER BY t.departure_at ASC
    `);
    conn.release();
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/search', async (req, res) => {
  const { origin, destination } = req.query;
  try {
    const conn = await pool.getConnection();
    let query = `
      SELECT t.*, u.full_name AS driver_name, u.avatar_url AS driver_avatar
      FROM trips t
      JOIN users u ON t.driver_id = u.id
      WHERE t.status = 'active'
    `;
    const params = [];

    if (origin) {
      query += ' AND LOWER(t.origin) LIKE LOWER(?)';
      params.push(`%${origin}%`);
    }
    if (destination) {
      query += ' AND LOWER(t.destination) LIKE LOWER(?)';
      params.push(`%${destination}%`);
    }

    query += ' ORDER BY t.departure_at ASC';
    const trips = await conn.query(query, params);
    conn.release();
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Trips where current user is the driver
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const trips = await conn.query(`
      SELECT t.*, u.full_name AS driver_name, u.avatar_url AS driver_avatar
      FROM trips t
      JOIN users u ON t.driver_id = u.id
      WHERE t.driver_id = ?
      ORDER BY t.departure_at DESC
    `, [req.user.id]);
    conn.release();
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [trip] = await conn.query(`
      SELECT t.*, u.full_name AS driver_name, u.avatar_url AS driver_avatar, u.phone AS driver_phone
      FROM trips t
      JOIN users u ON t.driver_id = u.id
      WHERE t.id = ?
    `, [req.params.id]);
    conn.release();

    if (!trip) return res.status(404).json({ error: 'Trajet introuvable' });
    res.json(trip);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function geocodeCity(name) {
  try {
    const res = await fetch(`https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(name)}&fields=centre&boost=population&limit=1`);
    const data = await res.json();
    if (data[0]?.centre?.coordinates) {
      return { lat: data[0].centre.coordinates[1], lng: data[0].centre.coordinates[0] };
    }
  } catch {}
  return { lat: null, lng: null };
}

router.post('/', authenticateToken, async (req, res) => {
  let { origin, origin_address, origin_lat, origin_lng, destination, destination_address, destination_lat, destination_lng, departure_at, seats, price, description } = req.body;

  if (!origin || !destination || !departure_at || !seats || price == null) {
    return res.status(400).json({ error: 'Champs obligatoires manquants' });
  }

  // Auto-geocode si coords manquantes
  if (!origin_lat || !origin_lng) {
    const coords = await geocodeCity(origin);
    origin_lat = coords.lat;
    origin_lng = coords.lng;
  }
  if (!destination_lat || !destination_lng) {
    const coords = await geocodeCity(destination);
    destination_lat = coords.lat;
    destination_lng = coords.lng;
  }

  try {
    // Convert ISO date to MySQL format (2026-04-08T10:30:44.344Z → 2026-04-08 10:30:44)
    const mysqlDate = new Date(departure_at).toISOString().slice(0, 19).replace('T', ' ');

    const conn = await pool.getConnection();
    await conn.query(
      `INSERT INTO trips (driver_id, origin, origin_address, origin_lat, origin_lng, destination, destination_address, destination_lat, destination_lng, departure_at, seats, price, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, origin, origin_address || null, origin_lat || null, origin_lng || null, destination, destination_address || null, destination_lat || null, destination_lng || null, mysqlDate, seats, price, description || null]
    );
    const [trip] = await conn.query('SELECT * FROM trips WHERE driver_id = ? ORDER BY created_at DESC LIMIT 1', [req.user.id]);
    conn.release();
    res.status(201).json(trip);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [trip] = await conn.query('SELECT driver_id FROM trips WHERE id = ?', [req.params.id]);
    if (!trip) { conn.release(); return res.status(404).json({ error: 'Trajet introuvable' }); }
    if (trip.driver_id !== req.user.id && req.user.role !== 'admin') {
      conn.release();
      return res.status(403).json({ error: 'Non autorisé' });
    }
    await conn.query("UPDATE trips SET status = 'cancelled' WHERE id = ?", [req.params.id]);
    conn.release();
    res.json({ message: 'Trajet annulé' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
