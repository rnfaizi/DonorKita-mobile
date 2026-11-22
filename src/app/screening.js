// Pra-skrining kesehatan sebelum donor (6 pertanyaan ya/tidak). Semua pertanyaan wajib dijawab.
import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Banner, Button, Card, Choice, ErrorBanner, Muted, Screen } from '../components/ui';
import * as Api from '../lib/ApiService';
import { ELIGIBILITY_REASON } from '../lib/labels';
import { SCREENING_QUESTIONS } from '../lib/payloads';
import { colors } from '../lib/theme';

const YES_NO = [{ value: true, label: 'Ya' }, { value: false, label: 'Tidak' }];

export default function Screening() {
  const [answers, setAnswers] = useState({});
  const [missing, setMissing] = useState(false);
  const [result, setResult] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const incomplete = SCREENING_QUESTIONS.some(([k]) => typeof answers[k] !== 'boolean');
    setMissing(incomplete);
    if (incomplete) return;
    setBusy(true);
    setApiError(null);
    try {
      const r = await Api.donors.screening(answers);
      setResult(r.data);
    } catch (e) {
      setApiError(e);
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <Screen>
        <Card>
          <Text style={{ fontSize: 18, fontWeight: '700', color: result.eligible ? colors.ok : colors.bad }}>
            {result.eligible ? 'Anda siap menerima undangan donor' : 'Anda belum dapat donor saat ini'}
          </Text>
          {(result.reasons || []).map((r) => <Muted key={r}>• {ELIGIBILITY_REASON[r] || r}</Muted>)}
          <Muted style={{ marginTop: 8 }}>Keputusan akhir tetap pada pemeriksaan petugas di lokasi donor.</Muted>
        </Card>
        <Button title="Selesai" onPress={() => router.back()} />
      </Screen>
    );
  }
  return (
    <Screen>
      <ErrorBanner error={apiError} />
      {missing ? <Banner text="Jawab semua pertanyaan terlebih dahulu." tone="warn" /> : null}
      {SCREENING_QUESTIONS.map(([key, q]) => (
        <Card key={key}>
          <Choice label={q} options={YES_NO} value={answers[key]}
            onChange={(v) => setAnswers((a) => ({ ...a, [key]: v }))}
            error={missing && typeof answers[key] !== 'boolean' ? 'Wajib dijawab' : null} />
        </Card>
      ))}
      <Button title="Kirim jawaban" onPress={submit} loading={busy} />
    </Screen>
  );
}
