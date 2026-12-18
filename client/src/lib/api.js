export const TOKEN_KEY = 'cds_admin_token';

export function getToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
export function setToken(token) {
  try {
    localStorage.removeItem(TOKEN_KEY);
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

/**
 * Small fetch wrapper.
 * api('/products', { auth: true, method: 'POST', body: {...} })
 */
export async function api(path, { method = 'GET', body, auth = false, formData, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined && !formData) headers['Content-Type'] = 'application/json';
  if (auth) {
    const t = getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      signal,
      body: formData || (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('Internet aloqasini tekshiring va qayta urinib ko‘ring', 0);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }

  if (!res.ok) {
    if (auth && res.status === 401) {
      setToken(null);
      window.dispatchEvent(new Event('cds:admin-logout'));
    }
    throw new ApiError(data?.message || 'Xatolik yuz berdi', res.status, data?.errors);
  }
  return data;
}

/**
 * Fetches a binary file (e.g. a generated PDF) and triggers a browser download.
 * Needed because downloads must carry the admin's bearer token, so a plain
 * <a href> link can't be used.
 */
export async function downloadFile(path, filename) {
  const headers = {};
  const t = getToken();
  if (t) headers.Authorization = `Bearer ${t}`;

  const res = await fetch(`/api${path}`, { headers });
  if (!res.ok) {
    let message = 'Faylni yuklab bo‘lmadi';
    try {
      message = (await res.json())?.message || message;
    } catch {
      /* empty/non-json body */
    }
    throw new ApiError(message, res.status);
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
