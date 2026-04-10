const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { JWT_SECRET, authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { email, password, full_name, phone } = req.body;
  if (!email || !password || !full_name) {
    return res.status(400).json({ error: 'Email, mot de passe et nom sont requis' });
  }

  try {
    const conn = await pool.getConnection();
    const existing = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      conn.release();
      return res.status(409).json({ error: 'Cet email est déjà utilisé' });
    }

    const hash = await bcrypt.hash(password, 10);
    await conn.query(
      'INSERT INTO users (email, password, full_name, phone) VALUES (?, ?, ?, ?)',
      [email, hash, full_name, phone || null]
    );

    const [user] = await conn.query(
      'SELECT id, email, full_name, avatar_url, phone, role, created_at FROM users WHERE email = ?',
      [email]
    );
    conn.release();

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ user, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis' });
  }

  try {
    const conn = await pool.getConnection();
    const [user] = await conn.query('SELECT * FROM users WHERE email = ?', [email]);
    conn.release();

    if (!user) return res.status(401).json({ error: 'Identifiants invalides' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Identifiants invalides' });

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    const { password: _, ...safeUser } = user;
    res.json({ user: safeUser, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [user] = await conn.query(
      'SELECT id, email, full_name, avatar_url, phone, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    conn.release();
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/profile', authenticateToken, async (req, res) => {
  const { full_name, phone } = req.body;
  try {
    const conn = await pool.getConnection();
    await conn.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [full_name, phone, req.user.id]);
    const [user] = await conn.query(
      'SELECT id, email, full_name, avatar_url, phone, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    conn.release();
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Upload avatar (base64)
router.put('/avatar', authenticateToken, async (req, res) => {
  const { avatar_base64 } = req.body;
  if (!avatar_base64) return res.status(400).json({ error: 'avatar_base64 requis' });

  try {
    const fs = require('fs');
    const path = require('path');

    const dir = path.join(__dirname, '..', 'uploads', 'avatars');
    fs.mkdirSync(dir, { recursive: true });

    const filename = `${req.user.id}.jpg`;
    const filepath = path.join(dir, filename);
    fs.writeFileSync(filepath, Buffer.from(avatar_base64, 'base64'));

    const avatar_url = `/uploads/avatars/${filename}`;
    const conn = await pool.getConnection();
    await conn.query('UPDATE users SET avatar_url = ? WHERE id = ?', [avatar_url, req.user.id]);
    const [user] = await conn.query(
      'SELECT id, email, full_name, avatar_url, phone, role, created_at FROM users WHERE id = ?',
      [req.user.id],
    );
    conn.release();
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
