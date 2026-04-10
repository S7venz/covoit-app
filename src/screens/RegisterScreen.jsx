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
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../lib/AuthContext';
import { colors, shadows } from '../lib/theme';

export default function RegisterScreen({ navigation }) {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!fullName || !email || !password)
      return Alert.alert('Erreur', 'Nom, email et mot de passe requis');
    if (password.length < 6) return Alert.alert('Erreur', 'Min. 6 caractères');
    if (password !== confirmPassword)
      return Alert.alert('Erreur', 'Les mots de passe ne correspondent pas');
    setLoading(true);
    try {
      await signUp(
        email.trim().toLowerCase(),
        password,
        fullName.trim(),
        phone.trim() || undefined,
      );
      Alert.alert('Bienvenue !', 'Compte créé avec succès');
    } catch (err) {
      Alert.alert('Inscription échouée', err.message);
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
            {...options}
          />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Icon name="person-add" size={32} color={colors.textInverse} />
          <Text style={styles.title}>Créer un compte</Text>
          <Text style={styles.subtitle}>Rejoignez CovoitApp</Text>
        </View>

        <View style={styles.form}>
          {renderInput('person-outline', 'Nom complet *', fullName, setFullName, {
            placeholder: 'Jean Dupont',
          })}
          {renderInput('mail-outline', 'Email *', email, setEmail, {
            placeholder: 'jean@email.com',
            keyboardType: 'email-address',
            autoCapitalize: 'none',
          })}
          {renderInput('call-outline', 'Téléphone', phone, setPhone, {
            placeholder: '06 12 34 56 78',
            keyboardType: 'phone-pad',
          })}
          {renderInput('lock-closed-outline', 'Mot de passe *', password, setPassword, {
            placeholder: 'Min. 6 caractères',
            secureTextEntry: true,
          })}
          {renderInput('lock-closed-outline', 'Confirmer *', confirmPassword, setConfirmPassword, {
            placeholder: '••••••••',
            secureTextEntry: true,
          })}

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <View style={styles.buttonInner}>
                <Text style={styles.buttonText}>Créer mon compte</Text>
                <Icon name="arrow-forward" size={18} color={colors.textInverse} />
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.linkButton}>
            <Text style={styles.linkText}>
              Déjà un compte ? <Text style={styles.linkBold}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 40 },
  header: {
    backgroundColor: colors.primary,
    paddingTop: 60,
    paddingBottom: 36,
    alignItems: 'center',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  title: { fontSize: 26, fontWeight: '800', color: colors.textInverse, marginTop: 10 },
  subtitle: { fontSize: 15, color: 'rgba(255,255,255,0.65)', marginTop: 4 },
  form: { paddingHorizontal: 28, paddingTop: 28 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputIcon: { marginLeft: 16 },
  input: { flex: 1, paddingHorizontal: 12, paddingVertical: 14, fontSize: 16, color: colors.text },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    ...shadows.button,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { color: colors.textInverse, fontSize: 17, fontWeight: '700' },
  linkButton: { alignItems: 'center', marginTop: 24 },
  linkText: { fontSize: 15, color: colors.textSecondary },
  linkBold: { color: colors.primary, fontWeight: '700' },
});
