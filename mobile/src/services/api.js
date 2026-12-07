import axios from 'axios';
import { API_URL } from '../utils/config';

const api = axios.create({ baseURL: API_URL, timeout: 15000 });

// Tokens live in memory here. AuthContext loads them from storage and saves changes.
let tokens = { accessToken: null, refreshToken: null };
let handlers = { onTokensRefreshed: null, onSessionExpired: null };
let refreshPromise = null; // shared, so many parallel 401s trigger only ONE refresh call

export const setTokens = (next) => {
  tokens = { accessToken: next?.accessToken || null, refreshToken: next?.refreshToken || null };
};
export const getRefreshToken = () => tokens.refreshToken;

// AuthContext registers: save refreshed tokens / log out when the session is really over
export const setSessionHandlers = (h) => {
  handlers = h;
};

api.interceptors.request.use((config) => {
  if (tokens.accessToken) config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  return config;
});

// Calls POST /refresh with a plain axios call (not `api`) so this interceptor can't loop
async function refreshTokens() {
  const { data } = await axios.post(`${API_URL}/refresh`, { refreshToken: tokens.refreshToken }, { timeout: 15000 });
  setTokens(data);
  await handlers.onTokensRefreshed?.(data);
  return data.accessToken;
}

const NO_REFRESH_URLS = ['/login', '/register', '/refresh', '/logout'];

api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    // Access token expired/invalid → get a new one with the refresh token and retry ONCE
    const canRefresh =
      status === 401 && tokens.refreshToken && original && !original._retried && !NO_REFRESH_URLS.includes(original.url);

    if (canRefresh) {
      original._retried = true;
      try {
        refreshPromise ||= refreshTokens().finally(() => {
          refreshPromise = null;
        });
        const newAccessToken = await refreshPromise;
        original.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(original);
      } catch {
        // Refresh token expired, revoked or reused → the session is over
        handlers.onSessionExpired?.();
        return Promise.reject(new Error('Your session has expired. Please log in again.'));
      }
    }

    let message = error.response?.data?.message;
    if (!message) {
      message = error.response
        ? 'Something went wrong. Please try again.'
        : `Cannot reach the server (${API_URL}). Is the backend running?`;
    }
    return Promise.reject(new Error(message));
  }
);

export default api;
