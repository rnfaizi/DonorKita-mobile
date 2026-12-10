// Logika murni untuk peta dan daftar kegiatan (tanpa React, mudah diuji dengan Jest).
// Data berasal dari Layanan Integrasi: kegiatan DonorKita + kondisi area KotaSiaga + destinasi JelajahLokal.
import { riskColor } from './theme';

export const RISK_KEYS = ['safe', 'caution', 'danger', 'unknown'];

export function riskOf(event) {
  const level = event && event.area ? event.area.risk_level : null;
  return RISK_KEYS.includes(level) ? level : 'unknown';
}

// Ringkasan teks untuk peta (ui-ux-pro-max "Map Text Alternative": peta wajib punya padanan teks).
export function riskSummary(events) {
  const counts = { safe: 0, caution: 0, danger: 0, unknown: 0 };
  (events || []).forEach((e) => {
    counts[riskOf(e)] += 1;
  });
  const parts = [];
  if (counts.safe) parts.push(`${counts.safe} aman`);
  if (counts.caution) parts.push(`${counts.caution} waspada`);
  if (counts.danger) parts.push(`${counts.danger} bahaya`);
  if (counts.unknown) parts.push(`${counts.unknown} tanpa data kota`);
  const total = (events || []).length;
  return { counts, total, text: total ? `${total} kegiatan · ${parts.join(' · ')}` : 'Tidak ada kegiatan di sekitar' };
}

export const donorGroupKey = (profile) => (profile && profile.blood_type ? `${profile.blood_type}_${profile.rhesus}` : null);

export const EVENT_FILTERS = [
  { value: 'all', label: 'Semua' },
  { value: 'slots', label: 'Ada slot' },
  { value: 'safe', label: 'Lokasi aman' },
  { value: 'mine', label: 'Golonganku dibutuhkan', donorOnly: true },
];

export function filterEvents(events, filter, groupKey) {
  const list = events || [];
  if (filter === 'slots') return list.filter((e) => e.slots_free > 0);
  if (filter === 'safe') return list.filter((e) => riskOf(e) === 'safe');
  if (filter === 'mine') {
    return list.filter((e) => Array.isArray(e.needed_blood_types) && groupKey && e.needed_blood_types.includes(groupKey));
  }
  return list;
}

// Titik peta untuk layar Jadwal. Nomor penanda sama dengan nomor di daftar, sehingga peta dan daftar
// saling merujuk tanpa harus mengandalkan warna.
export function numberEvents(events) {
  const out = {};
  (events || []).forEach((e, i) => {
    out[e.id] = i + 1;
  });
  return out;
}

// Label huruf untuk destinasi JelajahLokal (A, B, C, ...) agar tidak tertukar dengan nomor kegiatan.
export const letter = (i) => String.fromCharCode(65 + (i % 26));

// `numbers` menjaga nomor tetap sama walau daftar sedang difilter.
export function eventsMapData(events, center, radiusM, numbers, destinations) {
  const points = (events || []).map((e, i) => ({
    id: e.id,
    kind: 'event',
    lat: e.lat,
    lon: e.lon,
    label: String(numbers && numbers[e.id] ? numbers[e.id] : i + 1),
    color: riskColor[riskOf(e)],
    title: e.name,
  }));
  (destinations || []).forEach((d, i) => {
    points.push({ id: `dest_${d.id}`, kind: 'dest', lat: d.lat, lon: d.lon, label: letter(i), title: d.name });
  });
  if (center) points.unshift({ id: 'me', kind: 'me', lat: center.lat, lon: center.lon, title: center.label || 'Lokasi Anda' });
  return { center, points, circle: center && radiusM ? { lat: center.lat, lon: center.lon, radius: radiusM } : null };
}

// GeoJSON memakai urutan [lon, lat]; Leaflet memakai [lat, lon].
export function routeLatLngs(route) {
  const coords = route && route.geometry && Array.isArray(route.geometry.coordinates) ? route.geometry.coordinates : [];
  return coords.filter((c) => Array.isArray(c) && c.length >= 2).map(([lon, lat]) => [lat, lon]);
}

// Titik peta untuk kartu perjalanan: asal, lokasi donor, rute aman KotaSiaga, destinasi JelajahLokal.
export function tripMapData(trip, origin) {
  if (!trip) return null;
  const target = trip.event || trip.invitation || {};
  const level = trip.area && RISK_KEYS.includes(trip.area.risk_level) ? trip.area.risk_level : 'unknown';
  const points = [];
  if (origin) points.push({ id: 'me', kind: 'me', lat: origin.lat, lon: origin.lon, title: 'Lokasi Anda' });
  if (target.lat != null && target.lon != null) {
    points.push({ id: 'target', kind: 'event', lat: target.lat, lon: target.lon, label: '+', color: riskColor[level],
      title: target.name || target.facility_name || 'Lokasi donor' });
  }
  (trip.nearby_destinations || []).forEach((d, i) => {
    points.push({ id: `dest_${d.id}`, kind: 'dest', lat: d.lat, lon: d.lon, label: String(i + 1), title: d.name });
  });
  const routeLevel = trip.route && RISK_KEYS.includes(trip.route.max_risk_level) ? trip.route.max_risk_level : 'safe';
  return {
    center: target.lat != null ? { lat: target.lat, lon: target.lon } : origin,
    points,
    route: routeLatLngs(trip.route),
    routeColor: routeLevel === 'safe' ? '#1D4ED8' : riskColor[routeLevel],
  };
}

// Status tiap layanan dari meta.upstreams Layanan Integrasi: live, mock, cache, atau tidak tersedia.
export const UPSTREAM_INFO = {
  donorkita: { name: 'DonorKita', what: 'kegiatan & slot' },
  kotasiaga: { name: 'KotaSiaga', what: 'risiko dan cuaca' },
  jelajahlokal: { name: 'JelajahLokal', what: 'destinasi sekitar' },
};

export function upstreamStates(meta, only) {
  const ups = (meta && meta.upstreams) || {};
  return Object.keys(UPSTREAM_INFO)
    .filter((k) => !only || only.includes(k))
    .map((k) => {
      const u = ups[k];
      let state = 'unknown';
      if (u) {
        if (u.available === false) state = 'down';
        else if (u.stale) state = 'stale';
        else state = u.source === 'mock' ? 'mock' : 'live';
      }
      return { key: k, ...UPSTREAM_INFO[k], state };
    });
}
