# CovoitApp

Application de covoiturage mobile développée avec React Native.

## Fonctionnalités

- Inscription / connexion avec authentification JWT
- Création et recherche de trajets
- Réservation de places
- Système de notation des conducteurs (1-5 étoiles)
- Visualisation des trajets sur carte
- Gestion du profil avec avatar
- Panneau d'administration (gestion utilisateurs, trajets, réservations)
- Partage de trajets via deep links
- Auto-complétion des villes (API geo.api.gouv.fr)

## Stack technique

**Frontend**
- React Native 0.84.1
- React Navigation (stack + bottom tabs)
- React Native Reanimated
- React Native Vector Icons
- React Native Geolocation
- AsyncStorage

**Backend**
- Node.js / Express 5
- MariaDB 11
- JWT + Bcrypt
- Docker & Docker Compose

## Installation

### Prérequis

- Node.js >= 18
- Docker & Docker Compose
- Android Studio (pour l'émulateur Android)
- Xcode (pour iOS, macOS uniquement)

### Setup

```bash
# Cloner le repo
git clone https://github.com/S7venz/covoit-app.git
cd covoit-app

# Installer les dépendances
npm install

# Lancer la base de données et le backend
docker-compose up -d

# Lancer Metro
npm start
```

### Android

```bash
npm run android
```

### iOS

```bash
cd ios && pod install && cd ..
npm run ios
```

## Structure du projet

```
src/
├── components/       # Composants réutilisables
├── hooks/            # Custom hooks
├── lib/              # API, auth, theme, cache
├── navigation/       # React Navigation (stacks, tabs)
├── screens/          # Écrans de l'app
│   └── admin/        # Écrans admin
└── services/         # Services

backend/
├── config/           # Config base de données
├── middleware/        # Auth middleware
├── routes/           # Routes API (auth, trips, bookings, ratings, admin)
├── server.js         # Point d'entrée
├── init.sql          # Schema + données de démo
└── Dockerfile
```

## API

Le backend expose les routes suivantes sur le port `3001` :

- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/trips` - Liste des trajets
- `POST /api/trips` - Créer un trajet
- `POST /api/bookings` - Réserver une place
- `POST /api/ratings` - Noter un conducteur
- `GET /api/admin/*` - Routes admin
