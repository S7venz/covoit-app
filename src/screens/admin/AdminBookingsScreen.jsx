import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { getAdminBookings } from '../../lib/api';
import { colors, shadows } from '../../lib/theme';

export default function AdminBookingsScreen() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);
  async function load() {
    try {
      setBookings(await getAdminBookings());
    } catch {
    } finally {
      setLoading(false);
    }
  }

  const statusStyle = {
    pending: { bg: colors.warningFaded, color: colors.warning, icon: 'hourglass' },
    confirmed: { bg: colors.successFaded, color: colors.success, icon: 'checkmark-circle' },
    cancelled: { bg: colors.dangerFaded, color: colors.danger, icon: 'close-circle' },
  };

  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );

  return (
    <FlatList
      data={bookings}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      ListEmptyComponent={
        <View style={styles.center}>
          <Icon name="document-text-outline" size={44} color={colors.textMuted} />
          <Text style={styles.empty}>Aucune réservation</Text>
        </View>
      }
      renderItem={({ item }) => {
        const s = statusStyle[item.status] || statusStyle.pending;
        return (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.route}>
                {item.origin} → {item.destination}
              </Text>
              <View style={[styles.badge, { backgroundColor: s.bg }]}>
                <Icon name={s.icon} size={12} color={s.color} />
                <Text style={[styles.badgeText, { color: s.color }]}>{item.status}</Text>
              </View>
            </View>
            <View style={styles.metaRow}>
              <Icon name="person-outline" size={14} color={colors.textMuted} />
              <Text style={styles.meta}>Passager: {item.passenger_name}</Text>
            </View>
            <View style={styles.metaRow}>
              <Icon name="car-sport-outline" size={14} color={colors.textMuted} />
              <Text style={styles.meta}>Conducteur: {item.driver_name}</Text>
            </View>
            <View style={styles.metaRow}>
              <Icon name="calendar-outline" size={14} color={colors.textMuted} />
              <Text style={styles.meta}>
                {new Date(item.departure_at).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 24, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 10 },
  empty: { fontSize: 16, color: colors.textMuted },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    ...shadows.card,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  route: { fontSize: 15, fontWeight: '700', color: colors.text, flex: 1 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  meta: { fontSize: 14, color: colors.textSecondary },
});
