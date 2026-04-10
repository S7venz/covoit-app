CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(255),
  avatar_url TEXT,
  phone VARCHAR(20),
  role ENUM('user', 'admin') DEFAULT 'user',
  fcm_token TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trips (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  driver_id CHAR(36) NOT NULL,
  origin VARCHAR(255) NOT NULL,
  origin_address VARCHAR(255),
  origin_lat DOUBLE,
  origin_lng DOUBLE,
  destination VARCHAR(255) NOT NULL,
  destination_address VARCHAR(255),
  destination_lat DOUBLE,
  destination_lng DOUBLE,
  departure_at DATETIME NOT NULL,
  seats INT NOT NULL CHECK (seats > 0),
  price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  description TEXT,
  status ENUM('active', 'cancelled', 'completed') DEFAULT 'active',
  reminder_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS bookings (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  trip_id CHAR(36) NOT NULL,
  passenger_id CHAR(36) NOT NULL,
  status ENUM('pending', 'confirmed', 'cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  FOREIGN KEY (passenger_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_booking (trip_id, passenger_id)
);

CREATE TABLE IF NOT EXISTS ratings (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  trip_id CHAR(36) NOT NULL,
  rated_user_id CHAR(36) NOT NULL,
  rater_id CHAR(36) NOT NULL,
  score INT NOT NULL CHECK (score BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  FOREIGN KEY (rated_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (rater_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_rating (trip_id, rater_id, rated_user_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  user_id CHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  type ENUM('booking', 'cancellation', 'rating', 'admin') DEFAULT 'booking',
  is_read BOOLEAN DEFAULT FALSE,
  data JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Admin account: admin@covoit.fr / admin123
INSERT INTO users (id, email, password, full_name, role) VALUES
  ('00000000-0000-0000-0000-000000000000', 'admin@covoit.fr', '$2b$10$8KzVNwJYhDYqXqXqXqXqXeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', 'Administrateur', 'admin');

-- Demo users
INSERT INTO users (id, email, password, full_name, phone) VALUES
  ('11111111-1111-1111-1111-111111111111', 'alice@demo.com', '$2b$10$PLACEHOLDER_HASH_ALICE', 'Alice Martin', '06 12 34 56 78'),
  ('22222222-2222-2222-2222-222222222222', 'bob@demo.com', '$2b$10$PLACEHOLDER_HASH_BOB', 'Bob Dupont', '06 98 76 54 32');

INSERT INTO trips (driver_id, origin, origin_lat, origin_lng, destination, destination_lat, destination_lng, departure_at, seats, price, description) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Paris', 48.8566, 2.3522, 'Lyon', 45.7640, 4.8357, DATE_ADD(NOW(), INTERVAL 2 DAY), 3, 15.00, 'Départ Gare de Lyon, coffre spacieux.'),
  ('11111111-1111-1111-1111-111111111111', 'Lyon', 45.7640, 4.8357, 'Marseille', 43.2965, 5.3698, DATE_ADD(NOW(), INTERVAL 5 DAY), 2, 12.00, 'Arrêt possible à Valence.'),
  ('22222222-2222-2222-2222-222222222222', 'Bordeaux', 44.8378, -0.5792, 'Paris', 48.8566, 2.3522, DATE_ADD(NOW(), INTERVAL 1 DAY), 4, 25.00, 'Conducteur ponctuel, départ 7h.'),
  ('22222222-2222-2222-2222-222222222222', 'Toulouse', 43.6047, 1.4442, 'Bordeaux', 44.8378, -0.5792, DATE_ADD(NOW(), INTERVAL 3 DAY), 3, 18.00, 'Musique chill, non-fumeur.'),
  ('11111111-1111-1111-1111-111111111111', 'Marseille', 43.2965, 5.3698, 'Nice', 43.7102, 7.2620, DATE_ADD(NOW(), INTERVAL 4 DAY), 2, 10.00, 'Trajet côtier, vue mer.'),
  ('22222222-2222-2222-2222-222222222222', 'Nantes', 47.2184, -1.5536, 'Rennes', 48.1173, -1.6778, DATE_ADD(NOW(), INTERVAL 6 DAY), 3, 8.00, 'Court trajet, ambiance sympa.'),
  ('11111111-1111-1111-1111-111111111111', 'Lille', 50.6292, 3.0573, 'Paris', 48.8566, 2.3522, DATE_ADD(NOW(), INTERVAL 7 DAY), 4, 14.00, 'Départ tôt le matin.');
