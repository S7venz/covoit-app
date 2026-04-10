import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider } from './src/lib/AuthContext';
import RootNavigator from './src/navigation/RootNavigator';
import ErrorBoundary from './src/components/ErrorBoundary';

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
    <ErrorBoundary>
      <AuthProvider>
        <NavigationContainer linking={linking}>
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </ErrorBoundary>
  );
}
