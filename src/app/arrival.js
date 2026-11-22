// Petugas: mencatat kedatangan pendonor berdasarkan kode 6 karakter dari undangan yang diterima.
import { useState } from 'react';

import { Banner, Button, Card, Choice, ErrorBanner, Field, Muted, Screen } from '../components/ui';
import * as Api from '../lib/ApiService';
import { isValid, validateArrival } from '../lib/validation';

const OUTCOMES = [
  { value: 'donated', label: 'Berhasil donor' },
  { value: 'deferred', label: 'Ditunda (tidak lolos)' },
  { value: 'no_show', label: 'Tidak hadir' },
];

export default function Arrival() {
  const [form, setForm] = useState({ code: '', outcome: 'donated' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    const e = validateArrival(form);
    setErrors(e);
    if (!isValid(e)) return;
    setBusy(true);
    setApiError(null);
    setDone(null);
    try {
      const r = await Api.arrivals.record(form.code.trim().toUpperCase(), form.outcome);
      setDone(r.data);
      setForm({ code: '', outcome: 'donated' });
    } catch (err) {
      setApiError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <ErrorBanner error={apiError} />
      {done ? <Banner tone="ok" text={`Tercatat: ${OUTCOMES.find((o) => o.value === done.status)?.label || done.status}`} /> : null}
      <Card>
        <Field label="Kode kedatangan" value={form.code} onChangeText={set('code')} error={errors.code}
          autoCapitalize="characters" maxLength={6} placeholder="ABC123" />
        <Choice label="Hasil" options={OUTCOMES} value={form.outcome} onChange={set('outcome')} error={errors.outcome} />
        <Button title="Simpan" onPress={submit} loading={busy} />
        <Muted>Kode ditunjukkan pendonor setelah menerima undangan.</Muted>
      </Card>
    </Screen>
  );
}
