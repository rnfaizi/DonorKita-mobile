jest.mock('expo-secure-store', () => {
  const store = {};
  return {
    getItemAsync: jest.fn(async (k) => (k in store ? store[k] : null)),
    setItemAsync: jest.fn(async (k, v) => { store[k] = v; }),
    deleteItemAsync: jest.fn(async (k) => { delete store[k]; }),
  };
});

const Api = require('../src/lib/ApiService');

const json = (status, body) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });

beforeEach(async () => {
  global.fetch = jest.fn();
  await Api.tokens.clear();
});

it('login menyimpan token dan mengirim Bearer pada permintaan berikutnya', async () => {
  fetch
    .mockReturnValueOnce(json(200, { data: { access_token: 'A1', refresh_token: 'R1', user: { id: '2', role: 'donor' } } }))
    .mockReturnValueOnce(json(200, { data: [], meta: { seq: 5, source: 'mock', stale: false } }));
  const user = await Api.auth.login('pendonor@demo.test', 'DonorKita123');
  expect(user.role).toBe('donor');
  const r = await Api.invitations.list({ status: 'invited' });
  expect(r.meta.seq).toBe(5);
  const [url, init] = fetch.mock.calls[1];
  expect(url).toMatch(/\/invitations\?status=invited$/);
  expect(init.headers.Authorization).toBe('Bearer A1');
  expect(init.headers['X-Request-ID']).toBeTruthy();
});

it('mengubah format error API menjadi ApiError', async () => {
  fetch.mockReturnValueOnce(json(409, { error: { code: 'conflict', message: 'Slot sudah penuh', request_id: 'abc' } }));
  await expect(Api.events.reserve('evt_1', '2026-11-22T03:00:00Z')).rejects.toMatchObject({
    status: 409, code: 'conflict', message: 'Slot sudah penuh', requestId: 'abc',
  });
});

it('refresh token sekali saat access token kedaluwarsa lalu mengulang permintaan', async () => {
  await Api.tokens.save('OLD', 'R1');
  fetch
    .mockReturnValueOnce(json(401, { error: { code: 'invalid_token', message: 'Token kedaluwarsa' } }))
    .mockReturnValueOnce(json(200, { data: { access_token: 'NEW', refresh_token: 'R2' } }))
    .mockReturnValueOnce(json(200, { data: { id: '2' }, meta: { seq: 1 } }));
  const r = await Api.auth.me();
  expect(r.data.id).toBe('2');
  expect(fetch.mock.calls[1][0]).toMatch(/\/auth\/refresh$/);
  expect(fetch.mock.calls[2][1].headers.Authorization).toBe('Bearer NEW');
});

it('memanggil handler sesi berakhir bila refresh gagal', async () => {
  const expired = jest.fn();
  Api.setSessionExpiredHandler(expired);
  await Api.tokens.save('OLD', 'R1');
  fetch
    .mockReturnValueOnce(json(401, { error: { code: 'invalid_token', message: 'x' } }))
    .mockReturnValueOnce(json(401, { error: { code: 'invalid_token', message: 'refresh ditolak' } }));
  await expect(Api.auth.me()).rejects.toMatchObject({ status: 401 });
  expect(expired).toHaveBeenCalled();
});

it('kesalahan jaringan menjadi network_error', async () => {
  fetch.mockReturnValueOnce(Promise.reject(new TypeError('Network request failed')));
  await expect(Api.stock.list({})).rejects.toMatchObject({ code: 'network_error', status: 0 });
});

it('memanggil layanan integrasi dengan base URL sendiri dan token DonorKita', async () => {
  await Api.tokens.save('A1', 'R1');
  fetch.mockReturnValueOnce(json(200, { data: { advice: { level: 'go' } }, meta: { source: 'live', stale: false } }));
  const r = await Api.integration.eventTrip('evt_1', { lat: -6.93, lon: 107.6 });
  expect(r.data.advice.level).toBe('go');
  const [url, init] = fetch.mock.calls[0];
  expect(url).toBe('https://donorkita-integration.vercel.app/donation-events/evt_1/trip?from_lat=-6.93&from_lon=107.6');
  expect(init.headers.Authorization).toBe('Bearer A1');
});

it('undangan tanpa titik asal tidak mengirim from_lat/from_lon', async () => {
  await Api.tokens.save('A1', 'R1');
  fetch.mockReturnValueOnce(json(200, { data: {}, meta: {} }));
  await Api.integration.invitationTrip('inv_3', null);
  expect(fetch.mock.calls[0][0]).toBe('https://donorkita-integration.vercel.app/invitations/inv_3/trip');
});
