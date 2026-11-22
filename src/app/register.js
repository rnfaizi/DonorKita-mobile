import { useState } from 'react';

import { Button, Card, Choice, ErrorBanner, Field, Muted, Screen } from '../components/ui';
import { useAuth } from '../lib/auth';
import { isValid, validateRegister } from '../lib/validation';

export default function Register() {
  const { signUp } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: 'donor' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    const e = validateRegister(form);
    setErrors(e);
    if (!isValid(e)) return;
    setBusy(true);
    setApiError(null);
    try {
      await signUp(form);
    } catch (err) {
      setApiError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Card>
        <ErrorBanner error={apiError} />
        <Choice label="Saya mendaftar sebagai" value={form.role} onChange={set('role')} error={errors.role}
          options={[{ value: 'donor', label: 'Pendonor' }, { value: 'requester', label: 'Pemohon darah' }]} />
        <Field label="Nama lengkap" value={form.name} onChangeText={set('name')} error={errors.name} />
        <Field label="Email" value={form.email} onChangeText={set('email')} error={errors.email}
          autoCapitalize="none" keyboardType="email-address" />
        <Field label="Password" value={form.password} onChangeText={set('password')} error={errors.password}
          secureTextEntry hint="Minimal 8 karakter" />
        <Field label="Ulangi password" value={form.confirm} onChangeText={set('confirm')} error={errors.confirm}
          secureTextEntry />
        <Button title="Daftar dan Masuk" onPress={submit} loading={busy} />
        <Muted>Akun petugas UDD/RS dibuat oleh admin.</Muted>
      </Card>
    </Screen>
  );
}
