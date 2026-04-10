import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { searchTrips } from '../lib/api';
import { colors, shadows } from '../lib/theme';
import TripCard from '../components/TripCard';
import CityAutocomplete from '../components/CityAutocomplete';

const SEARCH_KEY = 'covoitapp_last_search';

export default function SearchScreen() {
  const navigation = useNavigation();
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(SEARCH_KEY).then((v) => {
      if (v) {
        const { origin: o, destination: d } = JSON.parse(v);
        if (o) setOrigin(o);
        if (d) setDestination(d);
      }
    });
  }, []);

  async function handleSearch() {
    if (!origin && !destination) return Alert.alert('Recherche', 'Renseignez au moins une ville');
    setLoading(true);
    try {
      await AsyncStorage.setItem(SEARCH_KEY, JSON.stringify({ origin, destination }));
      setResults(await searchTrips(origin, destination));
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  }

  function handleClear() {
    setOrigin('');
    setDestination('');
    setResults(null);
    AsyncStorage.removeItem(SEARCH_KEY);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        <View style={styles.searchCard}>
          <Text style={styles.title}>Rechercher un trajet</Text>
          <CityAutocomplete
            value={origin}
            onChangeText={setOrigin}
            placeholder="Ville de départ"
            icon="location"
            iconColor={colors.primary}
          />
          <CityAutocomplete
            value={destination}
            onChangeText={setDestination}
            placeholder="Ville d'arrivée"
            icon="flag"
            iconColor={colors.danger}
          />
          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} activeOpacity={0.8}>
              {loading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Icon name="search" size={16} color={colors.textInverse} />
                  <Text style={styles.searchBtnText}>Rechercher</Text>
                </View>
              )}
            </TouchableOpacity>
            {results !== null && (
              <TouchableOpacity style={styles.clearBtn} onPress={handleClear}>
                <Icon name="close" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {results !== null && (
          <View style={styles.resultsSection}>
            <Text style={styles.resultsCount}>
              {results.length} résultat{results.length !== 1 ? 's' : ''}
            </Text>
            <FlatList
              data={results}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TripCard
                  trip={item}
                  onPress={() => navigation.navigate('TripDetail', { tripId: item.id })}
                />
              )}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Icon name="search-outline" size={44} color={colors.textMuted} />
                  <Text style={styles.emptyText}>Aucun trajet trouvé</Text>
                </View>
              }
            />
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  searchCard: {
    backgroundColor: colors.card,
    margin: 16,
    borderRadius: 20,
    padding: 22,
    ...shadows.card,
  },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 18 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  searchBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    ...shadows.button,
  },
  searchBtnText: { color: colors.textInverse, fontSize: 16, fontWeight: '700' },
  clearBtn: {
    backgroundColor: colors.primaryFaded,
    borderRadius: 14,
    width: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsSection: { flex: 1, paddingHorizontal: 16 },
  resultsCount: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 12 },
  emptyBox: { alignItems: 'center', paddingTop: 40, gap: 10 },
  emptyText: { fontSize: 16, color: colors.textSecondary },
});
