import React, { useState, useEffect, useCallback } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';
import TripsStack from './TripsStack';
import MapScreen from '../screens/MapScreen';
import MyTripsScreen from '../screens/MyTripsScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ProfileStack from './ProfileStack';
import { fetchTrips, getUnreadCount } from '../lib/api';
import {
  requestNotificationPermission,
  registerFcmToken,
  onTokenRefresh,
  onForegroundMessage,
} from '../services/notifications';
import { colors } from '../lib/theme';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Trajets: { active: 'car-sport', inactive: 'car-sport-outline' },
  Map: { active: 'map', inactive: 'map-outline' },
  Notifications: { active: 'notifications', inactive: 'notifications-outline' },
  MesTrajets: { active: 'list', inactive: 'list-outline' },
  Profil: { active: 'person', inactive: 'person-outline' },
};

export default function AppTabs() {
  const [tripCount, setTripCount] = useState(0);
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  const refreshUnread = useCallback(() => {
    getUnreadCount()
      .then((data) => setUnreadNotifs(data.count))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchTrips()
      .then((data) => setTripCount(data.length))
      .catch(() => {});

    // Setup FCM
    requestNotificationPermission().then((granted) => {
      if (granted) registerFcmToken();
    });

    const unsubTokenRefresh = onTokenRefresh();
    const unsubForeground = onForegroundMessage(() => {
      refreshUnread();
    });

    refreshUnread();
    const interval = setInterval(refreshUnread, 30000);

    return () => {
      unsubTokenRefresh();
      unsubForeground();
      clearInterval(interval);
    };
  }, [refreshUnread]);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color }) => {
          const icons = TAB_ICONS[route.name] || TAB_ICONS.Trajets;
          return <Icon name={focused ? icons.active : icons.inactive} size={22} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 0,
          elevation: 16,
          shadowColor: '#7C3AED',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.08,
          shadowRadius: 16,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      })}
    >
      <Tab.Screen
        name="Trajets"
        component={TripsStack}
        options={{
          headerShown: false,
          tabBarBadge: tripCount > 0 ? tripCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.primary, fontSize: 10 },
        }}
      />
      <Tab.Screen
        name="Map"
        component={MapScreen}
        options={{ title: 'Carte', headerShown: false }}
      />
      <Tab.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          title: 'Notifs',
          tabBarBadge: unreadNotifs > 0 ? unreadNotifs : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger, fontSize: 10 },
        }}
        listeners={{ tabPress: () => setTimeout(refreshUnread, 1000) }}
      />
      <Tab.Screen
        name="MesTrajets"
        component={MyTripsScreen}
        options={{ title: 'Mes trajets' }}
      />
      <Tab.Screen
        name="Profil"
        component={ProfileStack}
        options={{ title: 'Profil', headerShown: false }}
      />
    </Tab.Navigator>
  );
}
