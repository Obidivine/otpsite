import axios from 'axios';
import { useAuthStore } from './store';

export const api = axios.create({
  // When testing locally, this MUST be your local backend
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000', 
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
});

// Request interceptor — inject JWT
api.interceptors.request.use(
  (config) => {
    // This is the magic line that attaches the token
    const token = useAuthStore.getState().token; 
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);