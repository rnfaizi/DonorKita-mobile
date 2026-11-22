/**
 * @jest-environment node
 */
// Uji alur nyata terhadap backend DonorKita. Hanya berjalan bila INTEGRATION=1, mis.:
//   INTEGRATION=1 EXPO_PUBLIC_API_BASE_URL=http://localhost:8081/api npx jest integration
// Jalankan pada basis data backend yang baru (SEED_DEMO=true): setelah alur ini pendonor demo sudah
// berdonasi sehingga masuk masa jeda 60 hari dan tidak bisa diundang lagi.
jest.mock('expo-secure-store', () => {
  const store = {};
  return {
    getItemAsync: async (k) => (k in store ? store[k] : null),
    setItemAsync: async (k, v) => { store[k] = v; },
    deleteItemAsync: async (k) => { delete store[k]; },
  };
});

// jest-expo mengganti fetch dengan implementasi Expo yang tidak berjalan di Node; pakai modul http/https.
function nodeFetch(url, init = {}) {
  const lib = url.startsWith('https') ? require('https') : require('http');
  return new Promise((resolve, reject) => {
    const req = lib.request(url, { method: init.method || 'GET', headers: init.headers }, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({
        ok: res.statusCode >= 200 && res.statusCode < 300,
        status: res.statusCode,
        json: async () => JSON.parse(body),
      }));
    });
    req.on('error', reject);
    if (init.body) req.write(init.body);
    req.end();
  });
}
global.fetch = nodeFetch;

const Api = require('../src/lib/ApiService');
const { buildRequestPayload } = require('../src/lib/payloads');

const PASSWORD = process.env.DEMO_PASSWORD || 'DonorKita123';
const run = process.env.INTEGRATION === '1' ? describe : describe.skip;

run('alur lengkap lewat ApiService', () => {
  jest.setTimeout(30000);
  let donor;
  let requestId;

  it('pendonor: profil, pra-skrining, kelayakan', async () => {
    const u = await Api.auth.login('pendonor@demo.test', PASSWORD);
    expect(u.role).toBe('donor');
    donor = (await Api.donors.me()).data;
    const e = await Api.donors.screening({
      feeling_healthy: true, fever_last_2_weeks: false, antibiotics_last_week: false,
      tattoo_or_piercing_last_6_months: false, pregnant_or_breastfeeding: false, transfusion_last_year: false,
    });
    expect(e.data.eligible).toBe(true);
    await Api.auth.logout();
  });

  it('pemohon: membuat permintaan sesuai golongan pendonor demo', async () => {
    await Api.auth.login('pemohon@demo.test', PASSWORD);
    const fac = await Api.facilities.list({ lat: donor.lat, lon: donor.lon, radius_m: 5000 });
    expect(fac.data.length).toBeGreaterThan(0);
    const created = await Api.requests.create(buildRequestPayload({
      facility_id: fac.data[0].id, patient_ref: 'FPD-INT-001', blood_type: donor.blood_type, rhesus: donor.rhesus,
      component: 'prc', units: '1', urgency: 'urgent', hours: 24,
    }));
    requestId = created.data.id;
    expect(created.data.status).toBe('submitted');
    const mine = await Api.requests.mine();
    expect(mine.data.some((r) => r.id === requestId)).toBe(true);
    expect(typeof mine.meta.seq).toBe('number');
    await Api.auth.logout();
  });

  it('petugas: verifikasi permintaan memulai pencarian pendonor', async () => {
    await Api.auth.login('petugas@demo.test', PASSWORD);
    const pending = await Api.requests.list({ status: 'submitted' });
    expect(pending.data.some((r) => r.id === requestId)).toBe(true);
    const v = await Api.requests.verify(requestId, 'approve');
    expect(v.data.status).toBe('searching');
    const p = await Api.requests.progress(requestId);
    expect(p.data.invitations.invited).toBeGreaterThan(0);
    await Api.auth.logout();
  });

  it('pendonor menerima undangan, petugas mencatat donasi, permintaan terpenuhi', async () => {
    await Api.auth.login('pendonor@demo.test', PASSWORD);
    const inv = await Api.invitations.list({ status: 'invited' });
    const mine = inv.data.find((i) => i.request_id === requestId);
    expect(mine).toBeDefined();
    const accepted = await Api.invitations.accept(mine.id);
    expect(accepted.data.code).toMatch(/^[A-Z0-9]{6}$/);
    await Api.auth.logout();

    await Api.auth.login('petugas@demo.test', PASSWORD);
    const arrival = await Api.arrivals.record(accepted.data.code, 'donated');
    expect(arrival.data.status).toBe('donated');
    const r = await Api.requests.get(requestId);
    expect(r.data.status).toBe('fulfilled');
    await Api.auth.logout();
  });

  it('data live: kegiatan, stok, notifikasi, /changes', async () => {
    await Api.auth.login('pemohon@demo.test', PASSWORD);
    const ev = await Api.events.list({ lat: donor.lat, lon: donor.lon, radius_m: 30000 });
    expect(Array.isArray(ev.data)).toBe(true);
    if (ev.data.length) {
      const detail = await Api.events.get(ev.data[0].id);
      expect(Array.isArray(detail.data.slots)).toBe(true);
    }
    const st = await Api.stock.list({ lat: donor.lat, lon: donor.lon, radius_m: 30000 });
    expect(st.meta).toEqual(expect.objectContaining({ source: expect.any(String), stale: expect.any(Boolean) }));
    const ntf = await Api.notifications.list();
    expect(ntf.data.length).toBeGreaterThan(0);
    const ch = await Api.changes.since(0);
    expect(typeof ch.meta.latest_seq).toBe('number');
    await Api.auth.logout();
  });

  it('error API diteruskan dengan pesan dari server', async () => {
    await expect(Api.auth.login('pendonor@demo.test', 'salah-password')).rejects.toMatchObject({ status: 401 });
  });
});
