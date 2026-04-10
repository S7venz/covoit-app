import { useState, useEffect, useCallback } from 'react';
import { fetchTrips } from '../lib/api';
import { getCached, setCache } from '../lib/cache';
import { useNetworkStatus } from './useNetworkStatus';

const TRIPS_CACHE_KEY = 'trips';

export function useTrips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFromCache, setIsFromCache] = useState(false);
  const isConnected = useNetworkStatus();

  const loadTrips = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      if (isConnected) {
        // Connecté → charger depuis l'API + mettre en cache
        const data = await fetchTrips();
        await setCache(TRIPS_CACHE_KEY, data);
        setTrips(data);
        setIsFromCache(false);
      } else {
        // Pas de connexion → lire le cache
        const cached = await getCached(TRIPS_CACHE_KEY);
        if (cached) {
          setTrips(cached);
          setIsFromCache(true);
        } else {
          setError('Pas de connexion et aucune donnée en cache.');
        }
      }
    } catch (err) {
      // Erreur réseau → fallback sur le cache
      const cached = await getCached(TRIPS_CACHE_KEY);
      if (cached) {
        setTrips(cached);
        setIsFromCache(true);
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [isConnected]);

  // Recharger quand la connexion revient
  useEffect(() => {
    loadTrips();
  }, [isConnected, loadTrips]);

  return { trips, loading, error, isFromCache, reload: loadTrips };
}
