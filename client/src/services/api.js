import axios from 'axios';

/**
 * Normalizes VITE_API_URL so production URLs never drop the `/api` prefix.
 */
export function normalizeApiBaseUrl(rawValue) {
  const rawBase = String(rawValue || '').trim().replace(/\/+$/, '');
  if (!rawBase || rawBase === '/api') {
    return '/api';
  }
  if (/^https?:\/\//i.test(rawBase)) {
    return rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;
  }
  return rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);
const TOKEN_STORAGE_KEY = 'greenroots_token';
const AUTH_STORAGE_KEYS = [TOKEN_STORAGE_KEY, 'greenroots_user', 'user', 'token'];

export const SERVER_STARTING_MESSAGE = 'Server is starting, retrying...';

/**
 * Removes all persisted auth tokens/user entries from localStorage and sessionStorage.
 */
export function clearStoredAuth() {
  for (const storage of [localStorage, sessionStorage]) {
    try {
      for (const key of AUTH_STORAGE_KEYS) {
        storage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }
}

/**
 * Shared Axios instance configured with VITE_API_URL and cookie/Bearer auth support.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof config.url === 'string' && !/^https?:\/\//i.test(config.url)) {
    config.url = config.url.replace(/^\/+/, '');
  }
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthAttempt = url.includes('auth/login') || url.includes('auth/register');

    if (status === 401 && !isAuthAttempt) {
      clearStoredAuth();
      window.dispatchEvent(new Event('greenroots:unauthorized'));
    }

    return Promise.reject(error);
  }
);

/**
 * Returns true when the API is unreachable or the Vite dev proxy cannot reach Express yet.
 */
export function isServerUnreachableError(err) {
  if (!err?.response) return true;
  const { status, data } = err.response;
  if ([502, 503, 504].includes(status)) return true;
  if (status === 500 && (typeof data !== 'object' || data === null || !('success' in data))) {
    return true;
  }
  return false;
}

/**
 * Extracts a human-readable error message from standardized { success, message, data } responses.
 */
export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (isServerUnreachableError(err)) {
    return SERVER_STARTING_MESSAGE;
  }
  const responseData = err?.response?.data;
  if (responseData?.data?.errors?.length) {
    return responseData.data.errors.map((e) => e.message).join(' ');
  }
  return responseData?.message || err?.message || fallback;
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    clearStoredAuth();
  }
}

export async function checkApiHealth() {
  const { data } = await api.get('health');
  return data;
}

export async function getProductReviews(productId, params = {}) {
  const { data } = await api.get(`products/${productId}/reviews`, { params });
  return data.data;
}

export async function createProductReview(productId, payload) {
  const { data } = await api.post(`products/${productId}/reviews`, payload);
  return data.data;
}

export async function updateReview(reviewId, payload) {
  const { data } = await api.put(`reviews/${reviewId}`, payload);
  return data.data;
}

export async function deleteReview(reviewId) {
  const { data } = await api.delete(`reviews/${reviewId}`);
  return data.data;
}

export async function getAdminStats() {
  const { data } = await api.get('admin/stats');
  return data.data;
}

export async function getOrderById(orderId) {
  const { data } = await api.get(`orders/${orderId}`);
  return data.data.order;
}

export async function cancelOrder(orderId) {
  const { data } = await api.patch(`orders/${orderId}/cancel`);
  return data.data.order;
}

export async function validateCartProducts(productIds) {
  const { data } = await api.post('products/validate', { productIds });
  return data.data.products || [];
}

export async function validateCouponCode(code, cartTotal, extra = {}) {
  const numericCartTotal = Number(cartTotal || 0);
  const numericSubtotal =
    extra.subtotal !== undefined ? Number(extra.subtotal || 0) : numericCartTotal;
  const { data } = await api.post('coupons/validate', {
    code,
    cartTotal: numericCartTotal,
    subtotal: numericSubtotal,
    ...(Array.isArray(extra.items) && extra.items.length > 0 ? { items: extra.items } : {}),
  });
  return data.data;
}

export async function getAvailableCoupons() {
  const { data } = await api.get('coupons/available');
  return data.data.coupons || [];
}

export async function addSavedAddress(payload) {
  const { data } = await api.post('auth/addresses', payload);
  return data.data.user;
}

export async function updateSavedAddress(addressId, payload) {
  const { data } = await api.put(`auth/addresses/${addressId}`, payload);
  return data.data.user;
}

export async function deleteSavedAddress(addressId) {
  const { data } = await api.delete(`auth/addresses/${addressId}`);
  return data.data.user;
}

export async function setDefaultSavedAddress(addressId) {
  const { data } = await api.patch(`auth/addresses/${addressId}/default`);
  return data.data.user;
}

export async function getPaymentConfig() {
  const { data } = await api.get('payments/config');
  return data.data;
}

export async function createRazorpayPaymentOrder(payload) {
  const { data } = await api.post('payments/create-order', payload);
  return data.data;
}

export async function verifyRazorpayPayment(payload) {
  const { data } = await api.post('payments/verify', payload);
  return data.data.order;
}

export async function requestPasswordReset(email) {
  const { data } = await api.post('auth/forgot-password', { email });
  return data;
}

export async function resetPasswordWithToken(payload) {
  const { data } = await api.post('auth/reset-password', payload);
  return data.data;
}

export default api;
