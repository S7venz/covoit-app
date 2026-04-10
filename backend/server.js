const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const pool = require('./config/database');

const authRoutes = require('./routes/auth');
const tripsRoutes = require('./routes/trips');
const adminRoutes = require('./routes/admin');
const bookingsRoutes = require('./routes/bookings');
const ratingsRoutes = require('./routes/ratings');
const notificationsRoutes = require('./routes/notifications');

const app = express();
const PORT = process.env.PORT || 3001;

const path = require('path');
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/trips', tripsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/ratings', ratingsRoutes);
app.use('/api/notifications', notificationsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// OSRM proxy — Node TLS is rejected by OSRM, so we use wget
app.get('/api/route', (req, res) => {
  const { oLat, oLng, dLat, dLng } = req.query;
  if (!oLat || !oLng || !dLat || !dLng) return res.status(400).json({ error: 'Missing coordinates' });

  const { execFile } = require('child_process');
  const url = `https://router.project-osrm.org/route/v1/driving/${oLng},${oLat};${dLng},${dLat}?overview=full&geometries=geojson`;

  execFile('wget', ['-q', '-O', '-', url], { timeout: 10000 }, (err, stdout) => {
    if (err) return res.status(502).json({ error: 'OSRM request failed' });
    try {
      res.json(JSON.parse(stdout));
    } catch { res.status(502).json({ error: 'Invalid OSRM response' }); }
  });
});

// Shareable trip page — redirects to the app or shows trip info
app.get('/trip/:id', async (req, res) => {
  let trip = null;
  try {
    const conn = await pool.getConnection();
    const [row] = await conn.query(`
      SELECT t.*, u.full_name AS driver_name
      FROM trips t JOIN users u ON t.driver_id = u.id
      WHERE t.id = ?
    `, [req.params.id]);
    conn.release();
    trip = row;
  } catch {}

  const deepLink = `covoitapp://trip/${req.params.id}`;
  const date = trip ? new Date(trip.departure_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

  res.send(`<!DOCTYPE html>
<html><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CovoitApp${trip ? ` — ${trip.origin} → ${trip.destination}` : ''}</title>
  <meta property="og:title" content="CovoitApp${trip ? ` — ${trip.origin} → ${trip.destination}` : ''}">
  <meta property="og:description" content="${trip ? `${date} · ${trip.seats} places · ${trip.price} €` : 'Voir ce trajet sur CovoitApp'}">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #FAF9FC; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
    .card { background: white; border-radius: 20px; padding: 32px; max-width: 400px; width: 90%; box-shadow: 0 4px 24px rgba(124,58,237,0.1); text-align: center; }
    .logo { font-size: 28px; font-weight: 800; color: #7C3AED; margin-bottom: 24px; }
    .route { font-size: 20px; font-weight: 700; color: #1E1B2E; margin-bottom: 8px; }
    .info { color: #6B6585; font-size: 15px; margin-bottom: 4px; }
    .btn { display: inline-block; margin-top: 24px; background: #7C3AED; color: white; padding: 14px 32px; border-radius: 14px; text-decoration: none; font-weight: 700; font-size: 16px; }
    .btn:hover { background: #6D28D9; }
    .fallback { margin-top: 16px; color: #A09BB5; font-size: 13px; }
  </style>
  <script>
    setTimeout(function() { window.location.href = '${deepLink}'; }, 100);
  </script>
</head><body>
  <div class="card">
    <div class="logo">🚗 CovoitApp</div>
    ${trip ? `
      <div class="route">${trip.origin} → ${trip.destination}</div>
      <div class="info">📅 ${date}</div>
      <div class="info">💺 ${trip.seats} place${trip.seats > 1 ? 's' : ''} · ${trip.price} €</div>
      ${trip.driver_name ? `<div class="info">🧑 ${trip.driver_name}</div>` : ''}
    ` : '<div class="info">Trajet introuvable</div>'}
    <a href="${deepLink}" class="btn">Ouvrir dans l'app</a>
    <div class="fallback">Si l'app ne s'ouvre pas, installez CovoitApp</div>
  </div>
</body></html>`);
});

// Hash seed passwords on first boot
async function hashSeedPasswords() {
  try {
    const conn = await pool.getConnection();
    const users = await conn.query("SELECT id, password FROM users WHERE password LIKE '$2b$10$PLACEHOLDER%' OR password LIKE '$2b$10$8KzV%'");
    for (const user of users) {
      let plain = 'demo123';
      if (user.id === '00000000-0000-0000-0000-000000000000') plain = 'admin123';
      const hash = await bcrypt.hash(plain, 10);
      await conn.query('UPDATE users SET password = ? WHERE id = ?', [hash, user.id]);
    }
    conn.release();
    if (users.length > 0) console.log(`Hashed ${users.length} seed passwords`);
  } catch (err) {
    // DB not ready yet, will retry on next request
  }
}

const { startReminderCron } = require('./services/reminders');

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CovoitApp API running on port ${PORT}`);
  setTimeout(hashSeedPasswords, 2000);
  setTimeout(startReminderCron, 5000);
});
