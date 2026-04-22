// ─────────────────────────────────────────────────────────────────────────────
//  services/api.js
//  Spring Boot REST API calls
// ─────────────────────────────────────────────────────────────────────────────

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../constants/config';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

// Every request ki token auto-attach
api.interceptors.request.use(async function (config) {
  const token = await AsyncStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── API Functions ──────────────────────────────────────────────────────────

export async function checkHealth() {
  const res = await api.get('/api/health');
  return res.data;
}

export async function fetchAllOrders() {
  const res = await api.get('/api/orders');
  return res.data;
}

export async function fetchOrder(orderId) {
  const res = await api.get(`/api/orders/${orderId}`);
  return res.data;
}

export default api;