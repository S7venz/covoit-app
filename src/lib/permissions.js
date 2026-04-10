import { PermissionsAndroid, Platform } from 'react-native';

export async function requestCameraPermission() {
  if (Platform.OS !== 'android') return true;
  const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
    title: 'Accès à la caméra',
    message: "CovoitApp a besoin d'accéder à la caméra pour prendre votre photo de profil.",
    buttonPositive: 'Autoriser',
    buttonNegative: 'Refuser',
  });
  return granted === PermissionsAndroid.RESULTS.GRANTED;
}

export async function requestGalleryPermission() {
  if (Platform.OS !== 'android') return true;
  const permission =
    Platform.Version >= 33
      ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
      : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
  const granted = await PermissionsAndroid.request(permission, {
    title: 'Accès à la galerie',
    message: "CovoitApp a besoin d'accéder à vos photos pour choisir une photo de profil.",
    buttonPositive: 'Autoriser',
    buttonNegative: 'Refuser',
  });
  return granted === PermissionsAndroid.RESULTS.GRANTED;
}

export async function requestLocationPermission() {
  if (Platform.OS !== 'android') return true;
  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    {
      title: 'Accès à la localisation',
      message: 'CovoitApp a besoin de votre position pour centrer la carte.',
      buttonPositive: 'Autoriser',
      buttonNegative: 'Refuser',
    },
  );
  return granted === PermissionsAndroid.RESULTS.GRANTED;
}
