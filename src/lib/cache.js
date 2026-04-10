import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = 'covoitapp_cache_';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

// Lire depuis le cache (retourne null si expiré ou absent)
export async function getCached(key) {
  try {
    const raw = await AsyncStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;

    const { data, timestamp } = JSON.parse(raw);

    // Si le cache a plus de 5 minutes, on le considère périmé
    if (Date.now() - timestamp > CACHE_TTL_MS) {
      await AsyncStorage.removeItem(`${CACHE_PREFIX}${key}`);
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

// Sauvegarder dans le cache avec un timestamp
export async function setCache(key, data) {
  try {
    await AsyncStorage.setItem(
      `${CACHE_PREFIX}${key}`,
      JSON.stringify({ data, timestamp: Date.now() }),
    );
  } catch {}
}
