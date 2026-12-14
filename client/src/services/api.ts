import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { handleOfflineApiRequest } from './offlineBackend';

const EXPLICIT_API_URL = import.meta.env.VITE_API_URL;
const API_BASE_URL = EXPLICIT_API_URL || '/api';

const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

// Use standalone localStorage engine automatically when deployed statically without VITE_API_URL
const shouldForceOfflineMode = !EXPLICIT_API_URL && !isLocalHost;

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('parkease_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (shouldForceOfflineMode) {
    config.adapter = async (cfg: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      const result = await handleOfflineApiRequest(cfg);
      return {
        data: result.data,
        status: result.status,
        statusText: 'OK',
        headers: {},
        config: cfg,
      };
    };
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string }>) => {
    const config = error.config as
      | (InternalAxiosRequestConfig & { _offlineRetried?: boolean })
      | undefined;

    // Fallback gracefully if a static host returns a non-JSON 404 page for /api/*
    const isStaticHost404 =
      error.response?.status === 404 && !error.response?.data?.message;

    if (config && !config._offlineRetried && isStaticHost404) {
      config._offlineRetried = true;
      const result = await handleOfflineApiRequest(config);
      return {
        data: result.data,
        status: result.status,
        statusText: 'OK',
        headers: {},
        config,
      };
    }

    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        sessionStorage.removeItem('parkease_token');
        sessionStorage.removeItem('parkease_user');
        sessionStorage.removeItem('parkease_portal');
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
    if (err.message) return err.message;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
