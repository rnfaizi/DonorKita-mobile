// Validasi form di sisi aplikasi. Fungsi murni: mengembalikan objek { namaField: 'pesan' };
// objek kosong berarti valid. Server tetap memvalidasi ulang setiap input.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BLOOD_TYPES = ['a', 'b', 'ab', 'o'];
const RHESUS = ['positive', 'negative'];
const COMPONENTS = ['whole_blood', 'prc', 'platelets', 'plasma'];
const URGENCIES = ['normal', 'urgent', 'emergency'];

export const isValid = (errors) => Object.keys(errors).length === 0;

export function validateLogin({ email, password }) {
  const e = {};
  if (!email || !EMAIL_RE.test(email.trim())) e.email = 'Masukkan email yang valid';
  if (!password) e.password = 'Password wajib diisi';
  return e;
}

export function validateRegister({ name, email, password, confirm, role }) {
  const e = {};
  if (!name || name.trim().length < 2) e.name = 'Nama minimal 2 karakter';
  if (!email || !EMAIL_RE.test(email.trim())) e.email = 'Masukkan email yang valid';
  if (!password || password.length < 8) e.password = 'Password minimal 8 karakter';
  if (password !== confirm) e.confirm = 'Konfirmasi password tidak sama';
  if (!['donor', 'requester'].includes(role)) e.role = 'Pilih peran';
  return e;
}

export function parseDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((text || '').trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return date;
}

export function ageOn(birth, today = new Date()) {
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const beforeBirthday = today.getUTCMonth() < birth.getUTCMonth()
    || (today.getUTCMonth() === birth.getUTCMonth() && today.getUTCDate() < birth.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export function validateDonorProfile(p, today = new Date()) {
  const e = {};
  if (!p.display_name || p.display_name.trim().length < 2) e.display_name = 'Nama minimal 2 karakter';
  if (!BLOOD_TYPES.includes(p.blood_type)) e.blood_type = 'Pilih golongan darah';
  if (!RHESUS.includes(p.rhesus)) e.rhesus = 'Pilih rhesus';
  const birth = parseDate(p.birth_date);
  if (!birth) e.birth_date = 'Format tanggal YYYY-MM-DD';
  else if (birth > today) e.birth_date = 'Tanggal lahir tidak boleh di masa depan';
  else if (ageOn(birth, today) < 17) e.birth_date = 'Usia minimal pendonor 17 tahun';
  const w = Number(String(p.weight_kg).replace(',', '.'));
  if (!p.weight_kg || Number.isNaN(w)) e.weight_kg = 'Isi berat badan dalam kg';
  else if (w < 30 || w > 250) e.weight_kg = 'Berat badan 30 sampai 250 kg';
  const lat = Number(p.lat);
  const lon = Number(p.lon);
  if (p.lat === '' || Number.isNaN(lat) || lat < -90 || lat > 90) e.lat = 'Latitude -90 sampai 90';
  if (p.lon === '' || Number.isNaN(lon) || lon < -180 || lon > 180) e.lon = 'Longitude -180 sampai 180';
  return e;
}

export function validateRequest(r) {
  const e = {};
  if (!r.facility_id) e.facility_id = 'Pilih fasilitas tujuan';
  const ref = (r.patient_ref || '').trim();
  if (ref.length < 3 || ref.length > 40) e.patient_ref = 'Nomor formulir 3 sampai 40 karakter';
  if (!BLOOD_TYPES.includes(r.blood_type)) e.blood_type = 'Pilih golongan darah';
  if (!RHESUS.includes(r.rhesus)) e.rhesus = 'Pilih rhesus';
  if (!COMPONENTS.includes(r.component)) e.component = 'Pilih komponen darah';
  const units = Number(r.units);
  if (!Number.isInteger(units) || units < 1 || units > 10) e.units = 'Jumlah kantong 1 sampai 10';
  if (!URGENCIES.includes(r.urgency)) e.urgency = 'Pilih tingkat urgensi';
  const hours = Number(r.hours);
  if (!hours || hours <= 0 || hours > 24 * 14) e.hours = 'Pilih batas waktu';
  return e;
}

export function validateArrival({ code, outcome }) {
  const e = {};
  if (!/^[A-Za-z0-9]{6}$/.test((code || '').trim())) e.code = 'Kode kedatangan terdiri dari 6 huruf/angka';
  if (!['donated', 'deferred', 'no_show'].includes(outcome)) e.outcome = 'Pilih hasil kedatangan';
  return e;
}

export function validateReason(reason, min = 3) {
  return (reason || '').trim().length >= min ? {} : { reason: `Alasan minimal ${min} karakter` };
}

export function validateStockUnits(text) {
  const n = Number(text);
  return Number.isInteger(n) && n >= 0 && n <= 100000 ? null : 'Jumlah kantong harus bilangan bulat 0 sampai 100000';
}
