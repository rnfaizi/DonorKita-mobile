// Label bahasa Indonesia untuk nilai enum API (kode tetap bahasa Inggris sesuai kontrak).
export const BLOOD_TYPE_LABEL = { a: 'A', b: 'B', ab: 'AB', o: 'O' };
export const RHESUS_LABEL = { positive: '+', negative: '−' };
export const COMPONENT_LABEL = { whole_blood: 'Darah lengkap', prc: 'PRC', platelets: 'Trombosit', plasma: 'Plasma' };
export const URGENCY_LABEL = { normal: 'Normal', urgent: 'Mendesak', emergency: 'Darurat' };
export const ROLE_LABEL = { donor: 'Pendonor', requester: 'Pemohon', staff: 'Petugas UDD/RS', admin: 'Admin' };
export const LEVEL_LABEL = { sufficient: 'Cukup', low: 'Menipis', critical: 'Kritis' };

export const REQUEST_STATUS = {
  submitted: { label: 'Menunggu verifikasi', tone: 'warn' },
  verified: { label: 'Terverifikasi', tone: 'info' },
  searching: { label: 'Mencari pendonor', tone: 'info' },
  fulfilled: { label: 'Terpenuhi', tone: 'ok' },
  expired: { label: 'Kedaluwarsa', tone: 'muted' },
  cancelled: { label: 'Dibatalkan', tone: 'muted' },
  rejected: { label: 'Ditolak', tone: 'bad' },
};

export const INVITATION_STATUS = {
  invited: { label: 'Menunggu respons', tone: 'warn' },
  accepted: { label: 'Diterima', tone: 'info' },
  declined: { label: 'Ditolak', tone: 'muted' },
  expired: { label: 'Kedaluwarsa', tone: 'muted' },
  donated: { label: 'Sudah donor', tone: 'ok' },
  deferred: { label: 'Ditunda', tone: 'bad' },
  no_show: { label: 'Tidak hadir', tone: 'muted' },
  cancelled: { label: 'Dibatalkan', tone: 'muted' },
};

export const RESERVATION_STATUS = {
  reserved: { label: 'Terdaftar', tone: 'info' },
  cancelled: { label: 'Dibatalkan', tone: 'muted' },
  donated: { label: 'Sudah donor', tone: 'ok' },
  deferred: { label: 'Ditunda', tone: 'bad' },
  no_show: { label: 'Tidak hadir', tone: 'muted' },
};

export const ELIGIBILITY_REASON = {
  profile_incomplete: 'Profil pendonor belum lengkap',
  under_age: 'Usia di bawah 17 tahun',
  over_age_review: 'Usia memerlukan pertimbangan dokter',
  under_weight: 'Berat badan di bawah 45 kg',
  interval_not_met: 'Belum melewati masa jeda sejak donor terakhir',
  yearly_limit_reached: 'Sudah mencapai batas donor dalam setahun',
  deferred: 'Sedang dalam masa penundaan',
  screening_required: 'Perlu mengisi pra-skrining',
  screening_flagged: 'Jawaban pra-skrining perlu ditinjau petugas',
};

export const bloodLabel = (type, rhesus) => `${BLOOD_TYPE_LABEL[type] || '?'}${RHESUS_LABEL[rhesus] || ''}`;

export function groupKeyLabel(key) {
  const [type, rhesus] = String(key).split('_');
  return bloodLabel(type, rhesus);
}

// Layanan integrasi: istilah KotaSiaga (risk_level, kondisi cuaca) dan JelajahLokal (kategori destinasi).
export const RISK_LABEL = { safe: { label: 'Aman', tone: 'ok' }, caution: { label: 'Waspada', tone: 'warn' },
  danger: { label: 'Bahaya', tone: 'bad' } };
export const WEATHER_LABEL = { clear: 'Cerah', cloudy: 'Berawan', rain: 'Hujan', heavy_rain: 'Hujan lebat',
  storm: 'Badai' };
export const ADVICE_TONE = { go: 'ok', caution: 'warn', avoid: 'bad', unknown: 'muted' };
