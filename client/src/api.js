const TOKEN_KEY = 'gi_token';

let pending = 0;
let messageKey = 'loaderLoading';
const listeners = new Set();

function notifyActivity() {
  const snapshot = { pending, messageKey };
  listeners.forEach((listener) => listener(snapshot));
}

export function loaderMessageKey(path, method = 'GET') {
  const value = String(path || '');
  const verb = String(method || 'GET').toUpperCase();
  if (value.includes('/request-info')) return 'loaderRequestInfo';
  if (value.includes('/approve')) return 'loaderApprove';
  if (value.includes('/reject')) return 'loaderReject';
  if (value.includes('/suspend')) return 'loaderSuspend';
  if (value.includes('/activate')) return 'loaderActivate';
  if (value.includes('/verify')) return 'loaderVerify';
  if (value.includes('/auth/login')) return 'loaderLogin';
  if (verb === 'GET') return 'loaderLoading';
  if (verb === 'DELETE') return 'loaderDeleting';
  return 'loaderSaving';
}

export function getApiActivity() {
  return { pending, messageKey };
}

export function getApiPending() {
  return pending;
}

export function subscribeApiActivity(listener) {
  listeners.add(listener);
  listener({ pending, messageKey });
  return () => listeners.delete(listener);
}

export function beginApiActivity(nextMessage = 'loaderLoading') {
  pending += 1;
  if (nextMessage) messageKey = nextMessage;
  notifyActivity();
}

export function endApiActivity() {
  pending = Math.max(0, pending - 1);
  if (!pending) messageKey = 'loaderLoading';
  notifyActivity();
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function portalLocale() {
  return localStorage.getItem('gi_locale') === 'en' ? 'en' : 'ar';
}

export async function api(path, options = {}) {
  const { silent = false, ...fetchOptions } = options;
  if (!silent) beginApiActivity(loaderMessageKey(path, fetchOptions.method || 'GET'));
  try {
    const headers = { ...(fetchOptions.headers || {}) };
    if (!(fetchOptions.body instanceof FormData)) headers['Content-Type'] = 'application/json';
    headers['X-Locale'] = portalLocale();
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    let res;
    try {
      res = await fetch(path, { ...fetchOptions, headers });
    } catch {
      throw new Error(portalLocale() === 'en' ? 'The server is unavailable. Please try again.' : 'الخادم غير متاح. يرجى المحاولة مرة أخرى.');
    }
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(portalLocale() === 'en' ? 'The server is unavailable. Please try again.' : 'الخادم غير متاح. يرجى المحاولة مرة أخرى.');
    }
    if (!res.ok || json.ok === false) {
      const err = new Error(json.error || 'Request failed');
      err.status = res.status;
      throw err;
    }
    return json.data;
  } finally {
    if (!silent) endApiActivity();
  }
}

export const get = (path, options) => api(path, options);
export const post = (path, body, options) => api(path, { ...options, method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body || {}) });
export const patch = (path, body, options) => api(path, { ...options, method: 'PATCH', body: JSON.stringify(body || {}) });
export const put = (path, body, options) => api(path, { ...options, method: 'PUT', body: JSON.stringify(body || {}) });
export const del = (path, options) => api(path, { ...options, method: 'DELETE' });
