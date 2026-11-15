/**
 * api.js — Shared fetch wrapper for all Utakah frontend pages.
 *
 * Usage:
 *   const { data, error } = await api.post('/auth/login', { email, password });
 *
 * The backend URL is configured via window.API_BASE (set in each page's <head>
 * before this script loads, so it works on localhost AND on the live site).
 */
(function () {
  'use strict';

  // Set window.API_BASE = 'http://localhost:5000/api' for local dev,
  // or the Render URL for production. Default falls back to same-origin /api.
  const BASE = (window.API_BASE || '/api').replace(/\/+$/, '');

  async function request(method, path, body) {
    const opts = {
      method,
      credentials: 'include', // send httpOnly cookie automatically
      headers: { 'Content-Type': 'application/json' },
    };
    if (body !== undefined) opts.body = JSON.stringify(body);

    try {
      const res = await fetch(BASE + path, opts);
      const json = await res.json().catch(() => ({ success: false, message: 'Invalid server response.' }));
      if (!res.ok) {
        return { data: null, error: json.message || `HTTP ${res.status}`, status: res.status };
      }
      return { data: json.data, error: null, status: res.status, message: json.message };
    } catch (err) {
      return { data: null, error: 'Cannot reach the server. Check your internet connection.', status: 0 };
    }
  }

  window.api = {
    get:    (path)       => request('GET',    path),
    post:   (path, body) => request('POST',   path, body),
    patch:  (path, body) => request('PATCH',  path, body),
    delete: (path)       => request('DELETE', path),
  };

  /**
   * Checks whether the user is logged in by calling /auth/me.
   * Returns the user object on success, null otherwise.
   */
  window.api.getSession = async function () {
    const { data } = await request('GET', '/auth/me');
    return data ? data.user : null;
  };
})();
