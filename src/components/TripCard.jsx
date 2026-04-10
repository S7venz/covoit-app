import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import StarRating from './StarRating';
import { getDriverRating, getBaseUrl } from '../lib/api';
import { colors, shadows } from '../lib/theme';

function TripCard({ trip, onPress }) {
  const [rating, setRating] = useState(null);

  useEffect(() => {
    if (trip.driver_id) {
      getDriverRating(trip.driver_id)
        .then(setRating)
        .catch(() => {});
    }
  }, [trip.driver_id]);
  const date = new Date(trip.departure_at);
  const formattedDate = date.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const formattedTime = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const p = Number(trip.price);
  const priceColor = p < 10 ? colors.success : p <= 20 ? colors.warning : colors.danger;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.route}>
        <View style={styles.routeLeft}>
          <View style={styles.dotLine}>
            <View style={[styles.dot, { backgroundColor: colors.success }]} />
            <View style={styles.line} />
            <View style={[styles.dot, { backgroundColor: colors.danger }]} />
          </View>
          <View style={styles.cities}>
            <View>
              <Text style={styles.city}>{trip.origin}</Text>
              {trip.origin_address ? (
                <Text style={styles.address}>{trip.origin_address}</Text>
              ) : null}
            </View>
            <View>
              <Text style={styles.city}>{trip.destination}</Text>
              {trip.destination_address ? (
                <Text style={styles.address}>{trip.destination_address}</Text>
              ) : null}
            </View>
          </View>
        </View>
        <View style={[styles.priceBadge, { backgroundColor: priceColor + '15' }]}>
          <Text style={[styles.priceText, { color: priceColor }]}>{trip.price} €</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.footer}>
        <View style={styles.footerItem}>
          <Icon name="calendar-outline" size={14} color={colors.textMuted} />
          <Text style={styles.footerLabel}>{formattedDate}</Text>
        </View>
        <View style={styles.footerItem}>
          <Icon name="time-outline" size={14} color={colors.textMuted} />
          <Text style={styles.footerLabel}>{formattedTime}</Text>
        </View>
        <View style={styles.footerItem}>
          <Icon name="people-outline" size={14} color={colors.textMuted} />
          <Text style={styles.footerLabel}>
            {trip.seats} place{trip.seats > 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {trip.driver_name && (
        <View style={styles.driver}>
          {trip.driver_avatar ? (
            <Image source={{ uri: `${getBaseUrl()}${trip.driver_avatar}` }} style={styles.driverAvatarImg} />
          ) : (
            <View style={styles.driverAvatar}>
              <Text style={styles.driverInitial}>{trip.driver_name.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <Text style={styles.driverName}>{trip.driver_name}</Text>
          {rating?.average ? (
            <View style={styles.ratingRow}>
              <StarRating rating={rating.average} readonly size={14} />
              <Text style={styles.ratingText}>{rating.average}</Text>
            </View>
          ) : null}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 20,
    marginBottom: 14,
    ...shadows.card,
  },
  route: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routeLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  dotLine: {
    alignItems: 'center',
    marginRight: 14,
    justifyContent: 'space-between',
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  line: { width: 2, flex: 1, backgroundColor: colors.border, marginVertical: 2 },
  cities: { justifyContent: 'space-between', gap: 8 },
  city: { fontSize: 16, fontWeight: '600', color: colors.text },
  address: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  priceBadge: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  priceText: { fontSize: 18, fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: 14 },
  footer: { flexDirection: 'row', justifyContent: 'space-between' },
  footerItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  footerLabel: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  driver: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  driverAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  driverAvatarImg: { width: 28, height: 28, borderRadius: 14, marginRight: 8 },
  driverInitial: { color: colors.textInverse, fontSize: 13, fontWeight: '700' },
  driverName: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  ratingText: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
});

export default TripCard;
