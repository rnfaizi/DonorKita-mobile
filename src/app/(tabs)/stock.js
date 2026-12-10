// Stok darah per fasilitas di sekitar (live). Pendonor dan pemohon melihat; petugas juga bisa memperbarui
// stok langsung dari kartu fasilitas (PUT /blood-stock/{facility_id}).
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { EmptyState, SectionHeader, Summary } from '../../components/hub';
import { Button, Card, Choice, ErrorBanner, LiveStatus, Loading, Muted, Row, Screen } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { useAuth } from '../../lib/auth';
import { DEFAULT_LOCATION, NEARBY_RADIUS_M } from '../../lib/config';
import { dateTime, distance } from '../../lib/format';
import { stockAlerts } from '../../lib/home';
import { bloodLabel, COMPONENT_LABEL, LEVEL_LABEL } from '../../lib/labels';
import { colors, radius, space, tone } from '../../lib/theme';
import { useLive } from '../../lib/useLive';

const LEVELS = [
  { value: '', label: 'Semua' },
  { value: 'low', label: 'Menipis' },
  { value: 'critical', label: 'Kritis' },
];
const LEVEL_TONE = { sufficient: 'ok', low: 'warn', critical: 'bad' };
const LEVEL_ICON = { sufficient: 'checkmark-circle', low: 'trending-down', critical: 'alert-circle' };
const GROUPS = ['a', 'b', 'ab', 'o'].flatMap((t) => ['positive', 'negative'].map((r) => ({ blood_type: t, rhesus: r })));
const key = (g) => `${g.blood_type}_${g.rhesus}`;

export default function Stock() {
  const { user } = useAuth();
  const isStaff = ['staff', 'admin'].includes(user.role);
  const [level, setLevel] = useState('');
  const [component, setComponent] = useState('prc');
  const live = useLive(
    () => Api.stock.list({ ...DEFAULT_LOCATION, radius_m: NEARBY_RADIUS_M * 2, level }),
    [level],
  );
  const alerts = stockAlerts(live.data, component);
  const crit = alerts.filter((a) => a.level === 'critical').length;
  const low = alerts.length - crit;
  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      {live.data ? (
        <Summary
          icon={crit ? 'alert-circle' : low ? 'trending-down' : 'checkmark-circle'}
          tone={crit ? 'bad' : low ? 'warn' : 'ok'}
          text={alerts.length
            ? `${COMPONENT_LABEL[component]}: ${crit ? `${crit} golongan kritis` : ''}${crit && low ? ', ' : ''}${low ? `${low} golongan menipis` : ''} di fasilitas sekitar.`
            : `${COMPONENT_LABEL[component]}: semua golongan dalam stok aman.`} />
      ) : null}
      <Text style={s.filterLabel}>Komponen</Text>
      <Choice value={component} onChange={setComponent}
        options={Object.entries(COMPONENT_LABEL).map(([value, label]) => ({ value, label }))} />
      <Text style={s.filterLabel}>Status stok</Text>
      <Choice options={LEVELS} value={level} onChange={setLevel} />
      <ErrorBanner error={live.error} />
      {live.loading && !live.data ? <Loading /> : null}
      {live.data && live.data.length === 0 ? (
        <EmptyState icon="water-outline" title="Tidak ada data stok untuk filter ini"
          text="Coba pilih status Semua atau komponen lain." action={level ? 'Tampilkan semua' : null} onAction={() => setLevel('')} />
      ) : null}
      {live.data && live.data.length > 0 ? (
        <SectionHeader title="Fasilitas sekitar" subtitle={`${live.data.length} fasilitas dalam ${(NEARBY_RADIUS_M * 2) / 1000} km`} />
      ) : null}
      {(live.data || []).map((f) => (
        <FacilityStock key={f.facility_id} f={f} component={component} canEdit={isStaff} filtered={Boolean(level)}
          onSaved={live.refresh} />
      ))}
      <Row style={s.legend}>
        {['sufficient', 'low', 'critical'].map((l) => (
          <Row key={l} style={{ gap: 4 }}>
            <Ionicons name={LEVEL_ICON[l]} size={14} color={tone[LEVEL_TONE[l]].fg} />
            <Muted>{LEVEL_LABEL[l]}</Muted>
          </Row>
        ))}
        <Muted>· kritis ≤ 3, menipis ≤ 10 kantong</Muted>
      </Row>
    </Screen>
  );
}

