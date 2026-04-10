import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider } from './src/lib/AuthContext';
import RootNavigator from './src/navigation/RootNavigator';

const linking: any = {
  prefixes: ['covoitapp://'],
  config: {
    screens: {
      Trajets: {
        screens: {
          TripDetail: 'trip/:tripId',
        },
      },
    },
  },
};

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer linking={linking}>
        <RootNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
