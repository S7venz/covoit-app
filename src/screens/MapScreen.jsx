import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Animated,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Icon from 'react-native-vector-icons/Ionicons';
import Geolocation from '@react-native-community/geolocation';
import { fetchTrips, getBaseUrl } from '../lib/api';
import { requestLocationPermission } from '../lib/permissions';
import { colors, shadows } from '../lib/theme';

export default function MapScreen({ navigation }) {
  const webRef = useRef(null);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const slideAnim = useRef(new Animated.Value(200)).current;
  const [routeInfo, setRouteInfo] = useState(null);

  useEffect(() => {
    loadTrips();
  }, []);

  useEffect(() => {
    Animated[selectedTrip ? 'spring' : 'timing'](slideAnim, {
      toValue: selectedTrip ? 0 : 200,
      useNativeDriver: true,
      ...(selectedTrip ? { tension: 80, friction: 12 } : { duration: 200 }),
    }).start();
  }, [selectedTrip]);

  async function loadTrips() {
    try {
      const data = await fetchTrips();
      setTrips(data.filter((t) => t.origin_lat && t.origin_lng));
    } catch {
    } finally {
      setLoading(false);
    }
  }

  function handleCardPress() {
    if (selectedTrip) {
      navigation.navigate('Trajets', { screen: 'TripDetail', params: { tripId: selectedTrip.id } });
    }
  }

  function handleRecenter() {
    setSelectedTrip(null);
    setRouteInfo(null);
    webRef.current?.injectJavaScript('clearAll(); map.setView([46.6, 1.9], 6); true;');
  }

  async function centerOnUser() {
    const perm = await requestLocationPermission();
    if (!perm) return;
    Geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        webRef.current?.injectJavaScript(`
          if (window._userMarker) map.removeLayer(window._userMarker);
          window._userMarker = L.marker([${latitude}, ${longitude}], {
            icon: L.divIcon({
              className: '',
              html: '<div style="background:#3B82F6;width:18px;height:18px;border-radius:50%;border:3px solid white;box-shadow:0 0 8px rgba(59,130,246,0.5)"></div>',
              iconSize: [18, 18], iconAnchor: [9, 9],
            })
          }).addTo(map).bindTooltip('Ma position', { direction: 'top', offset: [0, -10] });
          map.setView([${latitude}, ${longitude}], 12, { animate: true });
          true;
        `);
      },
      () => {},
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  }

  const fetchAndDrawRoute = useCallback(async (trip) => {
    if (!trip.destination_lat || !trip.destination_lng) return;
    const {
      origin_lat: oLat,
      origin_lng: oLng,
      destination_lat: dLat,
      destination_lng: dLng,
    } = trip;

    // Show placeholder line immediately
    webRef.current?.injectJavaScript(`
      showPlaceholder(${oLat}, ${oLng}, ${dLat}, ${dLng});
      true;
    `);

    try {
      const base = getBaseUrl();
      const url = `${base}/api/route?oLat=${oLat}&oLng=${oLng}&dLat=${dLat}&dLng=${dLng}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data?.routes?.length > 0) {
        const route = data.routes[0];
        const coords = route.geometry.coordinates.map((p) => [p[1], p[0]]);
        const km = (route.distance / 1000).toFixed(0);
        const min = Math.round(route.duration / 60);

        webRef.current?.injectJavaScript(`
          drawRoute(${JSON.stringify(coords)});
          true;
        `);
        setRouteInfo({ distance: km, duration: min });
      }
    } catch (e) {
      console.warn('Route error:', e.message);
    }
  }, []);

  function onMessage(event) {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'marker') {
        const trip = trips[data.index];
        setSelectedTrip(trip);
        setRouteInfo(null);
        fetchAndDrawRoute(trip);
      }
      if (data.type === 'deselect') {
        setSelectedTrip(null);
        setRouteInfo(null);
      }
    } catch {}
  }

  const priceColor = (price) => {
    const p = Number(price);
    if (p < 10) return colors.success;
    if (p <= 20) return colors.warning;
    return colors.danger;
  };

  // Memoize HTML so the WebView never reloads on state changes
  const html = useMemo(() => {
    const markersJs = trips
      .map(
        (t, i) => `
      L.marker([${t.origin_lat}, ${t.origin_lng}], {
        icon: L.divIcon({
          className: '',
          html: '<div style="background:#7C3AED;width:32px;height:32px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(124,58,237,0.4)"><svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/></svg></div>',
          iconSize: [32, 32],
          iconAnchor: [16, 32],
        })
      }).addTo(map)
      .bindTooltip('${(t.origin_address || t.origin).replace(
        /'/g,
        "\\'",
      )}', { direction: 'top', offset: [0, -20] })
      .on('click', function() {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'marker', index: ${i} }));
      });
    `,
      )
      .join('\n');

    return `
