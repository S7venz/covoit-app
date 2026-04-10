import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../lib/AuthContext';
import { useTrips } from '../hooks/useTrips';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { colors, shadows } from '../lib/theme';
import TripCard from '../components/TripCard';
import OfflineBanner from '../components/OfflineBanner';
import { TripListSkeleton } from '../components/TripCardSkeleton';

export default function HomeScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { trips, loading, error, isFromCache, reload } = useTrips();
  const isConnected = useNetworkStatus();

  const firstName = user?.full_name?.split(' ')[0] || 'Voyageur';

  function renderHeader() {
    return (
      <>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>Bonjour {firstName}</Text>
              <Text style={styles.title}>Où allez-vous ?</Text>
            </View>
            <View style={styles.headerActions}>
              {user?.role === 'admin' && (
                <View style={styles.adminTag}>
                  <Icon name="shield-checkmark" size={12} color={colors.textInverse} />
                </View>
              )}
              <TouchableOpacity
                onPress={() => navigation.navigate('CreateTrip')}
                style={styles.headerBtn}
              >
                <Icon name="add" size={22} color={colors.textInverse} />
              </TouchableOpacity>
            </View>
          </View>
          <TouchableOpacity
            style={styles.searchBar}
            onPress={() => navigation.navigate('Search')}
            activeOpacity={0.8}
          >
            <Icon name="search" size={18} color="rgba(255,255,255,0.5)" />
            <Text style={styles.searchPlaceholder}>Rechercher un trajet...</Text>
          </TouchableOpacity>
        </View>

        <OfflineBanner isOffline={!isConnected} isFromCache={isFromCache} />

        {!loading && trips.length > 0 && (
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Icon name="car-sport" size={20} color={colors.primary} />
              <Text style={styles.statNum}>{trips.length}</Text>
              <Text style={styles.statLabel}>Trajets</Text>
            </View>
            <View style={styles.statCard}>
              <Icon name="people" size={20} color={colors.primary} />
              <Text style={styles.statNum}>
                {trips.reduce((s, t) => s + (Number(t.seats) || 0), 0)}
              </Text>
              <Text style={styles.statLabel}>Places</Text>
            </View>
            <View style={styles.statCard}>
              <Icon name="pricetag" size={20} color={colors.primary} />
              <Text style={styles.statNum}>{Math.min(...trips.map((t) => Number(t.price)))} €</Text>
              <Text style={styles.statLabel}>Dès</Text>
            </View>
          </View>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Icon name="alert-circle" size={20} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={reload}>
              <Text style={styles.retryText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.sectionTitle}>Trajets disponibles</Text>
      </>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      {loading ? (
        <>
          {renderHeader()}
          <TripListSkeleton count={4} />
        </>
      ) : (
        <FlatList
          data={trips}
          ListHeaderComponent={renderHeader}
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: 20 }}>
              <TripCard
                trip={item}
                onPress={() => navigation.navigate('TripDetail', { tripId: item.id })}
              />
            </View>
          )}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Icon name="car-sport-outline" size={56} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>Aucun trajet disponible</Text>
              <Text style={styles.emptySub}>Revenez plus tard ou proposez un trajet !</Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={false} onRefresh={reload} colors={[colors.primary]} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    backgroundColor: colors.primary,
    paddingTop: 50,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greeting: { fontSize: 15, color: 'rgba(255,255,255,0.75)', fontWeight: '500' },
  title: { fontSize: 28, fontWeight: '800', color: colors.textInverse, marginTop: 4 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  adminTag: {
    backgroundColor: colors.admin,
    padding: 6,
    borderRadius: 10,
  },
  headerBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    padding: 8,
    borderRadius: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 18,
  },
  searchPlaceholder: { color: 'rgba(255,255,255,0.5)', fontSize: 15 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 20, marginTop: -14, gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 4,
    ...shadows.card,
  },
  statNum: { fontSize: 20, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    paddingHorizontal: 24,
    marginTop: 22,
    marginBottom: 14,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginTop: 12,
    backgroundColor: colors.dangerFaded,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { flex: 1, fontSize: 13, color: colors.danger, fontWeight: '500' },
  retryText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  listContent: { paddingBottom: 24 },
  empty: { alignItems: 'center', paddingTop: 60, gap: 8, paddingHorizontal: 20 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySub: { fontSize: 14, color: colors.textMuted },
});
