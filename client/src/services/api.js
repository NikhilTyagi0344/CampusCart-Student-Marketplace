import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

let cachedCsrfToken = '';
let onUnauthorizedCallback = null;

export function registerUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : '';
}

/**
 * Shared Axios client configured for HTTP-only JWT cookies and Double-Submit CSRF headers.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Ensures the browser has a valid XSRF-TOKEN cookie before mutating requests.
 */
export async function ensureCsrfToken() {
  const cookieToken = readCookie('XSRF-TOKEN');
  if (cookieToken) {
    cachedCsrfToken = cookieToken;
    return cookieToken;
  }
  const { data } = await api.get('/auth/csrf-token');
  cachedCsrfToken = data.csrfToken || readCookie('XSRF-TOKEN') || '';
  return cachedCsrfToken;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    let csrfToken = readCookie('XSRF-TOKEN') || cachedCsrfToken;
    if (!csrfToken && !config.url?.includes('/auth/csrf-token')) {
      csrfToken = await ensureCsrfToken().catch(() => '');
    }
    if (csrfToken) {
      config.headers['X-XSRF-TOKEN'] = csrfToken;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    // Handle expired session cleanly without looping on silent auth check endpoints
    if (
      status === 401 &&
      !url.includes('/auth/me') &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/admin-login') &&
      !url.includes('/auth/register')
    ) {
      if (typeof onUnauthorizedCallback === 'function') {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  }
);

export default api;
