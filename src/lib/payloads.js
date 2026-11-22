// Pengubah isi form menjadi body API, dan pemetaan notifikasi ke layar. Fungsi murni agar mudah diuji.

export function buildRequestPayload(form, now = new Date()) {
  return {
    facility_id: form.facility_id,
    patient_ref: form.patient_ref.trim(),
    blood_type: form.blood_type,
    rhesus: form.rhesus,
    component: form.component,
    units: Number(form.units),
    urgency: form.urgency,
    needed_by: new Date(now.getTime() + Number(form.hours) * 3600000).toISOString(),
  };
}

export function buildDonorPayload(form) {
  return {
    display_name: form.display_name.trim(),
    blood_type: form.blood_type,
    rhesus: form.rhesus,
    birth_date: form.birth_date.trim(),
    weight_kg: Number(String(form.weight_kg).replace(',', '.')),
    lat: Number(form.lat),
    lon: Number(form.lon),
    available: form.available,
  };
}

export const SCREENING_QUESTIONS = [
  ['feeling_healthy', 'Apakah Anda merasa sehat hari ini?'],
  ['fever_last_2_weeks', 'Apakah Anda demam dalam 2 minggu terakhir?'],
  ['antibiotics_last_week', 'Apakah Anda minum antibiotik dalam 1 minggu terakhir?'],
  ['tattoo_or_piercing_last_6_months', 'Apakah Anda membuat tato atau tindik dalam 6 bulan terakhir?'],
  ['pregnant_or_breastfeeding', 'Apakah Anda sedang hamil atau menyusui?'],
  ['transfusion_last_year', 'Apakah Anda menerima transfusi darah dalam 1 tahun terakhir?'],
];

export function notificationTarget(refId, role) {
  if (!refId) return null;
  if (refId.startsWith('inv_')) return role === 'donor' ? `/invitation/${refId}` : null;
  if (refId.startsWith('req_')) return role === 'donor' ? null : `/request/${refId}`;
  if (refId.startsWith('evt_')) return `/event/${refId}`;
  return null;
}
