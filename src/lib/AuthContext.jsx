import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        const userData = await api.getMe();
        setUser(userData);
      }
    } catch {
      await AsyncStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  }

  async function signIn(email, password) {
    const { user: userData, token } = await api.login(email, password);
    await AsyncStorage.setItem('token', token);
    setUser(userData);
    return userData;
  }

  async function signUp(email, password, full_name, phone) {
    const { user: userData, token } = await api.register(email, password, full_name, phone);
    await AsyncStorage.setItem('token', token);
    setUser(userData);
    return userData;
  }

  async function signOut() {
    await AsyncStorage.removeItem('token');
    setUser(null);
  }

  async function refreshUser() {
    const userData = await api.getMe();
    setUser(userData);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
