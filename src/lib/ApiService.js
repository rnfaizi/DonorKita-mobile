// ApiService: satu-satunya pintu HTTP aplikasi (AGENTS.md bagian 7).
// - Respons sukses: { data, meta }. Respons gagal: { error: { code, message, request_id } }.
// - Token akses (JWT) dan refresh token disimpan di SecureStore.
// - Bila access token kedaluwarsa (401 invalid_token), refresh sekali lalu ulangi permintaan.
import * as SecureStore from 'expo-secure-store';

import { API_BASE_URL, INTEGRATION_BASE_URL, INTEGRATION_TIMEOUT_MS, REQUEST_TIMEOUT_MS } from './config';

const ACCESS_KEY = 'dk_access_token';
const REFRESH_KEY = 'dk_refresh_token';

export class ApiError extends Error {
  constructor(status, code, message, requestId) {
    super(message);
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

let accessToken = null;
let refreshToken = null;
let onSessionExpired = () => {};
let refreshing = null;

export const tokens = {
  async load() {
    accessToken = await SecureStore.getItemAsync(ACCESS_KEY);
    refreshToken = await SecureStore.getItemAsync(REFRESH_KEY);
    return Boolean(accessToken);
  },
  async save(access, refresh) {
    accessToken = access;
    refreshToken = refresh;
    await SecureStore.setItemAsync(ACCESS_KEY, access);
    await SecureStore.setItemAsync(REFRESH_KEY, refresh);
  },
  async clear() {
    accessToken = null;
    refreshToken = null;
    await SecureStore.deleteItemAsync(ACCESS_KEY);
    await SecureStore.deleteItemAsync(REFRESH_KEY);
  },
  get refresh() {
    return refreshToken;
  },
};

export function setSessionExpiredHandler(fn) {
  onSessionExpired = fn;
}

function requestId() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function buildUrl(path, params, base = API_BASE_URL) {
  const query = Object.entries(params || {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return `${base}${path}${query ? `?${query}` : ''}`;
}

async function rawRequest(method, path, { body, params, auth = true, base = API_BASE_URL,
  timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const headers = { Accept: 'application/json', 'X-Request-ID': requestId() };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  let res;
  try {
    res = await fetch(buildUrl(path, params, base), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    throw new ApiError(0, 'network_error', 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
  } finally {
    clearTimeout(timer);
  }
  let json = null;
  try {
    json = await res.json();
  } catch (e) {
    json = null;
  }
  if (!res.ok) {
    const err = (json && json.error) || {};
    throw new ApiError(res.status, err.code || 'http_error', err.message || `Permintaan gagal (HTTP ${res.status})`,
      err.request_id);
  }
  return json;
}

async function refreshTokens() {
  if (!refreshToken) return false;
  if (!refreshing) {
    refreshing = rawRequest('POST', '/auth/refresh', { body: { refresh_token: refreshToken }, auth: false })
      .then(async (r) => {
        await tokens.save(r.data.access_token, r.data.refresh_token);
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function request(method, path, options = {}) {
  try {
    return await rawRequest(method, path, options);
  } catch (e) {
    const canRetry = options.auth !== false && e.status === 401 && e.code === 'invalid_token';
    if (canRetry && (await refreshTokens())) {
      return rawRequest(method, path, options);
    }
    if (canRetry) {
      await tokens.clear();
      onSessionExpired();
    }
    throw e;
  }
}

const get = (path, params) => request('GET', path, { params });
const post = (path, body) => request('POST', path, { body: body || {} });
const put = (path, body) => request('PUT', path, { body });
const patch = (path, body) => request('PATCH', path, { body });
const del = (path) => request('DELETE', path);

// ---------- Identitas & Akses (auth-service) ----------
export const auth = {
  async login(email, password) {
    const r = await request('POST', '/auth/login', { body: { email, password }, auth: false });
    await tokens.save(r.data.access_token, r.data.refresh_token);
    return r.data.user;
  },
  register: (payload) => request('POST', '/auth/register', { body: payload, auth: false }),
  me: () => get('/auth/me'),
  async logout() {
    const refresh = tokens.refresh;
    if (refresh) {
      await request('POST', '/auth/logout', { body: { refresh_token: refresh }, auth: false }).catch(() => {});
    }
    await tokens.clear();
  },
};

// ---------- DonorKita core ----------
export const donors = {
  me: () => get('/donors/me'),
  save: (profile) => put('/donors/me', profile),
  screening: (answers) => post('/donors/me/screening', answers),
  eligibility: () => get('/donors/me/eligibility'),
  history: () => get('/donors/me/history'),
};

export const requests = {
  create: (payload) => post('/requests', payload),
  mine: (params) => get('/requests/mine', params),
  list: (params) => get('/requests', params),
  get: (id) => get(`/requests/${id}`),
  progress: (id) => get(`/requests/${id}/progress`),
  verify: (id, decision, reason) => patch(`/requests/${id}/verify`, { decision, reason: reason || null }),
  cancel: (id, reason) => patch(`/requests/${id}/cancel`, { reason }),
  summary: (params) => get('/requests/summary', params),
};

export const invitations = {
  list: (params) => get('/invitations', params),
  get: (id) => get(`/invitations/${id}`),
  accept: (id) => post(`/invitations/${id}/accept`),
  decline: (id) => post(`/invitations/${id}/decline`),
};

export const arrivals = {
  record: (code, outcome) => post('/arrivals', { code, outcome }),
};

export const events = {
  list: (params) => get('/donation-events', params),
  get: (id) => get(`/donation-events/${id}`),
  reserve: (id, slotStart) => post(`/donation-events/${id}/reservations`, { slot_start: slotStart }),
  myReservations: () => get('/reservations/mine'),
  cancelReservation: (id) => del(`/reservations/${id}`),
};

export const stock = {
  list: (params) => get('/blood-stock', params),
  update: (facilityId, items) => put(`/blood-stock/${facilityId}`, { items }),
};

export const facilities = {
  list: (params) => get('/facilities', params),
};

export const notifications = {
  list: (params) => get('/notifications', params),
  read: (id) => post(`/notifications/${id}/read`),
};

export const changes = {
  since: (seq) => get('/changes', { since: seq, limit: 1 }),
};

// ---------- Layanan Integrasi (Tugas 3): DonorKita × KotaSiaga × JelajahLokal ----------
// Aplikasi tidak memanggil API kelompok lain langsung. Layanan integrasi (di luar STB) memegang API key
// KotaSiaga dan JelajahLokal, sehingga key mereka tidak ikut tersimpan di APK. Token login DonorKita diteruskan.
const viaIntegration = (path, params) => request('GET', path, {
  params, base: INTEGRATION_BASE_URL, timeoutMs: INTEGRATION_TIMEOUT_MS,
});
const fromParams = (from) => (from ? { from_lat: from.lat, from_lon: from.lon } : {});

export const integration = {
  // Kegiatan donor terdekat + tingkat risiko dan cuaca KotaSiaga di tiap lokasi.
  eventsNearby: (lat, lon, radiusM) => viaIntegration('/donation-events/nearby', { lat, lon, radius_m: radiusM }),
  // Kondisi lokasi + rute aman KotaSiaga + destinasi JelajahLokal di sekitar kegiatan donor.
  eventTrip: (eventId, from) => viaIntegration(`/donation-events/${eventId}/trip`, fromParams(from)),
  // Sama seperti eventTrip, untuk undangan darurat milik pendonor.
  invitationTrip: (invitationId, from) => viaIntegration(`/invitations/${invitationId}/trip`, fromParams(from)),
  // Destinasi wisata JelajahLokal di sekitar titik, untuk lapisan peta Jadwal.
  destinationsNearby: (lat, lon, radiusM, limit = 10) => viaIntegration('/destinations/nearby', { lat, lon, radius_m: radiusM, limit }),
};
