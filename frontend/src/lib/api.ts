import axios from 'axios';
import { supabase } from './supabase';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// attach JWT to every request
api.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

// integrations
export const getIntegrations = () => api.get('/api/integrations').then((r) => r.data);
export const getIntegration = (id: string) => api.get(`/api/integrations/${id}`).then((r) => r.data);
export const createIntegration = (body: unknown) => api.post('/api/integrations', body).then((r) => r.data);
export const updateIntegration = (id: string, body: unknown) => api.put(`/api/integrations/${id}`, body).then((r) => r.data);
export const deleteIntegration = (id: string) => api.delete(`/api/integrations/${id}`);
export const syncIntegration = (id: string) => api.post(`/api/integrations/${id}/sync`).then((r) => r.data);

// data
export const getData = (params?: Record<string, string | number>) =>
  api.get('/api/data', { params }).then((r) => r.data);
export const getWeatherData = (limit = 20) =>
  api.get('/api/data/weather', { params: { limit } }).then((r) => r.data);
export const getFinanceData = (limit = 20) =>
  api.get('/api/data/finance', { params: { limit } }).then((r) => r.data);
export const getCrmData = (limit = 20) =>
  api.get('/api/data/crm', { params: { limit } }).then((r) => r.data);
export const getLatestData = () => api.get('/api/data/latest').then((r) => r.data);

// logs
export const getLogs = (params?: Record<string, string | number>) =>
  api.get('/api/logs', { params }).then((r) => r.data);
export const clearLogs = (days = 7) => api.delete('/api/logs', { params: { days } }).then((r) => r.data);

// jobs
export const getJobs = (params?: Record<string, string | number>) =>
  api.get('/api/jobs', { params }).then((r) => r.data);
export const triggerAllJobs = () => api.post('/api/jobs/trigger-all').then((r) => r.data);

// metrics
export const getMetrics = () => api.get('/api/metrics').then((r) => r.data);
