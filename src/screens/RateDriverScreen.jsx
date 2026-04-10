import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import StarRating from '../components/StarRating';
import { rateDriver } from '../lib/api';
import { colors, shadows } from '../lib/theme';

export default function RateDriverScreen() {
  const { tripId, driverId, driverName } = useRoute().params;
  const navigation = useNavigation();
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (score === 0) {
      Alert.alert('Note manquante', 'Veuillez sélectionner une note (1 à 5 étoiles)');
      return;
    }
    try {
      setLoading(true);
      await rateDriver(tripId, driverId, score, comment.trim() || undefined);
      Alert.alert('Merci !', 'Votre note a bien été prise en compte.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert('Erreur', err.message);
    } finally {
      setLoading(false);
    }
  }

  const scoreLabels = ['', 'Très mauvais', 'Mauvais', 'Correct', 'Bien', 'Excellent'];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.headerCard}>
          <View style={styles.driverAvatar}>
            <Text style={styles.driverInitial}>{(driverName || '?').charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.title}>Noter {driverName}</Text>
          <Text style={styles.subtitle}>Votre trajet s'est-il bien passé ?</Text>
        </View>

        <View style={styles.starsCard}>
          <StarRating rating={score} onRate={setScore} size={44} />
          <Text style={styles.scoreLabel}>
            {score > 0 ? `${score}/5 — ${scoreLabels[score]}` : 'Appuyez sur une étoile'}
          </Text>
        </View>

        <View style={styles.commentCard}>
          <Text style={styles.label}>Commentaire (optionnel)</Text>
          <TextInput
            style={styles.textArea}
            value={comment}
            onChangeText={setComment}
            placeholder="Décrivez votre expérience..."
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={4}
          />
        </View>

        <TouchableOpacity
          style={[styles.button, loading && { opacity: 0.6 }]}
          onPress={handleSubmit}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Icon name="send" size={18} color={colors.textInverse} />
          <Text style={styles.buttonText}>{loading ? 'Envoi...' : 'Envoyer ma note'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  headerCard: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    marginBottom: 16,
  },
  driverAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  driverInitial: { color: colors.textInverse, fontSize: 26, fontWeight: '700' },
  title: { fontSize: 22, fontWeight: '800', color: colors.textInverse, marginBottom: 6 },
  subtitle: { fontSize: 15, color: 'rgba(255,255,255,0.65)' },
  starsCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    ...shadows.card,
  },
  scoreLabel: { marginTop: 14, fontSize: 16, fontWeight: '700', color: colors.text },
  commentCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 20,
    marginBottom: 20,
    ...shadows.card,
  },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 10 },
  textArea: {
    backgroundColor: colors.primaryGhost,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: colors.text,
    height: 100,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.border,
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 40,
    ...shadows.button,
  },
  buttonText: { color: colors.textInverse, fontSize: 17, fontWeight: '700' },
});
