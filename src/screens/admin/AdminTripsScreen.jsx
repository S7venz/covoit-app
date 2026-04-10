import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { getAdminTrips, deleteAdminTrip } from '../../lib/api';
import { colors, shadows } from '../../lib/theme';

export default function AdminTripsScreen() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);
  async function load() {
    try {
      setTrips(await getAdminTrips());
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  }

  function handleDelete(trip) {
    Alert.alert('Supprimer', `${trip.origin} → ${trip.destination} ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAdminTrip(trip.id);
            load();
          } catch (e) {
            Alert.alert('Erreur', e.message);
          }
        },
      },
    ]);
  }

  const statusStyle = {
    active: { color: colors.success, icon: 'checkmark-circle' },
    cancelled: { color: colors.danger, icon: 'close-circle' },
    completed: { color: colors.textMuted, icon: 'checkmark-done-circle' },
  };

  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );

  return (
    <FlatList
      data={trips}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => {
        const s = statusStyle[item.status] || statusStyle.active;
        return (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.route}>
                {item.origin} → {item.destination}
              </Text>
              <View style={[styles.statusBadge, { backgroundColor: s.color + '18' }]}>
                <Icon name={s.icon} size={12} color={s.color} />
                <Text style={[styles.statusText, { color: s.color }]}>{item.status}</Text>
              </View>
            </View>
            <Text style={styles.meta}>
              {item.driver_name} · {item.seats} places · {item.price} €
            </Text>
            <Text style={styles.date}>
              {new Date(item.departure_at).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
              <Icon name="trash-outline" size={14} color={colors.danger} />
              <Text style={styles.deleteBtnText}>Supprimer</Text>
            </TouchableOpacity>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 24, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  route: { fontSize: 16, fontWeight: '700', color: colors.text, flex: 1 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusText: { fontSize: 12, fontWeight: '600' },
  meta: { fontSize: 14, color: colors.textSecondary, marginBottom: 4 },
  date: { fontSize: 13, color: colors.textMuted },
  deleteBtn: {
    marginTop: 10,
    alignSelf: 'flex-end',
    backgroundColor: colors.dangerFaded,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deleteBtnText: { color: colors.danger, fontWeight: '600', fontSize: 13 },
});
