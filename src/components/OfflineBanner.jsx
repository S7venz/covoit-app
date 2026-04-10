import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

export default function OfflineBanner({ isOffline, isFromCache }) {
  if (!isOffline && !isFromCache) return null;

  return (
    <View style={[styles.banner, isOffline ? styles.offline : styles.cached]}>
      <Icon
        name={isOffline ? 'cloud-offline' : 'time'}
        size={16}
        color="#FFF"
      />
      <Text style={styles.text}>
        {isOffline
          ? 'Pas de connexion internet'
          : 'Données depuis le cache local'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  offline: {
    backgroundColor: '#EF4444',
  },
  cached: {
    backgroundColor: '#F59E0B',
  },
  text: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
