import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/Ionicons';
import { createTrip } from '../lib/api';
import { colors, shadows } from '../lib/theme';
import CityAutocomplete from '../components/CityAutocomplete';

export default function CreateTripScreen({ navigation }) {
  const [origin, setOrigin] = useState('');
  const [originAddress, setOriginAddress] = useState('');
  const [originCoords, setOriginCoords] = useState(null);
  const [destination, setDestination] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [destCoords, setDestCoords] = useState(null);
  const [departureDate, setDepartureDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [seats, setSeats] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const formattedDate = departureDate.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formattedTime = departureDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  function onDateChange(event) {
    setShowDatePicker(false);
    const timestamp = event?.nativeEvent?.timestamp;
    if (timestamp) {
      const selected = new Date(timestamp);
      const updated = new Date(departureDate);
      updated.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
      setDepartureDate(updated);
    }
  }

  function onTimeChange(event) {
    setShowTimePicker(false);
    const timestamp = event?.nativeEvent?.timestamp;
    if (timestamp) {
      const selected = new Date(timestamp);
      const updated = new Date(departureDate);
      updated.setHours(selected.getHours(), selected.getMinutes());
      setDepartureDate(updated);
    }
  }

  async function handleCreate() {
    if (!origin || !destination || !seats || !price)
      return Alert.alert('Erreur', 'Remplissez tous les champs obligatoires');

    if (departureDate <= new Date()) {
      return Alert.alert('Erreur', 'La date de départ doit être dans le futur');
    }

    if (parseInt(seats, 10) < 1 || parseInt(seats, 10) > 8) {
      return Alert.alert('Erreur', 'Le nombre de places doit être entre 1 et 8');
    }

    if (parseFloat(price) < 0) {
      return Alert.alert('Erreur', 'Le prix ne peut pas être négatif');
    }

    setLoading(true);
    try {
      await createTrip({
        origin,
        origin_address: originAddress || undefined,
        origin_lat: originCoords?.lat,
        origin_lng: originCoords?.lng,
        destination,
        destination_address: destinationAddress || undefined,
        destination_lat: destCoords?.lat,
        destination_lng: destCoords?.lng,
        departure_at: departureDate.toISOString(),
        seats: parseInt(seats, 10),
        price: parseFloat(price),
        description: description || undefined,
      });
      Alert.alert('Trajet créé !', 'Votre trajet est maintenant visible.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  }

  function renderField(icon, label, value, onChange, options = {}) {
    return (
      <View style={styles.inputGroup}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.inputWrap}>
          <Icon name={icon} size={16} color={colors.textMuted} style={{ marginLeft: 14 }} />
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholderTextColor={colors.textMuted}
            {...options}
          />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="navigate" size={18} color={colors.primary} />
            <Text style={styles.cardTitle}>Itinéraire</Text>
          </View>
          <Text style={styles.label}>Ville de départ *</Text>
          <CityAutocomplete
            value={origin}
            onChangeText={setOrigin}
            onSelect={(data) => setOriginCoords(data)}
            placeholder="Paris, Lyon, Marseille..."
            icon="location"
            iconColor={colors.primary}
          />
          {renderField('pin', 'Lieu de prise en charge', originAddress, setOriginAddress, {
            placeholder: 'Gare Part-Dieu, Place Bellecour...',
          })}

          <Text style={styles.label}>Ville d'arrivée *</Text>
          <CityAutocomplete
            value={destination}
            onChangeText={setDestination}
            onSelect={(data) => setDestCoords(data)}
            placeholder="Bordeaux, Toulouse..."
            icon="flag"
            iconColor={colors.danger}
          />
          {renderField('pin', 'Lieu de dépôt', destinationAddress, setDestinationAddress, {
            placeholder: 'Gare Saint-Jean, Centre-ville...',
          })}
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="calendar" size={18} color={colors.primary} />
            <Text style={styles.cardTitle}>Date et heure</Text>
          </View>
          <View style={styles.row}>
            <TouchableOpacity
              style={[styles.pickerBtn, { flex: 1 }]}
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.7}
            >
              <Icon name="calendar-outline" size={18} color={colors.primary} />
              <View>
                <Text style={styles.pickerLabel}>Date</Text>
                <Text style={styles.pickerValue}>{formattedDate}</Text>
              </View>
            </TouchableOpacity>
            <View style={{ width: 10 }} />
            <TouchableOpacity
              style={[styles.pickerBtn, { flex: 0.6 }]}
              onPress={() => setShowTimePicker(true)}
              activeOpacity={0.7}
            >
              <Icon name="time-outline" size={18} color={colors.primary} />
              <View>
                <Text style={styles.pickerLabel}>Heure</Text>
                <Text style={styles.pickerValue}>{formattedTime}</Text>
              </View>
            </TouchableOpacity>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={departureDate}
              mode="date"
              display="default"
              minimumDate={new Date()}
              onChange={onDateChange}
            />
          )}
          {showTimePicker && (
            <DateTimePicker
              value={departureDate}
              mode="time"
              display="default"
              is24Hour
              onChange={onTimeChange}
            />
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="information-circle" size={18} color={colors.primary} />
            <Text style={styles.cardTitle}>Détails</Text>
          </View>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              {renderField('people', 'Places *', seats, setSeats, {
                placeholder: '3',
                keyboardType: 'number-pad',
              })}
            </View>
            <View style={{ width: 10 }} />
            <View style={{ flex: 1 }}>
              {renderField('pricetag', 'Prix € *', price, setPrice, {
                placeholder: '15',
                keyboardType: 'decimal-pad',
              })}
            </View>
          </View>
          {renderField('chatbubble-outline', 'Description', description, setDescription, {
            placeholder: 'Infos complémentaires...',
            multiline: true,
            numberOfLines: 3,
          })}
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, loading && { opacity: 0.7 }]}
          onPress={handleCreate}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="checkmark-circle" size={20} color={colors.textInverse} />
              <Text style={styles.submitBtnText}>Publier le trajet</Text>
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 20,
    marginBottom: 14,
    ...shadows.card,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.primary },
  row: { flexDirection: 'row' },
  inputGroup: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryGhost,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { flex: 1, paddingHorizontal: 10, paddingVertical: 12, fontSize: 15, color: colors.text },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.primaryGhost,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '500' },
  pickerValue: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 2 },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 17,
    alignItems: 'center',
    marginTop: 4,
    ...shadows.button,
  },
  submitBtnText: { color: colors.textInverse, fontSize: 17, fontWeight: '700' },
});
