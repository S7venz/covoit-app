import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import HomeScreen from '../screens/HomeScreen';
import TripDetailScreen from '../screens/TripDetailScreen';
import CreateTripScreen from '../screens/CreateTripScreen';
import SearchScreen from '../screens/SearchScreen';
import RateDriverScreen from '../screens/RateDriverScreen';
import { colors } from '../lib/theme';

const Stack = createNativeStackNavigator();

export default function TripsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.textInverse,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="TripDetail"
        component={TripDetailScreen}
        options={{ title: 'Détail du trajet' }}
      />
      <Stack.Screen
        name="CreateTrip"
        component={CreateTripScreen}
        options={{ title: 'Nouveau trajet' }}
      />
      <Stack.Screen name="Search" component={SearchScreen} options={{ title: 'Rechercher' }} />
      <Stack.Screen
        name="RateDriver"
        component={RateDriverScreen}
        options={{ title: 'Noter le conducteur' }}
      />
    </Stack.Navigator>
  );
}
