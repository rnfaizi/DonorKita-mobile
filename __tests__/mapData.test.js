import {
  eventsMapData, letter, filterEvents, numberEvents, riskOf, riskSummary, routeLatLngs, tripMapData, upstreamStates,
} from '../src/lib/mapData';

const events = [
  { id: 'evt_1', name: 'A', lat: -6.9, lon: 107.6, slots_free: 3, needed_blood_types: ['o_positive'], area: { risk_level: 'safe' } },
  { id: 'evt_2', name: 'B', lat: -6.91, lon: 107.61, slots_free: 0, needed_blood_types: [], area: { risk_level: 'caution' } },
  { id: 'evt_3', name: 'C', lat: -6.92, lon: 107.62, slots_free: 5, area: null },
];

describe('mapData', () => {
  test('riskOf memakai unknown bila data KotaSiaga kosong', () => {
    expect(riskOf(events[0])).toBe('safe');
    expect(riskOf(events[2])).toBe('unknown');
    expect(riskOf({ area: { risk_level: 'aneh' } })).toBe('unknown');
  });

  test('riskSummary menjadi padanan teks peta', () => {
    const r = riskSummary(events);
    expect(r.counts).toEqual({ safe: 1, caution: 1, danger: 0, unknown: 1 });
    expect(r.text).toBe('3 kegiatan · 1 aman · 1 waspada · 1 tanpa data kota');
    expect(riskSummary([]).text).toBe('Tidak ada kegiatan di sekitar');
  });

  test('filterEvents: slot, lokasi aman, golongan pendonor', () => {
    expect(filterEvents(events, 'slots', null).map((e) => e.id)).toEqual(['evt_1', 'evt_3']);
    expect(filterEvents(events, 'safe', null).map((e) => e.id)).toEqual(['evt_1']);
    expect(filterEvents(events, 'mine', 'o_positive').map((e) => e.id)).toEqual(['evt_1']);
    expect(filterEvents(events, 'mine', null)).toEqual([]);
    expect(filterEvents(events, 'all', null)).toHaveLength(3);
  });

  test('nomor penanda tetap sama walau daftar difilter', () => {
    const numbers = numberEvents(events);
    const shown = filterEvents(events, 'slots', null);
    const map = eventsMapData(shown, { lat: -6.9, lon: 107.6 }, 15000, numbers);
    expect(map.points[0].kind).toBe('me');
    expect(map.points.filter((p) => p.kind === 'event').map((p) => p.label)).toEqual(['1', '3']);
    expect(map.circle.radius).toBe(15000);
  });

  test('destinasi JelajahLokal masuk peta dengan label huruf', () => {
    const dests = [{ id: '1', name: 'Curug Cimahi', lat: -6.811, lon: 107.556 }, { id: '2', name: 'Gua Pawon', lat: -6.83, lon: 107.43 }];
    const map = eventsMapData(events.slice(0, 1), null, null, null, dests);
    expect(map.points.filter((p) => p.kind === 'dest').map((p) => [p.id, p.label])).toEqual([['dest_1', 'A'], ['dest_2', 'B']]);
    expect(map.circle).toBeNull();
    expect(letter(0)).toBe('A');
    expect(letter(27)).toBe('B');
  });

  test('routeLatLngs membalik GeoJSON [lon, lat] menjadi [lat, lon]', () => {
    expect(routeLatLngs({ geometry: { coordinates: [[107.6, -6.9], [107.7, -6.95]] } })).toEqual([[-6.9, 107.6], [-6.95, 107.7]]);
    expect(routeLatLngs(null)).toEqual([]);
    expect(routeLatLngs({ geometry: { coordinates: [[1]] } })).toEqual([]);
  });

  test('tripMapData menggabungkan asal, lokasi donor, rute, dan destinasi JelajahLokal', () => {
    const trip = {
      event: { id: 'evt_1', name: 'A', lat: -6.9, lon: 107.6 },
      area: { risk_level: 'caution' },
      route: { max_risk_level: 'caution', geometry: { coordinates: [[107.5, -6.8], [107.6, -6.9]] } },
      nearby_destinations: [{ id: 'd1', name: 'Taman', lat: -6.901, lon: 107.601 }],
    };
    const m = tripMapData(trip, { lat: -6.8, lon: 107.5 });
    expect(m.points.map((p) => p.kind)).toEqual(['me', 'event', 'dest']);
    expect(m.points[2]).toMatchObject({ id: 'dest_d1', label: '1' });
    expect(m.route).toHaveLength(2);
    expect(m.routeColor).not.toBe('#1D4ED8');
    expect(tripMapData({ ...trip, route: null, nearby_destinations: null }, null).points.map((p) => p.kind)).toEqual(['event']);
  });

  test('upstreamStates membaca status tiap kelompok dari meta layanan integrasi', () => {
    const meta = { upstreams: {
      donorkita: { source: 'live', stale: false, available: true },
      kotasiaga: { source: 'mock', stale: false, available: true },
      jelajahlokal: { source: 'live', stale: true, available: false },
    } };
    expect(upstreamStates(meta).map((x) => x.state)).toEqual(['live', 'mock', 'down']);
    expect(upstreamStates(null, ['kotasiaga'])).toEqual([expect.objectContaining({ key: 'kotasiaga', state: 'unknown' })]);
  });
});
