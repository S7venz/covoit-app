import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { getAdminUsers, deleteAdminUser, updateUserRole } from '../../lib/api';
import { colors, shadows } from '../../lib/theme';

export default function AdminUsersScreen() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);
  async function load() {
    try {
      setUsers(await getAdminUsers());
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  }

  function handleActions(u) {
    const actions = [
      { text: 'Annuler', style: 'cancel' },
      {
        text: u.role === 'admin' ? 'Retirer admin' : 'Rendre admin',
        onPress: async () => {
          try {
            await updateUserRole(u.id, u.role === 'admin' ? 'user' : 'admin');
            load();
          } catch (e) {
            Alert.alert('Erreur', e.message);
          }
        },
      },
    ];
    if (u.role !== 'admin')
      actions.push({
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          Alert.alert('Confirmer', `Supprimer ${u.full_name || u.email} ?`, [
            { text: 'Annuler', style: 'cancel' },
            {
              text: 'Supprimer',
              style: 'destructive',
              onPress: async () => {
                try {
                  await deleteAdminUser(u.id);
                  load();
                } catch (e) {
                  Alert.alert('Erreur', e.message);
                }
              },
            },
          ]);
        },
      });
    Alert.alert(u.full_name || u.email, `Rôle: ${u.role}`, actions);
  }

  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );

  return (
    <FlatList
      data={users}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.card}
          onPress={() => handleActions(item)}
          activeOpacity={0.7}
        >
          <View style={[styles.avatar, item.role === 'admin' && { backgroundColor: colors.admin }]}>
            <Text style={styles.initial}>
              {(item.full_name || item.email).charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.full_name || '—'}</Text>
            <Text style={styles.email}>{item.email}</Text>
          </View>
          <View
            style={[
              styles.roleBadge,
              item.role === 'admin' && { backgroundColor: colors.warningFaded },
            ]}
          >
            <Icon
              name={item.role === 'admin' ? 'shield-checkmark' : 'person'}
              size={12}
              color={item.role === 'admin' ? colors.warning : colors.textMuted}
            />
            <Text style={[styles.roleText, item.role === 'admin' && { color: colors.warning }]}>
              {item.role}
            </Text>
          </View>
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 24, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    ...shadows.card,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  initial: { color: colors.textInverse, fontWeight: '700', fontSize: 16 },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  email: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  roleBadge: {
    backgroundColor: colors.primaryFaded,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  roleText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
});
