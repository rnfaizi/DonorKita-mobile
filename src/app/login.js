import { Link } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';

import { Button, Card, ErrorBanner, Field, Muted, Screen } from '../components/ui';
import { useAuth } from '../lib/auth';
import { API_BASE_URL } from '../lib/config';
import { colors } from '../lib/theme';
import { isValid, validateLogin } from '../lib/validation';

const DEMO = [
  { label: 'Pendonor', email: 'pendonor@demo.test' },
  { label: 'Pemohon', email: 'pemohon@demo.test' },
  { label: 'Petugas', email: 'petugas@demo.test' },
];

export default function Login() {
  const { signIn } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    const e = validateLogin(form);
    setErrors(e);
    if (!isValid(e)) return;
    setBusy(true);
    setApiError(null);
    try {
      await signIn(form.email, form.password);
    } catch (err) {
      setApiError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'left', 'right']}>
        <View style={s.hero}>
          <Image source={require('../../assets/icon.png')} style={s.logo} accessibilityLabel="Logo DonorKita" />
          <Text style={s.brand}>DonorKita</Text>
          <Muted style={{ textAlign: 'center' }}>Mempertemukan kebutuhan darah dengan pendonor terdekat</Muted>
        </View>
        <Card>
          <ErrorBanner error={apiError} />
          <Field label="Email" value={form.email} onChangeText={set('email')} error={errors.email}
            autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="nama@email.com" />
          <Field label="Password" value={form.password} onChangeText={set('password')} error={errors.password}
            secureTextEntry autoComplete="password" placeholder="Password" onSubmitEditing={submit} />
          <Button title="Masuk" onPress={submit} loading={busy} />
          <Link href="/register" asChild>
            <Button title="Belum punya akun? Daftar" variant="ghost" />
          </Link>
        </Card>
        <Card>
          <Text style={s.demoTitle}>Akun demo (password DonorKita123)</Text>
          <View style={s.demoRow}>
            {DEMO.map((d) => (
              <Button key={d.email} title={d.label} variant="secondary" style={{ flex: 1 }}
                onPress={() => setForm({ email: d.email, password: 'DonorKita123' })} />
            ))}
          </View>
        </Card>
        <Muted style={{ textAlign: 'center' }}>Server: {API_BASE_URL}</Muted>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 32, marginBottom: 24, gap: 4 },
  // Logo sama dengan ikon aplikasi: tetesan putih bertanda tambah di atas merah marun.
  logo: { width: 72, height: 72, borderRadius: 18, marginBottom: 8 },
  brand: { fontSize: 30, fontWeight: '800', color: colors.primary },
  demoTitle: { fontWeight: '600', color: colors.navy, marginBottom: 8 },
  demoRow: { flexDirection: 'row', gap: 8 },
});