<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  * { margin: 0; padding: 0; }
  #map { width: 100vw; height: 100vh; }
  .leaflet-control-attribution { display: none !important; }
</style>
</head><body>
<div id="map"></div>
<script>
  var map = L.map('map', { zoomControl: false }).setView([46.6, 1.9], 6);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { maxZoom: 19 }).addTo(map);

  var tripLayer = null;

  function clearAll() {
    if (tripLayer) { map.removeLayer(tripLayer); tripLayer = null; }
  }

  function showPlaceholder(oLat, oLng, dLat, dLng) {
    clearAll();
    tripLayer = L.layerGroup();
    L.polyline([[oLat,oLng],[dLat,dLng]], { color: '#7C3AED', weight: 3, dashArray: '10,8', opacity: 0.5 }).addTo(tripLayer);
    tripLayer.addTo(map);
    var bounds = L.latLngBounds([[oLat,oLng],[dLat,dLng]]);
    map.fitBounds(bounds, { padding: [50, 50], animate: true });
  }

  function drawRoute(coords) {
    clearAll();
    tripLayer = L.layerGroup();
    L.polyline(coords, { color: '#7C3AED', weight: 7, opacity: 0.15, lineCap: 'round', lineJoin: 'round' }).addTo(tripLayer);
    L.polyline(coords, { color: '#7C3AED', weight: 4, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(tripLayer);
    tripLayer.addTo(map);

    var bounds = L.latLngBounds(coords);
    map.fitBounds(bounds, { padding: [50, 50], animate: true });
  }

  ${markersJs}

  map.on('click', function() {
    clearAll();
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'deselect' }));
  });
