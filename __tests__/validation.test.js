import {
  isValid, validateArrival, validateDonorProfile, validateLogin, validateReason, validateRegister, validateRequest,
} from '../src/lib/validation';
import { buildRequestPayload, notificationTarget } from '../src/lib/payloads';

const TODAY = new Date(Date.UTC(2026, 10, 22));

describe('validateLogin', () => {
  it('menolak email tidak valid dan password kosong', () => {
    expect(validateLogin({ email: 'bukan-email', password: '' })).toEqual({
      email: expect.any(String), password: expect.any(String),
    });
  });
  it('menerima input benar', () => {
    expect(isValid(validateLogin({ email: 'pendonor@demo.test', password: 'x' }))).toBe(true);
  });
});

describe('validateRegister', () => {
  it('mewajibkan password 8 karakter dan konfirmasi sama', () => {
    const e = validateRegister({ name: 'Reza', email: 'a@b.co', password: 'pendek', confirm: 'beda', role: 'donor' });
    expect(Object.keys(e).sort()).toEqual(['confirm', 'password']);
  });
  it('menolak peran staff dari pendaftaran mandiri', () => {
    const e = validateRegister({ name: 'Reza', email: 'a@b.co', password: 'rahasia123', confirm: 'rahasia123', role: 'staff' });
    expect(e.role).toBeDefined();
  });
});

describe('validateDonorProfile', () => {
  const base = {
    display_name: 'Reza', blood_type: 'o', rhesus: 'positive', birth_date: '2004-05-01', weight_kg: '60',
    lat: '-6.9', lon: '107.6', available: true,
  };
  it('menerima profil lengkap', () => {
    expect(validateDonorProfile(base, TODAY)).toEqual({});
  });
  it('menolak usia di bawah 17 tahun dan tanggal tidak valid', () => {
    expect(validateDonorProfile({ ...base, birth_date: '2010-01-01' }, TODAY).birth_date).toMatch(/17/);
    expect(validateDonorProfile({ ...base, birth_date: '2004-02-30' }, TODAY).birth_date).toMatch(/YYYY/);
  });
  it('memeriksa batas berat dan koordinat', () => {
    const e = validateDonorProfile({ ...base, weight_kg: '20', lat: '95', lon: 'abc' }, TODAY);
    expect(Object.keys(e).sort()).toEqual(['lat', 'lon', 'weight_kg']);
  });
});

describe('validateRequest dan payload', () => {
  const form = {
    facility_id: 'fac_1', patient_ref: ' FPD-001 ', blood_type: 'a', rhesus: 'negative', component: 'prc',
    units: '2', urgency: 'urgent', hours: 24,
  };
  it('menerima form lengkap dan membentuk body API', () => {
    expect(validateRequest(form)).toEqual({});
    const now = new Date('2026-11-22T00:00:00Z');
    expect(buildRequestPayload(form, now)).toEqual({
      facility_id: 'fac_1', patient_ref: 'FPD-001', blood_type: 'a', rhesus: 'negative', component: 'prc',
      units: 2, urgency: 'urgent', needed_by: '2026-11-23T00:00:00.000Z',
    });
  });
  it('menolak jumlah kantong di luar 1..10 dan fasilitas kosong', () => {
    const e = validateRequest({ ...form, units: '11', facility_id: '' });
    expect(Object.keys(e).sort()).toEqual(['facility_id', 'units']);
  });
});

describe('form lain', () => {
  it('kode kedatangan 6 karakter', () => {
    expect(validateArrival({ code: 'AB12', outcome: 'donated' }).code).toBeDefined();
    expect(validateArrival({ code: 'ab12cd', outcome: 'donated' })).toEqual({});
  });
  it('alasan minimal', () => {
    expect(validateReason('ok', 3).reason).toBeDefined();
    expect(validateReason('stok habis', 5)).toEqual({});
  });
  it('notifikasi diarahkan ke layar sesuai peran', () => {
    expect(notificationTarget('inv_4', 'donor')).toBe('/invitation/inv_4');
    expect(notificationTarget('req_9', 'requester')).toBe('/request/req_9');
    expect(notificationTarget('req_9', 'donor')).toBeNull();
  });
});
