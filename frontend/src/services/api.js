const API_BASE = import.meta.env.VITE_API_URL || '';

const TOKEN_KEY = 'simprok_access_token';
const USER_KEY = 'simprok_user';
const STORAGE_MODE_KEY = 'simprok_storage_mode';

export function saveSession({ accessToken, user, rememberMe }) {
  clearSession();
  const targetStorage = rememberMe ? window.localStorage : window.sessionStorage;
  targetStorage.setItem(TOKEN_KEY, accessToken);
  targetStorage.setItem(USER_KEY, JSON.stringify(user));
  window.localStorage.setItem(STORAGE_MODE_KEY, rememberMe ? 'local' : 'session');
}

export function getStoredToken() {
  return window.localStorage.getItem(TOKEN_KEY) || window.sessionStorage.getItem(TOKEN_KEY) || null;
}

export function getStoredUser() {
  const raw = window.localStorage.getItem(USER_KEY) || window.sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.localStorage.removeItem(STORAGE_MODE_KEY);
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(USER_KEY);
}

export async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (options.body instanceof FormData) delete headers['Content-Type'];

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    const networkErr = new Error(
      'Tidak dapat terhubung ke server backend. Pastikan server API SIMPROK sedang berjalan.'
    );
    networkErr.code = 'NETWORK_ERROR';
    throw networkErr;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(data.message || 'Permintaan gagal diproses.');
    err.status = response.status;
    err.code = data.code || 'REQUEST_ERROR';
    err.details = data.details || null;
    throw err;
  }

  return data;
}

export async function loginRequest({ email, password, portal, rememberMe }) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, portal, rememberMe }),
  });
}

export async function fetchCurrentUser() {
  return request('/api/auth/me', { method: 'GET' });
}

export async function logoutRequest() {
  return request('/api/auth/logout', { method: 'POST' });
}
