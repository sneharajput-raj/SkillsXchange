import axios from 'axios';
import { API_BASE_URL, STORAGE_KEYS } from '../utils/constants';

/**
 * Public authentication endpoints that must NOT receive an existing Bearer token
 * and must NOT trigger automatic token refresh on HTTP 401.
 */
const PUBLIC_AUTH_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/verify-email',
  '/auth/refresh-token',
];

function isPublicAuthRequest(url = '') {
  return PUBLIC_AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));
}

/**
 * Centralized Axios client for the SkillSwap backend.
 *
 * - Base URL configured and normalized via VITE_API_BASE_URL env var.
 * - Request interceptor injects the Bearer JWT from localStorage for non-public endpoints.
 * - Response interceptor unwraps ApiResponse envelope on success and
 *   transparently refreshes the access token once on HTTP 401.
 *
 * Backend response envelope (ApiResponse<T>):
 *   { success: boolean, message: string, data: T, timestamp: string }
 * Backend error envelope (ApiErrorResponse):
 *   { success: boolean, errorCode: string, message: string, errors: string[], timestamp: string }
 */
const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15000,
});

// ---- Request interceptor: attach Bearer token (except on public auth endpoints) ----
axiosClient.interceptors.request.use(
  (config) => {
    if (!isPublicAuthRequest(config?.url)) {
      const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ---- Token refresh plumbing ----
let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

function parseFieldErrors(errData) {
  if (!errData) return null;
  if (errData.fieldErrors && typeof errData.fieldErrors === 'object') {
    return errData.fieldErrors;
  }
  if (Array.isArray(errData.errors) && errData.errors.length > 0) {
    const map = {};
    errData.errors.forEach((entry) => {
      if (typeof entry === 'string' && entry.includes(':')) {
        const idx = entry.indexOf(':');
        const field = entry.slice(0, idx).trim();
        const msg = entry.slice(idx + 1).trim();
        if (field) map[field] = msg;
      }
    });
    return Object.keys(map).length > 0 ? map : errData.errors;
  }
  return null;
}

// ---- Response interceptor: unwrap envelope + handle 401 refresh ----
axiosClient.interceptors.response.use(
  (response) => {
    // Unwrap the ApiResponse envelope: callers receive `{ success, message, data, timestamp }`.
    const payload = response.data;
    if (payload && typeof payload === 'object' && 'success' in payload) {
      return payload;
    }
    return payload;
  },
  async (error) => {
    const originalRequest = error.config || {};

    // Avoid intercepting login, register, verify-email, or refresh-token calls on 401.
    const isAuthCall = isPublicAuthRequest(originalRequest?.url);

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isAuthCall &&
      localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)
    ) {
      if (isRefreshing) {
        // Queue subsequent requests until the refresh completes.
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return axiosClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
        const res = await axios.post(
          `${API_BASE_URL}/auth/refresh-token`,
          { refreshToken },
          { headers: { 'Content-Type': 'application/json' }, timeout: 10000 }
        );
        const envelope = res.data;
        const newAccessToken = envelope?.data?.accessToken;
        const newRefreshToken = envelope?.data?.refreshToken;

        if (!newAccessToken) throw new Error('No access token in refresh response');

        localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, newAccessToken);
        if (newRefreshToken) {
          localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, newRefreshToken);
        }
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        processQueue(null, newAccessToken);
        return axiosClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        // Clear auth state and redirect to login.
        localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER);
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login?sessionExpired=true';
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    // Handle unavailable backend / network failure clearly
    if (!error.response) {
      return Promise.reject({
        success: false,
        status: 0,
        errorCode: 'BACKEND_UNAVAILABLE',
        isNetworkError: true,
        message:
          'Unable to connect to the SkillsXchange Supabase backend. Please check your connection and Supabase environment variables.',
        data: null,
        fieldErrors: null,
      });
    }

    // Normalize the error payload into the ApiResponse / ApiErrorResponse shape.
    const errData = error.response?.data;
    const validationSummary =
      Array.isArray(errData?.errors) && errData.errors.length > 0
        ? errData.errors.join('; ')
        : null;

    const normalized = {
      success: false,
      status: error.response?.status || 0,
      errorCode: errData?.errorCode || null,
      message:
        errData?.message === 'Invalid request content' && validationSummary
          ? validationSummary
          : errData?.message ||
            validationSummary ||
            error.message ||
            'Something went wrong. Please try again.',
      data: errData?.data || null,
      errors: errData?.errors || null,
      fieldErrors: parseFieldErrors(errData),
    };
    return Promise.reject(normalized);
  }
);

export default axiosClient;