function FacilityStock({ f, component, canEdit, filtered, onSaved }) {
  const [editing, setEditing] = useState(false);
  const items = f.items.filter((i) => i.component === component);
  return (
    <Card>
      <Row style={{ gap: space.md, alignItems: 'flex-start' }}>
        <View style={s.facIcon}><Ionicons name="business" size={18} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.facName}>{f.facility_name}</Text>
          <Muted>{distance(f.distance_m)} · diperbarui {dateTime(f.updated_at)}</Muted>
        </View>
      </Row>
      {editing ? (
        <StockEditor f={f} component={component} onDone={(saved) => { setEditing(false); if (saved) onSaved(); }} />
      ) : (
        <View>
          {items.length === 0 ? <Muted style={{ marginTop: space.sm }}>Belum ada data {COMPONENT_LABEL[component]}.</Muted> : (
            <View style={s.grid}>
              {items.map((i) => {
                const t = tone[LEVEL_TONE[i.level]] || tone.muted;
                return (
                  <View key={key(i)} style={[s.cell, { backgroundColor: t.bg }]}
                    accessibilityLabel={`${bloodLabel(i.blood_type, i.rhesus)}: ${i.units} kantong, ${LEVEL_LABEL[i.level]}`}>
                    <Text style={[s.group, { color: t.fg }]}>{bloodLabel(i.blood_type, i.rhesus)}</Text>
                    <Text style={s.units}>{i.units}</Text>
                    <Row style={{ gap: 2 }}>
                      <Ionicons name={LEVEL_ICON[i.level]} size={11} color={t.fg} />
                      <Text style={[s.level, { color: t.fg }]}>{LEVEL_LABEL[i.level]}</Text>
                    </Row>
                  </View>
                );
              })}
            </View>
          )}
          {canEdit ? (
            filtered ? <Muted style={{ marginTop: space.sm }}>Pilih status "Semua" untuk mengubah stok fasilitas ini.</Muted>
              : <Button title={`Ubah stok ${COMPONENT_LABEL[component]}`} variant="secondary" onPress={() => setEditing(true)}
                style={{ marginTop: space.md }} />
          ) : null}
        </View>
      )}
    </Card>
  );
}

// Penyunting stok: hanya golongan yang diubah yang dikirim, supaya data lain tidak tertimpa.
function StockEditor({ f, component, onDone }) {
  const current = Object.fromEntries(f.items.filter((i) => i.component === component).map((i) => [key(i), i.units]));
  const [values, setValues] = useState(Object.fromEntries(GROUPS.map((g) => [key(g), String(current[key(g)] ?? '')])));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const set = (k, v) => setValues((x) => ({ ...x, [k]: v.replace(/[^0-9]/g, '').slice(0, 5) }));
  const step = (k, d) => set(k, String(Math.max(0, (parseInt(values[k] || '0', 10) || 0) + d)));
  const changed = GROUPS.filter((g) => values[key(g)] !== '' && Number(values[key(g)]) !== current[key(g)]);

  const save = async () => {
    if (changed.length === 0) return onDone(false);
    setSaving(true);
    setError(null);
    try {
      await Api.stock.update(f.facility_id, changed.map((g) => ({ ...g, component, units: Number(values[key(g)]) })));
      onDone(true);
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  };

  return (
    <View style={{ marginTop: space.md }}>
      <Muted style={{ marginBottom: space.sm }}>Jumlah kantong {COMPONENT_LABEL[component]} per golongan. Kosongkan bila tidak diubah.</Muted>
      {GROUPS.map((g) => {
        const k = key(g);
        const dirty = values[k] !== '' && Number(values[k]) !== current[k];
        return (
          <Row key={k} style={s.editRow}>
            <Text style={s.editGroup}>{bloodLabel(g.blood_type, g.rhesus)}</Text>
            <Muted style={{ flex: 1 }}>{current[k] != null ? `sebelumnya ${current[k]}` : 'belum ada data'}</Muted>
            <Pressable onPress={() => step(k, -1)} style={s.stepBtn} hitSlop={4} accessibilityRole="button"
              accessibilityLabel={`Kurangi ${bloodLabel(g.blood_type, g.rhesus)}`}>
              <Ionicons name="remove" size={20} color={colors.primary} />
            </Pressable>
            <TextInput value={values[k]} onChangeText={(v) => set(k, v)} keyboardType="number-pad" placeholder="–"
              placeholderTextColor="#9CA3AF" style={[s.stepInput, dirty && { borderColor: colors.primary }]}
              accessibilityLabel={`Jumlah kantong ${bloodLabel(g.blood_type, g.rhesus)}`} />
            <Pressable onPress={() => step(k, 1)} style={s.stepBtn} hitSlop={4} accessibilityRole="button"
              accessibilityLabel={`Tambah ${bloodLabel(g.blood_type, g.rhesus)}`}>
              <Ionicons name="add" size={20} color={colors.primary} />
            </Pressable>
          </Row>
        );
      })}
      {error ? <Text style={s.error}>{error}</Text> : null}
      <Row style={{ marginTop: space.sm }}>
        <Button title="Batal" variant="ghost" onPress={() => onDone(false)} style={{ flex: 1 }} disabled={saving} />
        <Button title={changed.length ? `Simpan ${changed.length} perubahan` : 'Simpan'} onPress={save} loading={saving}
          disabled={changed.length === 0} style={{ flex: 2 }} />
      </Row>
    </View>
  );
}

const s = StyleSheet.create({
  filterLabel: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 6 },
  facIcon: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  facName: { fontWeight: '700', color: colors.text, fontSize: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md },
  cell: { width: '22.5%', borderRadius: radius.sm, paddingVertical: space.sm, alignItems: 'center' },
  group: { fontWeight: '800', fontSize: 16 },
  units: { fontWeight: '800', color: colors.text, fontSize: 18, marginVertical: 1 },
  level: { fontSize: 11, fontWeight: '600' },
  legend: { flexWrap: 'wrap', gap: space.md, marginTop: space.sm },
  editRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 6, gap: space.sm },
  editGroup: { width: 40, fontWeight: '800', color: colors.navy, fontSize: 15 },
  stepBtn: { width: 44, height: 44, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  stepInput: { width: 64, height: 44, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, textAlign: 'center', fontSize: 16, fontWeight: '700', color: colors.text },
  error: { color: colors.bad, marginTop: space.sm },
});
