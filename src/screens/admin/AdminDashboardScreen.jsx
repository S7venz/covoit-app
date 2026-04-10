import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { getAdminStats } from '../../lib/api';
import { colors, shadows } from '../../lib/theme';

export default function AdminDashboardScreen({ navigation }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);
  async function loadStats() {
    try {
      setStats(await getAdminStats());
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadStats();
  }, []);

  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );

  const statCards = [
    {
      icon: 'people',
      label: 'Utilisateurs',
      value: stats?.users || 0,
      bg: colors.primaryFaded,
      color: colors.primary,
    },
    {
      icon: 'car-sport',
      label: 'Trajets actifs',
      value: stats?.activeTrips || 0,
      bg: colors.successFaded,
      color: colors.success,
    },
    {
      icon: 'document-text',
      label: 'Réservations',
      value: stats?.bookings || 0,
      bg: colors.warningFaded,
      color: colors.warning,
    },
    {
      icon: 'hourglass',
      label: 'En attente',
      value: stats?.pendingBookings || 0,
      bg: colors.dangerFaded,
      color: colors.danger,
    },
  ];

  const navItems = [
    {
      icon: 'people',
      title: 'Utilisateurs',
      sub: `${stats?.users || 0} inscrits`,
      screen: 'AdminUsers',
    },
    {
      icon: 'car-sport',
      title: 'Trajets',
      sub: `${stats?.trips || 0} au total`,
      screen: 'AdminTrips',
    },
    {
      icon: 'document-text',
      title: 'Réservations',
      sub: `${stats?.bookings || 0} au total`,
      screen: 'AdminBookings',
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
      }
    >
      <Text style={styles.title}>Tableau de bord</Text>

      <View style={styles.grid}>
        {statCards.map((s, i) => (
          <View key={i} style={[styles.statCard, { backgroundColor: s.bg }]}>
            <Icon name={s.icon} size={22} color={s.color} />
            <Text style={[styles.statNum, { color: s.color }]}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {navItems.map((item, i) => (
        <TouchableOpacity
          key={i}
          style={styles.navCard}
          onPress={() => navigation.navigate(item.screen)}
        >
          <View style={styles.navLeft}>
            <View style={styles.navIconWrap}>
              <Icon name={item.icon} size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.navTitle}>{item.title}</Text>
              <Text style={styles.navSub}>{item.sub}</Text>
            </View>
          </View>
          <Icon name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  statCard: { width: '48%', borderRadius: 16, padding: 18, alignItems: 'center', gap: 4 },
  statNum: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  navCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    ...shadows.card,
  },
  navLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  navIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primaryFaded,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  navSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
});