</script>
</body></html>`;
  }, [trips]);

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        ref={webRef}
        source={{ html }}
        style={styles.map}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        androidLayerType="hardware"
        geolocationEnabled={true}
        onShouldStartLoadWithRequest={() => true}
      />

      <View style={styles.header}>
        <View style={styles.headerCard}>
          <Icon name="map" size={20} color={colors.primary} />
          <Text style={styles.headerTitle}>
            {trips.length} trajet{trips.length !== 1 ? 's' : ''} sur la carte
          </Text>
        </View>
      </View>

      <TouchableOpacity style={styles.recenterBtn} onPress={handleRecenter} activeOpacity={0.8}>
        <Icon name="locate" size={22} color={colors.primary} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.geoBtn} onPress={centerOnUser} activeOpacity={0.8}>
        <Icon name="navigate" size={22} color={colors.info} />
      </TouchableOpacity>

      {selectedTrip && (
        <Animated.View style={[styles.cardContainer, { transform: [{ translateY: slideAnim }] }]}>
          <TouchableOpacity style={styles.tripCard} onPress={handleCardPress} activeOpacity={0.9}>
            <View style={styles.cardTop}>
              <View style={styles.routeRow}>
                <View style={styles.dotCol}>
                  <View style={[styles.dot, { backgroundColor: colors.success }]} />
                  <View style={styles.dotLine} />
                  <View style={[styles.dot, { backgroundColor: colors.danger }]} />
                </View>
                <View style={styles.routeCities}>
                  <View>
                    <Text style={styles.cityText}>{selectedTrip.origin}</Text>
                    {selectedTrip.origin_address ? (
                      <Text style={styles.addressText}>{selectedTrip.origin_address}</Text>
                    ) : null}
                  </View>
                  <View>
                    <Text style={styles.cityText}>{selectedTrip.destination}</Text>
                    {selectedTrip.destination_address ? (
                      <Text style={styles.addressText}>{selectedTrip.destination_address}</Text>
                    ) : null}
                  </View>
                </View>
              </View>
              <View
                style={[
                  styles.pricePill,
                  { backgroundColor: priceColor(selectedTrip.price) + '18' },
                ]}
              >
                <Text style={[styles.priceText, { color: priceColor(selectedTrip.price) }]}>
                  {selectedTrip.price} €
                </Text>
              </View>
            </View>

            {routeInfo && (
              <View style={styles.routeInfoBar}>
                <View style={styles.routeInfoItem}>
                  <Icon name="navigate" size={14} color={colors.primary} />
                  <Text style={styles.routeInfoText}>{routeInfo.distance} km</Text>
                </View>
                <View style={styles.routeInfoItem}>
                  <Icon name="time" size={14} color={colors.primary} />
                  <Text style={styles.routeInfoText}>
                    {routeInfo.duration >= 60
                      ? `${Math.floor(routeInfo.duration / 60)}h${String(
                          routeInfo.duration % 60,
                        ).padStart(2, '0')}`
                      : `${routeInfo.duration} min`}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.cardDivider} />

            <View style={styles.cardBottom}>
              <View style={styles.cardInfo}>
                <Icon name="calendar-outline" size={14} color={colors.textMuted} />
                <Text style={styles.cardInfoText}>
                  {new Date(selectedTrip.departure_at).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </Text>
              </View>
              <View style={styles.cardInfo}>
                <Icon name="time-outline" size={14} color={colors.textMuted} />
                <Text style={styles.cardInfoText}>
                  {new Date(selectedTrip.departure_at).toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
              <View style={styles.cardInfo}>
                <Icon name="people-outline" size={14} color={colors.textMuted} />
                <Text style={styles.cardInfoText}>{selectedTrip.seats} places</Text>
              </View>
            </View>

            <View style={styles.cardAction}>
              <Text style={styles.cardActionText}>Voir le détail</Text>
              <Icon name="arrow-forward" size={16} color={colors.primary} />
            </View>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  header: { position: 'absolute', top: 50, left: 16, right: 16 },
  headerCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...shadows.card,
  },
  headerTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  recenterBtn: {
    position: 'absolute',
    right: 16,
    bottom: 290,
    backgroundColor: colors.card,
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.card,
  },
  geoBtn: {
    position: 'absolute',
    right: 16,
    bottom: 236,
    backgroundColor: colors.card,
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.card,
  },
  cardContainer: { position: 'absolute', bottom: 24, left: 16, right: 16 },
  tripCard: { backgroundColor: colors.card, borderRadius: 20, padding: 20, ...shadows.button },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  routeRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  dotCol: { alignItems: 'center', marginRight: 12, justifyContent: 'space-between' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dotLine: { width: 2, height: 20, backgroundColor: colors.border, marginVertical: 2 },
  routeCities: { justifyContent: 'space-between', gap: 6 },
  cityText: { fontSize: 16, fontWeight: '700', color: colors.text },
  addressText: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  pricePill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12 },
  priceText: { fontSize: 18, fontWeight: '800' },
  routeInfoBar: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 12,
    backgroundColor: colors.primaryGhost,
    borderRadius: 10,
    padding: 10,
  },
  routeInfoItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  routeInfoText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  cardDivider: { height: 1, backgroundColor: colors.divider, marginVertical: 12 },
  cardBottom: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  cardInfo: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cardInfoText: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  cardAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  cardActionText: { fontSize: 15, fontWeight: '700', color: colors.primary },
});
