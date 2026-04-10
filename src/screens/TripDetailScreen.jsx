import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
  Share,
  Image,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { fetchTripById, bookTrip, getShareUrl, getDriverRating, getBaseUrl } from '../lib/api';
import StarRating from '../components/StarRating';
import { colors, shadows } from '../lib/theme';

export default function TripDetailScreen() {
  const { tripId } = useRoute().params;
  const navigation = useNavigation();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [driverRating, setDriverRating] = useState(null);

  useEffect(() => {
    fetchTripById(tripId)
      .then((t) => {
        setTrip(t);
        if (t.driver_id)
          getDriverRating(t.driver_id)
            .then(setDriverRating)
            .catch(() => {});
      })
      .catch((e) => Alert.alert('Erreur', e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (trip) {
      navigation.setOptions({
        headerRight: () => (
          <TouchableOpacity onPress={handleShare} style={{ padding: 4 }}>
            <Icon name="share-outline" size={22} color={colors.textInverse} />
          </TouchableOpacity>
        ),
      });
    }
  }, [trip]);

  async function handleShare() {
    if (!trip) return;
    const date = new Date(trip.departure_at);
    const dateStr = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    const timeStr = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const link = getShareUrl(trip.id);
    try {
      await Share.share({
        message: `🚗 CovoitApp — ${trip.origin} → ${trip.destination}\n📅 ${dateStr} à ${timeStr}\n💺 ${trip.seats} places · ${trip.price} €\n\nRéserve ton trajet :\n${link}`,
      });
    } catch {}
  }

  async function handleBook() {
    Alert.alert('Confirmer', 'Voulez-vous réserver ce trajet ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Réserver',
        onPress: async () => {
          setBooking(true);
          try {
            await bookTrip(tripId);
            Alert.alert('Réservation confirmée !', 'Vous recevrez les détails du conducteur.');
          } catch (e) {
            Alert.alert('Erreur', e.message);
          } finally {
            setBooking(false);
          }
        },
      },
    ]);
  }

  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  if (!trip)
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.textSecondary }}>Trajet introuvable</Text>
      </View>
    );

  const date = new Date(trip.departure_at);
  const formattedDate = date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={styles.flex}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.routeCard}>
          <View style={styles.routeRow}>
            <View style={styles.dotCol}>
              <View style={[styles.dot, { backgroundColor: '#34D399' }]} />
              <View style={styles.routeLine} />
              <View style={[styles.dot, { backgroundColor: '#F87171' }]} />
            </View>
            <View style={styles.citiesCol}>
              <View>
                <Text style={styles.cityLabel}>Départ</Text>
                <Text style={styles.cityName}>{trip.origin}</Text>
                {trip.origin_address ? (
                  <Text style={styles.cityAddress}>{trip.origin_address}</Text>
                ) : null}
              </View>
              <View>
                <Text style={styles.cityLabel}>Arrivée</Text>
                <Text style={styles.cityName}>{trip.destination}</Text>
                {trip.destination_address ? (
                  <Text style={styles.cityAddress}>{trip.destination_address}</Text>
                ) : null}
              </View>
            </View>
          </View>
        </View>

        <View style={styles.infoGrid}>
          {[
            { icon: 'calendar', value: formattedDate, label: 'Date' },
            { icon: 'time', value: formattedTime, label: 'Heure' },
            { icon: 'people', value: String(trip.seats), label: 'Places' },
            { icon: 'pricetag', value: `${trip.price} €`, label: 'Par place' },
          ].map((item, i) => (
            <View key={i} style={styles.infoCard}>
              <Icon name={item.icon} size={22} color={colors.primary} />
              <Text style={styles.infoValue}>{item.value}</Text>
              <Text style={styles.infoLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {trip.driver_name && (
          <View style={styles.driverCard}>
            {trip.driver_avatar ? (
              <Image source={{ uri: `${getBaseUrl()}${trip.driver_avatar}` }} style={styles.driverAvatarImg} />
            ) : (
              <View style={styles.driverAvatar}>
                <Text style={styles.driverInitial}>{trip.driver_name.charAt(0).toUpperCase()}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.driverName}>{trip.driver_name}</Text>
              {trip.driver_phone && <Text style={styles.driverPhone}>{trip.driver_phone}</Text>}
              {driverRating?.average ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 }}>
                  <StarRating rating={driverRating.average} readonly size={16} />
                  <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                    {driverRating.average} ({driverRating.count} avis)
                  </Text>
                </View>
              ) : (
                <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 4 }}>
                  Pas encore noté
                </Text>
              )}
            </View>
            {new Date(trip.departure_at) < new Date() && (
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('RateDriver', {
                    tripId: trip.id,
                    driverId: trip.driver_id,
                    driverName: trip.driver_name,
                  })
                }
                style={styles.rateBtn}
                activeOpacity={0.7}
              >
                <Icon name="star" size={16} color="#FFD700" />
                <Text style={styles.rateBtnText}>Noter</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {trip.description && (
          <View style={styles.descCard}>
            <Text style={styles.descTitle}>Description</Text>
            <Text style={styles.descText}>{trip.description}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomPrice}>{trip.price} €</Text>
          <Text style={styles.bottomLabel}>par place</Text>
        </View>
        <TouchableOpacity
          style={[styles.bookBtn, booking && { opacity: 0.7 }]}
          onPress={handleBook}
          disabled={booking}
          activeOpacity={0.8}
        >
          {booking ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="checkmark-circle" size={20} color={colors.textInverse} />
              <Text style={styles.bookBtnText}>Réserver</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  routeCard: { backgroundColor: colors.primary, margin: 16, borderRadius: 22, padding: 24 },
  routeRow: { flexDirection: 'row' },
  dotCol: { alignItems: 'center', marginRight: 16, paddingVertical: 4 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  routeLine: { width: 3, flex: 1, backgroundColor: 'rgba(255,255,255,0.25)', marginVertical: 4 },
  citiesCol: { flex: 1, justifyContent: 'space-between', minHeight: 80 },
  cityLabel: { fontSize: 12, color: 'rgba(255,255,255,0.55)', fontWeight: '500' },
  cityName: { fontSize: 22, fontWeight: '800', color: colors.textInverse, marginTop: 2 },
  cityAddress: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 10 },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    width: '47%',
    gap: 6,
    ...shadows.card,
  },
  infoValue: { fontSize: 15, fontWeight: '700', color: colors.text },
  infoLabel: { fontSize: 12, color: colors.textMuted },
  driverCard: {
    backgroundColor: colors.card,
    margin: 16,
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    ...shadows.card,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  driverAvatarImg: { width: 48, height: 48, borderRadius: 24, marginRight: 14 },
  driverInitial: { color: colors.textInverse, fontSize: 20, fontWeight: '700' },
  driverName: { fontSize: 17, fontWeight: '700', color: colors.text },
  driverPhone: { fontSize: 14, color: colors.textSecondary, marginTop: 3 },
  rateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF8E1',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  rateBtnText: { fontSize: 13, fontWeight: '700', color: '#F59E0B' },
  descCard: {
    backgroundColor: colors.card,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    padding: 18,
  },
  descTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 8 },
  descText: { fontSize: 15, color: colors.textSecondary, lineHeight: 22 },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  bottomPrice: { fontSize: 22, fontWeight: '800', color: colors.text },
  bottomLabel: { fontSize: 13, color: colors.textMuted },
  bookBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
    ...shadows.button,
  },
  bookBtnText: { color: colors.textInverse, fontSize: 17, fontWeight: '700' },
});
