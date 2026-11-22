// Form permintaan darah baru (pemohon/petugas) dengan validasi.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { Button, Card, Choice, ErrorBanner, Field, Loading, Muted, Screen } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { DEFAULT_LOCATION } from '../../lib/config';
import { BLOOD_TYPE_LABEL, COMPONENT_LABEL, URGENCY_LABEL } from '../../lib/labels';
import { buildRequestPayload } from '../../lib/payloads';
import { isValid, validateRequest } from '../../lib/validation';

const opts = (obj) => Object.entries(obj).map(([value, label]) => ({ value, label }));
const DEADLINES = [
  { value: 6, label: '6 jam' },
  { value: 12, label: '12 jam' },
  { value: 24, label: '1 hari' },
  { value: 72, label: '3 hari' },
  { value: 168, label: '7 hari' },
];

export default function NewRequest() {
  const [facilities, setFacilities] = useState(null);
  const [form, setForm] = useState({
    facility_id: '', patient_ref: '', blood_type: '', rhesus: 'positive', component: 'prc', units: '1',
    urgency: 'normal', hours: 24,
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    Api.facilities.list({ ...DEFAULT_LOCATION, radius_m: 50000 })
      .then((r) => setFacilities(r.data))
      .catch((e) => { setApiError(e); setFacilities([]); });
  }, []);

  async function submit() {
    const e = validateRequest(form);
    setErrors(e);
    if (!isValid(e)) return;
    setBusy(true);
    setApiError(null);
    try {
      const r = await Api.requests.create(buildRequestPayload(form));
      router.replace(`/request/${r.data.id}`);
    } catch (err) {
      setApiError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <ErrorBanner error={apiError} />
      <Card>
        {facilities === null ? <Loading /> : (
          <Choice label="Fasilitas tujuan" value={form.facility_id} onChange={set('facility_id')} error={errors.facility_id}
            options={facilities.map((f) => ({ value: f.id, label: f.name }))} />
        )}
        <Field label="Nomor formulir permintaan RS" value={form.patient_ref} onChangeText={set('patient_ref')}
          error={errors.patient_ref} autoCapitalize="characters" placeholder="mis. FPD-2026-0123"
          hint="Hanya terlihat oleh Anda dan petugas" />
        <Choice label="Golongan darah" value={form.blood_type} onChange={set('blood_type')} error={errors.blood_type}
          options={opts(BLOOD_TYPE_LABEL)} />
        <Choice label="Rhesus" value={form.rhesus} onChange={set('rhesus')} error={errors.rhesus}
          options={[{ value: 'positive', label: 'Positif (+)' }, { value: 'negative', label: 'Negatif (−)' }]} />
        <Choice label="Komponen" value={form.component} onChange={set('component')} error={errors.component}
          options={opts(COMPONENT_LABEL)} />
        <Field label="Jumlah kantong" value={form.units} onChangeText={set('units')} error={errors.units}
          keyboardType="number-pad" hint="1 sampai 10" />
        <Choice label="Urgensi" value={form.urgency} onChange={set('urgency')} error={errors.urgency}
          options={opts(URGENCY_LABEL)} />
        <Choice label="Dibutuhkan dalam" value={form.hours} onChange={set('hours')} error={errors.hours} options={DEADLINES} />
        <Button title="Kirim permintaan" onPress={submit} loading={busy} />
        <Muted>Permintaan diverifikasi petugas UDD/RS sebelum pendonor diundang.</Muted>
      </Card>
    </Screen>
  );
}
