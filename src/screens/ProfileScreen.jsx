import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  Image,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
  ToastAndroid,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { useAuth } from '../lib/AuthContext';
import { updateProfile, uploadAvatar, getBaseUrl } from '../lib/api';
import { requestCameraPermission, requestGalleryPermission } from '../lib/permissions';
import { colors, shadows } from '../lib/theme';

export default function ProfileScreen({ navigation }) {
  const { user, signOut, refreshUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await updateProfile(fullName.trim(), phone.trim());
      await refreshUser();
      setEditing(false);
      Alert.alert('Profil mis à jour');
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: signOut },
    ]);
  }

  function handleChangePhoto() {
    Alert.alert('Photo de profil', 'Comment voulez-vous choisir votre photo ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Prendre une photo', onPress: () => pickImage('camera') },
      { text: 'Depuis la galerie', onPress: () => pickImage('gallery') },
    ]);
  }

  async function pickImage(source) {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 800,
      maxHeight: 800,
      includeBase64: true,
    };

    if (source === 'camera') {
      const perm = await requestCameraPermission();
      if (!perm) return Alert.alert('Permission refusée', "L'accès à la caméra est nécessaire.");
      launchCamera(options, handleImageResponse);
    } else {
      const perm = await requestGalleryPermission();
      if (!perm) return Alert.alert('Permission refusée', "L'accès à la galerie est nécessaire.");
      launchImageLibrary(options, handleImageResponse);
    }
  }

  async function handleImageResponse(response) {
    if (response.didCancel || response.errorCode) return;
    const asset = response.assets?.[0];
    if (!asset?.base64) return;

    setUploadingPhoto(true);
    try {
      await uploadAvatar(asset.base64);
      await refreshUser();
      if (Platform.OS === 'android') {
        ToastAndroid.show('Photo de profil mise à jour !', ToastAndroid.SHORT);
      } else {
        Alert.alert('Photo mise à jour !');
      }
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setUploadingPhoto(false);
    }
  }

  const initial = (user?.full_name || user?.email || '?').charAt(0).toUpperCase();
  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : '';
  const avatarUri = user?.avatar_url ? `${getBaseUrl()}${user.avatar_url}` : null;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleChangePhoto} disabled={uploadingPhoto} activeOpacity={0.7}>
          <View style={styles.avatarWrapper}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatar} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
            )}
            {uploadingPhoto && (
              <View style={styles.avatarOverlay}>
                <ActivityIndicator color="#FFF" />
              </View>
            )}
            <View style={styles.cameraIcon}>
              <Icon name="camera" size={14} color={colors.textInverse} />
            </View>
          </View>
        </TouchableOpacity>
        <Text style={styles.name}>{user?.full_name || 'Utilisateur'}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        {memberSince ? <Text style={styles.since}>Membre depuis {memberSince}</Text> : null}
        {user?.role === 'admin' && (
          <View style={styles.adminBadge}>
            <Icon name="shield-checkmark" size={12} color={colors.textInverse} />
            <Text style={styles.adminBadgeText}>Admin</Text>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Informations personnelles</Text>
          {!editing && (
            <TouchableOpacity onPress={() => setEditing(true)} style={styles.editBtn}>
              <Icon name="create-outline" size={16} color={colors.primary} />
              <Text style={styles.editLink}>Modifier</Text>
            </TouchableOpacity>
          )}
        </View>

        {editing ? (
          <>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Nom complet</Text>
              <TextInput style={styles.fieldInput} value={fullName} onChangeText={setFullName} />
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Téléphone</Text>
              <TextInput
                style={styles.fieldInput}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>
            <View style={styles.editBtns}>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>Enregistrer</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditing(false)}>
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            {[
              { icon: 'person-outline', label: 'Nom complet', value: user?.full_name || '—' },
              { icon: 'mail-outline', label: 'Email', value: user?.email },
              { icon: 'call-outline', label: 'Téléphone', value: user?.phone || '—' },
            ].map((f, i) => (
              <View key={i} style={styles.fieldRow}>
                <Icon name={f.icon} size={18} color={colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>{f.label}</Text>
                  <Text style={styles.fieldValue}>{f.value}</Text>
                </View>
              </View>
            ))}
          </>
        )}
      </View>

      {user?.role === 'admin' && (
        <TouchableOpacity
          style={styles.adminBtn}
          onPress={() => navigation.navigate('AdminDashboard')}
          activeOpacity={0.8}
        >
          <Icon name="shield-checkmark" size={20} color={colors.admin} />
          <View style={{ flex: 1 }}>
            <Text style={styles.adminBtnTitle}>Panel Administration</Text>
            <Text style={styles.adminBtnSub}>Gérer utilisateurs, trajets, réservations</Text>
          </View>
          <Icon name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.passwordBtn}
        onPress={() => navigation.navigate('ChangePassword')}
        activeOpacity={0.8}
      >
        <Icon name="key-outline" size={20} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={styles.passwordBtnTitle}>Changer le mot de passe</Text>
        </View>
        <Icon name="chevron-forward" size={20} color={colors.textMuted} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Icon name="log-out-outline" size={20} color={colors.danger} />
        <Text style={styles.logoutText}>Se déconnecter</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    backgroundColor: colors.primary,
    paddingTop: 50,
    paddingBottom: 32,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  avatarWrapper: { position: 'relative', marginBottom: 14 },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 34, fontWeight: '800', color: colors.textInverse },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 45,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.textInverse,
  },
  name: { fontSize: 22, fontWeight: '800', color: colors.textInverse },
  email: { fontSize: 14, color: 'rgba(255,255,255,0.65)', marginTop: 4 },
  since: { fontSize: 13, color: 'rgba(255,255,255,0.45)', marginTop: 6 },
  adminBadge: {
    backgroundColor: colors.admin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 10,
  },
  adminBadgeText: { color: colors.textInverse, fontWeight: '700', fontSize: 12 },
  section: {
    backgroundColor: colors.card,
    margin: 16,
    borderRadius: 18,
    padding: 20,
    ...shadows.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  editLink: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  field: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, color: colors.textMuted, fontWeight: '500', marginBottom: 4 },
  fieldValue: { fontSize: 16, color: colors.text, fontWeight: '500' },
  fieldInput: {
    backgroundColor: colors.primaryGhost,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  editBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
  saveBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveBtnText: { color: colors.textInverse, fontWeight: '700', fontSize: 15 },
  cancelBtn: {
    backgroundColor: colors.primaryFaded,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  cancelBtnText: { color: colors.textSecondary, fontWeight: '600', fontSize: 15 },
  adminBtn: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: colors.warningFaded,
  },
  adminBtnTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  adminBtnSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  passwordBtn: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    ...shadows.card,
  },
  passwordBtnTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  logoutBtn: {
    marginHorizontal: 16,
    marginBottom: 40,
    backgroundColor: colors.dangerFaded,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { color: colors.danger, fontWeight: '700', fontSize: 16 },
});
