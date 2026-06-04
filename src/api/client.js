import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { USE_REMOTE, REMOTE_API_URL } from '../config';

// Detectar host del backend
let BASE_HOST;

if (USE_REMOTE) {
  // Modo remoto: ngrok o servidor en la nube
  BASE_HOST = REMOTE_API_URL;
} else {
  // Modo local: detectar IP de la máquina de desarrollo
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0] || '192.168.0.149';
  BASE_HOST = Platform.select({
    android: __DEV__
      ? `http://${devHost}:3000`
      : 'http://10.0.2.2:3000',
    ios: `http://${devHost}:3000`,
  });
}

const API_URL = `${BASE_HOST}/api`;

/**
 * Transforma URLs de media que vienen del backend (localhost) a la IP correcta.
 */
export function fixMediaUrl(url) {
  if (!url) return null;
  // Reemplazar cualquier referencia a localhost con el host correcto
  if (url.startsWith('http://localhost:3000')) {
    return url.replace('http://localhost:3000', BASE_HOST);
  }
  // Si es un path relativo, construir URL completa
  if (url.startsWith('/uploads')) {
    return `${BASE_HOST}${url}`;
  }
  return url;
}

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor para agregar token
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejar errores de auth
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
};

// Grupos
export const groupsAPI = {
  getMyGroups: () => api.get('/groups'),
  createGroup: (name) => api.post('/groups', { name }),
  joinGroup: (code) => api.post('/groups/join', { code }),
  getGroup: (id) => api.get(`/groups/${id}`),
};

// Retos
export const challengesAPI = {
  getDailyChallenges: (groupId) => api.get(`/challenges/daily/${groupId}`),
  getDisputed: (groupId) => api.get(`/challenges/disputed/${groupId}`),
  getDisputedCount: (groupId) => api.get(`/challenges/disputed-count/${groupId}`),
  completeChallenge: (id, mediaUri, isVideo = false) => {
    const formData = new FormData();
    formData.append('photo', {
      uri: mediaUri,
      type: isVideo ? 'video/mp4' : 'image/jpeg',
      name: isVideo ? 'challenge_video.mp4' : 'challenge_photo.jpg',
    });
    return api.post(`/challenges/${id}/complete`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000, // 60s para videos
    });
  },
  voteChallenge: (id, vote) => api.post(`/challenges/${id}/vote`, { vote }),
};

// Perks
export const perksAPI = {
  getPerks: () => api.get('/perks'),
  usePerk: (perkId, targetUserId, groupId) =>
    api.post('/perks/use', { perkId, targetUserId, groupId }),
  getWallet: (groupId) => api.get(`/perks/wallet/${groupId}`),
};

// Leaderboard
export const leaderboardAPI = {
  getLeaderboard: (groupId) => api.get(`/leaderboard/${groupId}`),
  getHistory: (groupId) => api.get(`/leaderboard/${groupId}/history`),
};

// Ruleta & Perks
export const spinAPI = {
  spin: (groupId) => api.post(`/spin/${groupId}`),
  getToday: (groupId) => api.get(`/spin/${groupId}/today`),
  getInventory: (groupId) => api.get(`/spin/${groupId}/inventory`),
  usePerk: (groupId, inventoryId, targetUserId) =>
    api.post(`/spin/${groupId}/use`, { inventoryId, targetUserId }),
};

// Premios
export const rewardsAPI = {
  getRewards: (groupId) => api.get(`/rewards/${groupId}`),
  createReward: (groupId, name, description, cost) =>
    api.post(`/rewards/${groupId}`, { name, description, cost }),
  voteReward: (groupId, rewardId, vote) =>
    api.post(`/rewards/${groupId}/vote/${rewardId}`, { vote }),
  claimReward: (groupId, rewardId) =>
    api.post(`/rewards/${groupId}/claim/${rewardId}`),
  getClaims: (groupId) => api.get(`/rewards/${groupId}/claims`),
  fulfillClaim: (groupId, claimId) =>
    api.post(`/rewards/${groupId}/fulfill/${claimId}`),
  getLeaderPoints: (groupId) => api.get(`/rewards/${groupId}/leader-points`),
};

export default api;
