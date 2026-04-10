import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { fetchMyTrips, getMyBookings } from '../lib/api';
import { colors, shadows } from '../lib/theme';

export default function MyTripsScreen() {
  const navigation = useNavigation();
  const [tab, setTab] = useState('driver');
  const [driverTrips, setDriverTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    try {
      const [trips, bks] = await Promise.all([fetchMyTrips(), getMyBookings()]);
      setDriverTrips(trips);
      setBookings(bks);
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadAll();
  }, []);

  const now = new Date();

  const driverUpcoming = driverTrips.filter(
    (t) => new Date(t.departure_at) >= now && t.status === 'active',
  );
  const driverPast = driverTrips.filter(
    (t) => new Date(t.departure_at) < now || t.status !== 'active',
  );

  const bookingsUpcoming = bookings.filter(
    (b) => new Date(b.departure_at) >= now && b.status !== 'cancelled',
  );
  const bookingsPast = bookings.filter(
    (b) => new Date(b.departure_at) < now || b.status === 'cancelled',
  );

  function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function formatTime(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  function statusBadge(status) {
    const map = {
      active: { label: 'Actif', color: colors.success, bg: colors.successFaded },
      cancelled: { label: 'Annulé', color: colors.danger, bg: colors.dangerFaded },
      completed: { label: 'Terminé', color: colors.textMuted, bg: colors.divider },
      pending: { label: 'En attente', color: colors.warning, bg: colors.warningFaded },
      confirmed: { label: 'Confirmé', color: colors.success, bg: colors.successFaded },
    };
    return map[status] || map.active;
  }

  function renderDriverItem({ item }) {
    const isPast = new Date(item.departure_at) < now;
    const badge = statusBadge(isPast && item.status === 'active' ? 'completed' : item.status);

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('Trajets', { screen: 'TripDetail', params: { tripId: item.id } })}
      >
        <View style={styles.cardRow}>
          <View style={styles.routeCol}>
            <View style={styles.dotRow}>
              <View style={[styles.dot, { backgroundColor: colors.success }]} />
              <Text style={styles.cityText}>{item.origin}</Text>
            </View>
            <View style={styles.dotRow}>
              <View style={[styles.dot, { backgroundColor: colors.danger }]} />
              <Text style={styles.cityText}>{item.destination}</Text>
            </View>
          </View>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>
        </View>
        <View style={styles.cardMeta}>
          <View style={styles.metaItem}>
            <Icon name="calendar-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{formatDate(item.departure_at)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Icon name="time-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{formatTime(item.departure_at)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Icon name="people-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{item.seats} pl.</Text>
          </View>
          <View style={styles.metaItem}>
            <Icon name="pricetag-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{item.price} €</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  function renderBookingItem({ item }) {
    const isPast = new Date(item.departure_at) < now;
    const badge = statusBadge(item.status === 'cancelled' ? 'cancelled' : isPast ? 'completed' : item.status);

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('Trajets', { screen: 'TripDetail', params: { tripId: item.trip_id } })}
      >
        <View style={styles.cardRow}>
          <View style={styles.routeCol}>
            <View style={styles.dotRow}>
              <View style={[styles.dot, { backgroundColor: colors.success }]} />
              <Text style={styles.cityText}>{item.origin}</Text>
            </View>
            <View style={styles.dotRow}>
              <View style={[styles.dot, { backgroundColor: colors.danger }]} />
              <Text style={styles.cityText}>{item.destination}</Text>
            </View>
          </View>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>
        </View>
        <View style={styles.cardMeta}>
          <View style={styles.metaItem}>
            <Icon name="calendar-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{formatDate(item.departure_at)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Icon name="time-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{formatTime(item.departure_at)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Icon name="pricetag-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{item.price} €</Text>
          </View>
          {item.driver_name && (
            <View style={styles.metaItem}>
              <Icon name="person-outline" size={14} color={colors.textMuted} />
              <Text style={styles.metaText}>{item.driver_name}</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  const data = tab === 'driver' ? [...driverUpcoming, ...driverPast] : [...bookingsUpcoming, ...bookingsPast];
  const upcomingCount = tab === 'driver' ? driverUpcoming.length : bookingsUpcoming.length;
  const renderItem = tab === 'driver' ? renderDriverItem : renderBookingItem;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'driver' && styles.tabBtnActive]}
          onPress={() => setTab('driver')}
          activeOpacity={0.7}
        >
          <Icon name="car-sport" size={18} color={tab === 'driver' ? colors.primary : colors.textMuted} />
          <Text style={[styles.tabText, tab === 'driver' && styles.tabTextActive]}>
            Conducteur ({driverTrips.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'passenger' && styles.tabBtnActive]}
          onPress={() => setTab('passenger')}
          activeOpacity={0.7}
        >
          <Icon name="person" size={18} color={tab === 'passenger' ? colors.primary : colors.textMuted} />
          <Text style={[styles.tabText, tab === 'passenger' && styles.tabTextActive]}>
            Passager ({bookings.length})
          </Text>
        </TouchableOpacity>
      </View>

      {upcomingCount > 0 && (
        <View style={styles.upcomingBanner}>
          <Icon name="time" size={16} color={colors.primary} />
          <Text style={styles.upcomingText}>
            {upcomingCount} trajet{upcomingCount > 1 ? 's' : ''} à venir
          </Text>
        </View>
      )}

      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon
              name={tab === 'driver' ? 'car-sport-outline' : 'ticket-outline'}
              size={56}
              color={colors.textMuted}
            />
            <Text style={styles.emptyTitle}>
              {tab === 'driver' ? 'Aucun trajet proposé' : 'Aucune réservation'}
            </Text>
            <Text style={styles.emptySub}>
              {tab === 'driver'
                ? 'Proposez un trajet depuis l\'accueil !'
                : 'Réservez un trajet pour le voir ici.'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 4,
    ...shadows.card,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 11,
  },
  tabBtnActive: {
    backgroundColor: colors.primaryGhost,
  },
  tabText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  tabTextActive: { color: colors.primary },
  upcomingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: colors.primaryGhost,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  upcomingText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    ...shadows.card,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  routeCol: { gap: 6 },
  dotRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  cityText: { fontSize: 16, fontWeight: '700', color: colors.text },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  cardMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  empty: { alignItems: 'center', paddingTop: 60, gap: 8, paddingHorizontal: 20 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySub: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
});
