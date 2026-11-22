// Detail permintaan darah dan progres pencarian pendonor (live).
// Pemohon dapat membatalkan; petugas dapat memverifikasi (setujui/tolak dengan alasan).
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Badge, Button, Card, ErrorBanner, Field, LiveStatus, Loading, Muted, Row, Screen, Section } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { useAuth } from '../../lib/auth';
import { dateTime, distance } from '../../lib/format';
import { bloodLabel, COMPONENT_LABEL, REQUEST_STATUS, URGENCY_LABEL } from '../../lib/labels';
import { colors } from '../../lib/theme';
import { useLive } from '../../lib/useLive';
import { isValid, validateReason } from '../../lib/validation';

async function loadRequest(id) {
  const req = await Api.requests.get(id);
  let progress = null;
  if (['searching', 'fulfilled', 'expired', 'cancelled'].includes(req.data.status)) {
    progress = await Api.requests.progress(id).then((r) => r.data).catch(() => null);
  }
  return { meta: req.meta, data: { req: req.data, progress } };
}

const ACTIVE = ['submitted', 'verified', 'searching'];

export default function RequestDetail() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const isStaff = ['staff', 'admin'].includes(user.role);
  const live = useLive(() => loadRequest(id), [id]);
  const [mode, setMode] = useState(null); // 'reject' | 'cancel'
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  async function run(fn) {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      setMode(null);
      setReason('');
      await live.refresh();
    } catch (e) {
      setActionError(e);
    } finally {
      setBusy(false);
    }
  }

  function submitReason() {
    const e = validateReason(reason, mode === 'reject' ? 5 : 3);
    setErrors(e);
    if (!isValid(e)) return;
    run(() => (mode === 'reject' ? Api.requests.verify(id, 'reject', reason.trim()) : Api.requests.cancel(id, reason.trim())));
  }

  if (!live.data) {
    return <Screen><ErrorBanner error={live.error} />{live.loading ? <Loading /> : null}</Screen>;
  }
  const { req: r, progress: p } = live.data;
  const st = REQUEST_STATUS[r.status] || { label: r.status, tone: 'muted' };
  const pct = Math.min(100, Math.round((r.units_fulfilled / r.units_needed) * 100));
  const counts = p ? p.invitations : null;
  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      <ErrorBanner error={actionError || live.error} />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.title}>{r.facility_name}</Text>
          <Badge label={st.label} tone={st.tone} />
        </Row>
        <Text style={s.group}>{bloodLabel(r.blood_type, r.rhesus)}</Text>
        <Muted>{COMPONENT_LABEL[r.component]} · {URGENCY_LABEL[r.urgency]}</Muted>
        {r.patient_ref ? <Muted>No. formulir: {r.patient_ref}</Muted> : null}
        <Muted>Dibutuhkan sebelum {dateTime(r.needed_by)}</Muted>
        <Muted>Dibuat {dateTime(r.created_at)}</Muted>
        {r.closed_reason ? <Muted>Keterangan: {r.closed_reason}</Muted> : null}
      </Card>
      <Section>Progres</Section>
      <Card>
        <Muted>{r.units_fulfilled} dari {r.units_needed} kantong terpenuhi</Muted>
        <View style={s.bar}><View style={[s.fill, { width: `${pct}%` }]} /></View>
        {counts ? (
          <View style={{ marginTop: 8 }}>
            <Muted>Radius pencarian {distance(p.radius_m)} · putaran {p.round}</Muted>
            <Muted>
              Diundang {counts.invited || 0} · menerima {counts.accepted || 0} · menolak {counts.declined || 0}
              · donor {counts.donated || 0}
            </Muted>
          </View>
        ) : <Muted style={{ marginTop: 8 }}>Pencarian pendonor dimulai setelah permintaan diverifikasi.</Muted>}
      </Card>
      {isStaff && r.status === 'submitted' && mode !== 'reject' ? (
        <Row>
          <Button title="Setujui" style={{ flex: 1 }} loading={busy}
            onPress={() => run(() => Api.requests.verify(id, 'approve'))} />
          <Button title="Tolak" variant="danger" style={{ flex: 1 }} onPress={() => setMode('reject')} />
        </Row>
      ) : null}
      {!isStaff && ACTIVE.includes(r.status) && mode !== 'cancel' ? (
        <Button title="Batalkan permintaan" variant="secondary" onPress={() => setMode('cancel')} />
      ) : null}
      {mode ? (
        <Card>
          <Field label={mode === 'reject' ? 'Alasan penolakan' : 'Alasan pembatalan'} value={reason}
            onChangeText={setReason} error={errors.reason} multiline />
          <Row>
            <Button title="Kirim" variant="danger" style={{ flex: 1 }} loading={busy} onPress={submitReason} />
            <Button title="Batal" variant="ghost" style={{ flex: 1 }} onPress={() => { setMode(null); setErrors({}); }} />
          </Row>
        </Card>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 17, fontWeight: '700', color: colors.navy, flex: 1 },
  group: { fontSize: 32, fontWeight: '800', color: colors.primary, marginVertical: 6 },
  bar: { height: 10, backgroundColor: colors.border, borderRadius: 5, marginTop: 8, overflow: 'hidden' },
  fill: { height: 10, backgroundColor: colors.primary },
});
