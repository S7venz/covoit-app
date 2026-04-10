import messaging from '@react-native-firebase/messaging';
import { Platform, PermissionsAndroid, Alert } from 'react-native';
import { saveFcmToken } from '../lib/api';

/**
 * Request notification permission (required on iOS and Android 13+)
 */
export async function requestNotificationPermission() {
  if (Platform.OS === 'ios') {
    const authStatus = await messaging().requestPermission();
    return (
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL
    );
  }

  // Android 13+ requires POST_NOTIFICATIONS permission
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  }

  return true;
}

/**
 * Get FCM token and send it to the backend
 */
export async function registerFcmToken() {
  try {
    await messaging().registerDeviceForRemoteMessages();
    const token = await messaging().getToken();
    if (token) {
      await saveFcmToken(token);
      console.log('FCM token saved:', token.substring(0, 20) + '...');
    }
  } catch (err) {
    console.warn('FCM token registration failed:', err.message);
  }
}

/**
 * Listen for token refresh and update backend
 */
export function onTokenRefresh() {
  return messaging().onTokenRefresh(async (token) => {
    try {
      await saveFcmToken(token);
    } catch (err) {
      console.warn('FCM token refresh failed:', err.message);
    }
  });
}

/**
 * Handle foreground messages (app is open)
 */
export function onForegroundMessage(callback) {
  return messaging().onMessage(async (remoteMessage) => {
    if (callback) {
      callback(remoteMessage);
    } else {
      Alert.alert(
        remoteMessage.notification?.title || 'Notification',
        remoteMessage.notification?.body || '',
      );
    }
  });
}

/**
 * Handle background/quit message tap (navigate to relevant screen)
 */
export function onNotificationOpenedApp(callback) {
  // When app is in background and user taps notification
  messaging().onNotificationOpenedApp((remoteMessage) => {
    if (callback) callback(remoteMessage);
  });

  // When app was quit and opened via notification
  messaging()
    .getInitialNotification()
    .then((remoteMessage) => {
      if (remoteMessage && callback) callback(remoteMessage);
    });
}
