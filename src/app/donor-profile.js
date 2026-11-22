// Form profil pendonor (buat/ubah) dengan validasi.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Switch } from 'react-native';

import { Button, Card, Choice, ErrorBanner, Field, Loading, Muted, Row, Screen } from '../components/ui';
import * as Api from '../lib/ApiService';
import { DEFAULT_LOCATION } from '../lib/config';
import { buildDonorPayload } from '../lib/payloads';
import { BLOOD_TYPE_LABEL } from '../lib/labels';
import { colors } from '../lib/theme';
import { isValid, validateDonorProfile } from '../lib/validation';

export default function DonorProfile() {
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    Api.donors.me()
      .then((r) => {
        const p = r.data;
        setForm({ ...p, weight_kg: String(p.weight_kg), lat: String(p.lat), lon: String(p.lon) });
      })
      .catch((e) => {
        if (e.status !== 404) setApiError(e);
        setForm({
          display_name: '', blood_type: '', rhesus: 'positive', birth_date: '', weight_kg: '',
          lat: String(DEFAULT_LOCATION.lat), lon: String(DEFAULT_LOCATION.lon), available: true,
        });
      });
  }, []);

  async function submit() {
    const e = validateDonorProfile(form);
    setErrors(e);
    if (!isValid(e)) return;
    setBusy(true);
    setApiError(null);
    try {
      await Api.donors.save(buildDonorPayload(form));
      router.back();
    } catch (err) {
      setApiError(err);
    } finally {
      setBusy(false);
    }
  }

  if (!form) return <Screen><Loading /></Screen>;
  return (
    <Screen>
      <ErrorBanner error={apiError} />
      <Card>
        <Field label="Nama tampilan" value={form.display_name} onChangeText={set('display_name')} error={errors.display_name} />
        <Choice label="Golongan darah" value={form.blood_type} onChange={set('blood_type')} error={errors.blood_type}
          options={Object.entries(BLOOD_TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
        <Choice label="Rhesus" value={form.rhesus} onChange={set('rhesus')} error={errors.rhesus}
          options={[{ value: 'positive', label: 'Positif (+)' }, { value: 'negative', label: 'Negatif (−)' }]} />
        <Field label="Tanggal lahir" value={form.birth_date} onChangeText={set('birth_date')} error={errors.birth_date}
          placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" />
        <Field label="Berat badan (kg)" value={form.weight_kg} onChangeText={set('weight_kg')} error={errors.weight_kg}
          keyboardType="decimal-pad" />
        <Row>
          <Field label="Latitude" value={form.lat} onChangeText={set('lat')} error={errors.lat} style={{ flex: 1 }}
            keyboardType="numbers-and-punctuation" />
          <Field label="Longitude" value={form.lon} onChangeText={set('lon')} error={errors.lon} style={{ flex: 1 }}
            keyboardType="numbers-and-punctuation" />
        </Row>
        <Muted style={{ marginBottom: 10 }}>Perkiraan lokasi domisili, dipakai untuk mencari kebutuhan darah terdekat.</Muted>
        <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <Muted style={{ color: colors.text, fontSize: 15 }}>Bersedia menerima undangan donor</Muted>
          <Switch value={form.available} onValueChange={set('available')} trackColor={{ true: colors.primary }} />
        </Row>
        <Button title="Simpan profil" onPress={submit} loading={busy} />
      </Card>
    </Screen>
  );
}
