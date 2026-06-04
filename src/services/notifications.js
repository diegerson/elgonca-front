import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import api from '../api/client';

// Configurar cómo se muestran las notificaciones cuando la app está en foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Registra el push token del dispositivo y lo envía al backend.
 * Falla silenciosamente en Expo Go (no soporta push remoto desde SDK 53).
 */
export async function registerForPushNotifications() {
  try {
    if (!Device.isDevice) {
      console.log('Push notifications requieren dispositivo físico');
      return null;
    }

    // Pedir permisos
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Permiso de notificaciones denegado');
      return null;
    }

    // Obtener el push token de Expo
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId,
    });
    const pushToken = tokenData.data;

    console.log('Push token:', pushToken);

    // Enviar al backend
    await api.post('/auth/push-token', { pushToken });
    console.log('Push token registrado en backend');

    // Configurar canal de Android
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'El Gonca',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#e94560',
      });
    }

    return pushToken;
  } catch (error) {
    // Falla silenciosamente en Expo Go
    console.log('Push notifications no disponibles:', error.message);
    return null;
  }
}

/**
 * Listener para cuando se toca una notificación.
 */
export function addNotificationResponseListener(callback) {
  try {
    return Notifications.addNotificationResponseReceivedListener(callback);
  } catch {
    return { remove: () => {} };
  }
}

/**
 * Listener para notificaciones recibidas en foreground.
 */
export function addNotificationReceivedListener(callback) {
  try {
    return Notifications.addNotificationReceivedListener(callback);
  } catch {
    return { remove: () => {} };
  }
}
