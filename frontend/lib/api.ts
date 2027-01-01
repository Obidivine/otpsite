// frontend/lib/api.ts
import axios from 'axios';
import { useAuthStore } from './store';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
  timeout: 30000,
});

// Request interceptor — inject JWT
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle expired admin token
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      const isAdminRequest = url.includes('/admin/');
      if (isAdminRequest && typeof window !== 'undefined') {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_email');
        if (!window.location.pathname.startsWith('/admin-x9k2')) {
          window.location.href = '/admin-x9k2';
        }
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Retries a POST on network / timeout failures (for old phones on weak networks).
 */
export async function postWithRetry<T = any>(
  url: string,
  body: any,
  retries = 2
): Promise<{ data: T }> {
  let lastErr: any;
  for (let i = 0; i <= retries; i++) {
    try {
      return await api.post<T>(url, body);
    } catch (err: any) {
      lastErr = err;

      const isTimeout =
        err.code === 'ECONNABORTED' ||
        err.code === 'ETIMEDOUT' ||
        /timeout/i.test(err.message || '') ||
        err.response?.status === 504;

      const isNetworkDrop =
        !err.response &&
        (err.code === 'ERR_NETWORK' ||
          /network/i.test(err.message || '') ||
          /failed to fetch/i.test(err.message || ''));

      if ((!isTimeout && !isNetworkDrop) || i === retries) {
        throw err;
      }

      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw lastErr;
}