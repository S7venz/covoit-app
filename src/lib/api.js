import AsyncStorage from '@react-native-async-storage/async-storage';

import { Platform } from 'react-native';

// Android emulator → 10.0.2.2, iOS device → IP locale du Mac
export function getBaseUrl() {
  if (Platform.OS === 'android') return 'http://10.0.2.2:3001';
  return 'http://localhost:3001';
}

const BASE_URL = getBaseUrl();
const API_URL = `${BASE_URL}/api`;

export function getShareUrl(tripId) {
  // En prod, remplacer par ton vrai domaine : https://covoitapp.fr/trip/${tripId}
  return `covoitapp://trip/${tripId}`;
}

async function request(endpoint, options = {}) {
  const token = await AsyncStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erreur serveur');
  return data;
}

// Auth
export const login = (email, password) =>
  request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });

export const register = (email, password, full_name, phone) =>
  request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, full_name, phone }),
  });

export const getMe = () => request('/auth/me');

export const forgotPassword = (email, new_password) =>
  request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email, new_password }),
  });

export const changePassword = (current_password, new_password) =>
  request('/auth/change-password', {
    method: 'PUT',
    body: JSON.stringify({ current_password, new_password }),
  });

export const updateProfile = (full_name, phone) =>
  request('/auth/profile', { method: 'PUT', body: JSON.stringify({ full_name, phone }) });

// Trips
export const fetchTrips = () => request('/trips');
export const fetchMyTrips = () => request('/trips/my');
export const fetchTripById = (id) => request(`/trips/${id}`);
export const searchTrips = (origin, destination) =>
  request(
    `/trips/search?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(
      destination,
    )}`,
  );
export const createTrip = (data) =>
  request('/trips', { method: 'POST', body: JSON.stringify(data) });
export const cancelTrip = (id) => request(`/trips/${id}`, { method: 'DELETE' });

// Bookings
export const bookTrip = (trip_id) =>
  request('/bookings', { method: 'POST', body: JSON.stringify({ trip_id }) });
export const getMyBookings = () => request('/bookings/my');
export const cancelBooking = (id) => request(`/bookings/${id}/cancel`, { method: 'PUT' });

// Ratings
export const rateDriver = (trip_id, rated_user_id, score, comment) =>
  request('/ratings', {
    method: 'POST',
    body: JSON.stringify({ trip_id, rated_user_id, score, comment }),
  });
export const getDriverRating = (driverId) => request(`/ratings/driver/${driverId}`);

// Avatar
export const uploadAvatar = (avatar_base64) =>
  request('/auth/avatar', { method: 'PUT', body: JSON.stringify({ avatar_base64 }) });

// Admin
export const getAdminStats = () => request('/admin/stats');
export const getAdminUsers = () => request('/admin/users');
export const deleteAdminUser = (id) => request(`/admin/users/${id}`, { method: 'DELETE' });
export const updateUserRole = (id, role) =>
  request(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) });
export const getAdminTrips = () => request('/admin/trips');
export const deleteAdminTrip = (id) => request(`/admin/trips/${id}`, { method: 'DELETE' });
export const getAdminBookings = () => request('/admin/bookings');

// Notifications
export const saveFcmToken = (fcm_token) =>
  request('/notifications/token', { method: 'PUT', body: JSON.stringify({ fcm_token }) });
export const getNotifications = () => request('/notifications');
export const getUnreadCount = () => request('/notifications/unread-count');
export const markNotificationRead = (id) => request(`/notifications/${id}/read`, { method: 'PUT' });
export const markAllNotificationsRead = () => request('/notifications/read-all', { method: 'PUT' });
