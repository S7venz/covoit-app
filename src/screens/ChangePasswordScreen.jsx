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
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { changePassword } from '../lib/api';
import { colors, shadows } from '../lib/theme';

export default function ChangePasswordScreen({ navigation }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleChange() {
    if (!currentPassword || !newPassword) {
      return Alert.alert('Erreur', 'Veuillez remplir tous les champs');
    }
    if (newPassword.length < 6) {
      return Alert.alert('Erreur', 'Le nouveau mot de passe doit faire au moins 6 caractères');
    }
    if (newPassword !== confirmPassword) {
      return Alert.alert('Erreur', 'Les mots de passe ne correspondent pas');
    }

    setLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      Alert.alert('Mot de passe modifié', 'Votre mot de passe a été mis à jour.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert('Erreur', err.message);
    } finally {
      setLoading(false);
    }
  }

  function renderInput(icon, label, value, onChange, options = {}) {
    return (
      <View style={styles.inputGroup}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.inputWrap}>
          <Icon name={icon} size={18} color={colors.textMuted} style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholderTextColor={colors.textMuted}
            secureTextEntry={!showPassword}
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
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="shield-checkmark" size={18} color={colors.primary} />
            <Text style={styles.cardTitle}>Changer le mot de passe</Text>
          </View>

          {renderInput('lock-closed-outline', 'Mot de passe actuel', currentPassword, setCurrentPassword, {
            placeholder: '••••••••',
          })}
          {renderInput('key-outline', 'Nouveau mot de passe', newPassword, setNewPassword, {
            placeholder: 'Min. 6 caractères',
          })}
          {renderInput('key-outline', 'Confirmer', confirmPassword, setConfirmPassword, {
            placeholder: '••••••••',
          })}

          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            style={styles.toggleBtn}
          >
            <Icon
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={16}
              color={colors.primary}
            />
            <Text style={styles.toggleText}>
              {showPassword ? 'Masquer' : 'Afficher'} les mots de passe
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, loading && { opacity: 0.7 }]}
          onPress={handleChange}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="checkmark-circle" size={20} color={colors.textInverse} />
              <Text style={styles.submitBtnText}>Modifier</Text>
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
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryGhost,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputIcon: { marginLeft: 14 },
  input: { flex: 1, paddingHorizontal: 10, paddingVertical: 12, fontSize: 15, color: colors.text },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-end',
  },
  toggleText: { fontSize: 13, color: colors.primary, fontWeight: '500' },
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
