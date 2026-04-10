import React from 'react';
import { FlatList, View, Text, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import TripCard from '../components/TripCard';
import OfflineBanner from '../components/OfflineBanner';
import { TripListSkeleton } from '../components/TripCardSkeleton';
import { useTrips } from '../hooks/useTrips';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { colors } from '../lib/theme';

export default function TripsScreen() {
  const navigation = useNavigation();
  const { trips, loading, error, isFromCache, reload } = useTrips();
  const isConnected = useNetworkStatus();

  if (loading) {
    return <TripListSkeleton count={5} />;
  }

  if (error && trips.length === 0) {
    return (
      <View style={styles.center}>
        <Icon name="cloud-offline-outline" size={48} color={colors.textMuted} />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={reload}>
          <Icon name="refresh" size={16} color={colors.textInverse} />
          <Text style={styles.retryText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <OfflineBanner isOffline={!isConnected} isFromCache={isFromCache} />
      <FlatList
        data={trips}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TripCard
            trip={item}
            onPress={() => navigation.navigate('TripDetail', { tripId: item.id })}
          />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.center}>
            <Icon name="car-sport-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>Aucun trajet disponible</Text>
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={reload} colors={[colors.primary]} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 24 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  errorText: { fontSize: 16, color: colors.danger, textAlign: 'center' },
  retryBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: { color: colors.textInverse, fontWeight: '600', fontSize: 15 },
  emptyText: { fontSize: 16, color: colors.textSecondary },
});
