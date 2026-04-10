const pool = require('../config/database');
const { sendNotification } = require('./notifications');

const REMINDER_INTERVAL = 60 * 1000; // Check every minute
const REMINDER_BEFORE_MINUTES = 30;

/**
 * Check for trips departing soon and send reminders
 */
async function checkUpcomingTrips() {
  let conn;
  try {
    conn = await pool.getConnection();

    // Find active trips departing in ~30 minutes that haven't been reminded yet
    const trips = await conn.query(`
      SELECT t.id, t.driver_id, t.origin, t.destination, t.departure_at
      FROM trips t
      WHERE t.status = 'active'
        AND t.reminder_sent = FALSE
        AND t.departure_at BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL ? MINUTE)
    `, [REMINDER_BEFORE_MINUTES]);

    for (const trip of trips) {
      const departureTime = new Date(trip.departure_at).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      });

      // Notify driver
      await sendNotification({
        userId: trip.driver_id,
        title: 'Départ imminent',
        body: `Votre trajet ${trip.origin} → ${trip.destination} part à ${departureTime}`,
        type: 'booking',
        data: { trip_id: trip.id },
      });

      // Notify all passengers
      const bookings = await conn.query(`
        SELECT passenger_id FROM bookings
        WHERE trip_id = ? AND status != 'cancelled'
      `, [trip.id]);

      for (const booking of bookings) {
        await sendNotification({
          userId: booking.passenger_id,
          title: 'Départ imminent',
          body: `Votre trajet ${trip.origin} → ${trip.destination} part à ${departureTime}`,
          type: 'booking',
          data: { trip_id: trip.id },
        });
      }

      // Mark reminder as sent
      await conn.query('UPDATE trips SET reminder_sent = TRUE WHERE id = ?', [trip.id]);
      console.log(`Reminder sent for trip ${trip.origin} → ${trip.destination}`);
    }
  } catch (err) {
    console.error('Reminder check error:', err.message);
  } finally {
    if (conn) conn.release();
  }
}

/**
 * Start the reminder cron
 */
function startReminderCron() {
  console.log(`Reminder cron started (checks every ${REMINDER_INTERVAL / 1000}s, reminds ${REMINDER_BEFORE_MINUTES}min before departure)`);
  setInterval(checkUpcomingTrips, REMINDER_INTERVAL);
  // First check after 10s (let DB init)
  setTimeout(checkUpcomingTrips, 10000);
}

module.exports = { startReminderCron };
