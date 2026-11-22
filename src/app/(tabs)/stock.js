// Stok darah per fasilitas di sekitar (live). Filter: semua, menipis, kritis.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card, Choice, Empty, ErrorBanner, LiveStatus, Loading, Muted, Row, Screen } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { DEFAULT_LOCATION, NEARBY_RADIUS_M } from '../../lib/config';
import { distance, dateTime } from '../../lib/format';
import { bloodLabel, COMPONENT_LABEL, LEVEL_LABEL } from '../../lib/labels';
import { tone } from '../../lib/theme';
import { useLive } from '../../lib/useLive';

const LEVELS = [
  { value: '', label: 'Semua' },
  { value: 'low', label: 'Menipis' },
  { value: 'critical', label: 'Kritis' },
];
const LEVEL_TONE = { sufficient: 'ok', low: 'warn', critical: 'bad' };

export default function Stock() {
  const [level, setLevel] = useState('');
  const [component, setComponent] = useState('prc');
  const live = useLive(
    () => Api.stock.list({ ...DEFAULT_LOCATION, radius_m: NEARBY_RADIUS_M * 2, level }),
    [level],
  );
  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      <Choice options={LEVELS} value={level} onChange={setLevel} />
      <Choice value={component} onChange={setComponent}
        options={Object.entries(COMPONENT_LABEL).map(([value, label]) => ({ value, label }))} />
      <ErrorBanner error={live.error} />
      {live.loading && !live.data ? <Loading /> : null}
      {live.data && live.data.length === 0 ? <Empty text="Tidak ada data stok untuk filter ini." /> : null}
      {(live.data || []).map((f) => {
        const items = f.items.filter((i) => i.component === component);
        return (
          <Card key={f.facility_id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontWeight: '700', flex: 1 }}>{f.facility_name}</Text>
              <Muted>{distance(f.distance_m)}</Muted>
            </Row>
            <Muted>Diperbarui fasilitas {dateTime(f.updated_at)}</Muted>
            {items.length === 0 ? <Muted style={{ marginTop: 6 }}>Tidak ada data komponen ini.</Muted> : (
              <View style={s.grid}>
                {items.map((i) => {
                  const t = tone[LEVEL_TONE[i.level]] || tone.muted;
                  return (
                    <View key={`${i.blood_type}_${i.rhesus}`} style={[s.cell, { backgroundColor: t.bg }]}>
                      <Text style={[s.group, { color: t.fg }]}>{bloodLabel(i.blood_type, i.rhesus)}</Text>
                      <Text style={{ color: t.fg, fontWeight: '700' }}>{i.units}</Text>
                      <Text style={{ color: t.fg, fontSize: 11 }}>{LEVEL_LABEL[i.level]}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  cell: { width: '23%', borderRadius: 8, paddingVertical: 6, alignItems: 'center' },
  group: { fontWeight: '800' },
});
