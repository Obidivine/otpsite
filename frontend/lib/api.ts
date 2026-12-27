// frontend/lib/api.ts
import axios from 'axios';
import { useAuthStore } from './store';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
  timeout: 30000, // 30 seconds for slow mobile networks / old iOS Safari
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

/**
 * Retries a POST on network / timeout failures (for old phones on weak networks).
 * Retries up to `retries` times with a 1.5s backoff.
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

      // Wait a bit before retry
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw lastErr;
}