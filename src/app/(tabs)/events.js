// Jadwal: peta kegiatan donor + daftar. Data dari Layanan Integrasi (kegiatan DonorKita yang diperkaya
// risiko wilayah dan cuaca KotaSiaga). Bila layanan integrasi gagal, jatuh ke API DonorKita langsung
// sehingga jadwal tetap tampil, dengan pesan yang menjelaskan bagian mana yang hilang.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RiskChip, SectionHeader, SourceStrip, WeatherChip } from '../../components/hub';
import LeafletMap from '../../components/LeafletMap';
import { Badge, Banner, Button, Card, Choice, Empty, ErrorBanner, LiveStatus, Loading, Muted, Row, Screen } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { useAuth } from '../../lib/auth';
import { DEFAULT_LOCATION, NEARBY_RADIUS_M } from '../../lib/config';
import { dateTime, distance, time } from '../../lib/format';
import { groupKeyLabel, RESERVATION_STATUS } from '../../lib/labels';
import {
  donorGroupKey, EVENT_FILTERS, eventsMapData, filterEvents, letter, numberEvents, riskOf, riskSummary, upstreamStates,
} from '../../lib/mapData';
import { colors, radius, riskColor, riskIcon, space, tone as tones } from '../../lib/theme';
import { useLive } from '../../lib/useLive';

async function loadEvents(isDonor) {
  let where = { ...DEFAULT_LOCATION, label: 'pusat Kota Bandung' };
  let profile = null;
  let reservations = [];
  if (isDonor) {
    const [p, res] = await Promise.all([Api.donors.me().catch(() => null), Api.events.myReservations()]);
    profile = p ? p.data : null;
    if (profile && profile.lat != null) where = { lat: profile.lat, lon: profile.lon, label: 'lokasi profilmu' };
    reservations = res.data;
  }
  // Lapisan destinasi JelajahLokal dimuat berdampingan; bila gagal, peta kegiatan tetap tampil.
  const dests = Api.integration.destinationsNearby(where.lat, where.lon, NEARBY_RADIUS_M, 8)
    .then((r) => r.data).catch(() => null);
  try {
    const [ev, destinations] = await Promise.all([Api.integration.eventsNearby(where.lat, where.lon, NEARBY_RADIUS_M), dests]);
    return { meta: ev.meta, data: { events: ev.data, destinations, reservations, where, profile, integrated: true } };
  } catch (e) {
    const ev = await Api.events.list({ lat: where.lat, lon: where.lon, radius_m: NEARBY_RADIUS_M });
    return { meta: ev.meta, data: { events: ev.data, destinations: await dests, reservations, where, profile, integrated: false,
      integrationError: e.message } };
  }
}

export default function Events() {
  const { user } = useAuth();
  const isDonor = user.role === 'donor';
  const live = useLive(() => loadEvents(isDonor), [isDonor]);
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const d = live.data;

  const all = d ? d.events : [];
  const groupKey = d ? donorGroupKey(d.profile) : null;
  const numbers = useMemo(() => numberEvents(all), [all]);
  const shown = useMemo(() => filterEvents(all, filter, groupKey), [all, filter, groupKey]);
  const summary = useMemo(() => riskSummary(shown), [shown]);
  const mapData = useMemo(
    () => (d ? eventsMapData(shown, d.where, NEARBY_RADIUS_M, numbers, d.destinations) : null),
    [d, shown, numbers],
  );
  const selected = shown.find((e) => e.id === selectedId) || null;
  const active = d ? d.reservations.filter((r) => r.status === 'reserved') : [];
  const filters = EVENT_FILTERS.filter((f) => !f.donorOnly || isDonor);

  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      <ErrorBanner error={live.error} />
      {live.loading && !d ? <Loading /> : null}
      {d && !d.integrated ? (
        <Banner tone="warn"
          text={`Layanan integrasi sedang tidak bisa dihubungi (${d.integrationError}). Menampilkan kegiatan dari DonorKita tanpa kondisi wilayah KotaSiaga.`} />
      ) : null}

      {d ? (
        <View>
          <SectionHeader title="Peta kegiatan donor" subtitle={`Radius ${NEARBY_RADIUS_M / 1000} km dari ${d.where.label}`} />
          <LeafletMap
            data={mapData}
            selectedId={selectedId}
            onSelect={setSelectedId}
            height={300}
            accessibilityLabel={`Peta kegiatan donor. ${summary.text}`}
          />
          <Legend />
          <Text style={s.summary}>{summary.text}</Text>
          {selected ? (
            <SelectedEvent e={selected} n={numbers[selected.id]} onClose={() => setSelectedId(null)} />
          ) : (
            <Muted style={s.hint}>Ketuk penanda bernomor untuk melihat ringkasan kegiatan.</Muted>
          )}
          <SourceStrip title="Data di peta ini"
            states={upstreamStates(d.integrated ? live.meta : null)
              .map((x) => (x.key === 'donorkita' && !d.integrated ? { ...x, state: 'live' } : x))
              .map((x) => (x.key === 'jelajahlokal' && d.destinations === null ? { ...x, state: 'down' } : x))} />
        </View>
      ) : null}

      {isDonor && active.length > 0 ? (
        <View>
          <SectionHeader title="Reservasi saya" />
          {active.map((r) => (
            <Card key={r.id} onPress={() => router.push(`/event/${r.event_id}`)}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={s.title} numberOfLines={1}>{r.event_name}</Text>
                <Badge label={RESERVATION_STATUS[r.status].label} tone={RESERVATION_STATUS[r.status].tone} />
              </Row>
              <Muted>{dateTime(r.slot_start)} · kode {r.code}</Muted>
            </Card>
          ))}
        </View>
      ) : null}

      {d ? (
        <View>
          <SectionHeader title="Daftar kegiatan" subtitle="Nomor sama dengan penanda di peta" />
          <Choice options={filters} value={filter} onChange={(v) => { setFilter(v); setSelectedId(null); }} />
          {shown.length === 0 ? (
            <Empty text={all.length === 0 ? 'Belum ada kegiatan donor di sekitar.' : 'Tidak ada kegiatan yang cocok dengan filter ini.'} />
          ) : shown.map((e) => (
            <EventRow key={e.id} e={e} n={numbers[e.id]} selected={e.id === selectedId} groupKey={groupKey} />
          ))}
          <SectionHeader title="Sekalian jelajah" subtitle={`Destinasi wisata JelajahLokal dalam ${NEARBY_RADIUS_M / 1000} km, huruf sama dengan di peta`} />
          <Destinations list={d.destinations} />
        </View>
      ) : null}
    </Screen>
  );
}

function Legend() {
  const items = [
    { key: 'safe', label: 'Aman' }, { key: 'caution', label: 'Waspada' },
    { key: 'danger', label: 'Bahaya' }, { key: 'unknown', label: 'Tanpa data' },
  ];
  return (
    <View style={s.legend} accessibilityLabel="Legenda: warna penanda menunjukkan risiko wilayah dari KotaSiaga">
      {items.map((i) => (
        <View key={i.key} style={s.legendItem}>
          <View style={[s.legendDot, { backgroundColor: riskColor[i.key] }]} />
          <Text style={s.legendText}>{i.label}</Text>
        </View>
      ))}
      <View style={s.legendItem}>
        <View style={s.legendMe} />
        <Text style={s.legendText}>Kamu</Text>
      </View>
      <View style={s.legendItem}>
        <View style={s.legendDest} />
        <Text style={s.legendText}>Destinasi wisata</Text>
      </View>
    </View>
  );
}

function Destinations({ list }) {
  if (list === null) {
    return (
      <Card>
        <Row style={{ gap: 6 }}>
          <Ionicons name="cloud-offline" size={16} color={colors.muted} />
          <Muted style={{ flex: 1 }}>Layanan JelajahLokal sedang tidak tersedia. Kegiatan donor tetap bisa dipakai.</Muted>
        </Row>
      </Card>
    );
  }
  if (list.length === 0) return <Card><Muted>Belum ada destinasi wisata terdaftar di sekitar.</Muted></Card>;
  return (
    <Card style={{ paddingVertical: space.xs }}>
      {list.map((x, i) => (
        <Row key={x.id} style={[s.destRow, i > 0 && s.destDivider]}>
          <View style={s.destBadge}><Text style={s.destBadgeText}>{letter(i)}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={s.destName} numberOfLines={1}>{x.name}</Text>
            <Muted>{x.category_label}</Muted>
          </View>
          <Muted>{distance(x.distance_m)}</Muted>
        </Row>
      ))}
    </Card>
  );
}

function NearestDest({ dest }) {
  if (!dest) return null;
  return (
    <Row style={{ gap: 4, marginTop: 4 }}>
      <Ionicons name="compass" size={13} color="#0F766E" />
      <Text style={s.nearest} numberOfLines={1}>Dekat {dest.name} · {distance(dest.distance_m)}</Text>
    </Row>
  );
}

function NumberBadge({ n, level }) {
  return (
    <View style={[s.num, { backgroundColor: riskColor[level] }]}>
      <Text style={s.numText}>{n}</Text>
    </View>
  );
}

function SelectedEvent({ e, n, onClose }) {
  const level = riskOf(e);
  const adv = e.advice ? tones[{ go: 'ok', caution: 'warn', avoid: 'bad' }[e.advice.level] || 'muted'] : null;
  return (
    <Card style={s.selected}>
      <Row style={{ alignItems: 'flex-start', gap: space.md }}>
        <NumberBadge n={n} level={level} />
        <View style={{ flex: 1 }}>
          <Text style={s.title} numberOfLines={2}>{e.name}</Text>
          <Muted>{dateTime(e.opens_at)}–{time(e.closes_at)} · {distance(e.distance_m)}</Muted>
        </View>
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Tutup ringkasan">
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
      </Row>
      <Row style={{ marginTop: space.sm, gap: 6, flexWrap: 'wrap' }}>
        <RiskChip level={e.area ? e.area.risk_level : null} />
        {e.area ? <WeatherChip weather={e.area.weather} /> : null}
        <Badge label={`${e.slots_free} slot kosong`} tone={e.slots_free > 0 ? 'ok' : 'muted'} />
      </Row>
      <NearestDest dest={e.nearest_destination} />
      {e.advice ? (
        <View style={[s.advice, { backgroundColor: adv.bg }]}>
          <Ionicons name={riskIcon[level]} size={16} color={adv.fg} />
          <Text style={[s.adviceText, { color: adv.fg }]}>{e.advice.message}</Text>
        </View>
      ) : null}
      <Button title="Lihat detail & rute aman" onPress={() => router.push(`/event/${e.id}`)} style={{ marginTop: space.sm }} />
    </Card>
  );
}

function EventRow({ e, n, selected, groupKey }) {
  const level = riskOf(e);
  const mine = groupKey && Array.isArray(e.needed_blood_types) && e.needed_blood_types.includes(groupKey);
  return (
    <Card onPress={() => router.push(`/event/${e.id}`)} style={selected && s.rowSelected}
      accessibilityLabel={`Kegiatan ${n}: ${e.name}, ${distance(e.distance_m)}, ${e.slots_free} slot kosong`}>
      <Row style={{ alignItems: 'flex-start', gap: space.md }}>
        <NumberBadge n={n} level={level} />
        <View style={{ flex: 1 }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Text style={s.title} numberOfLines={2}>{e.name}</Text>
            <Text style={[s.slots, { color: e.slots_free > 0 ? colors.ok : colors.muted }]}>
              {e.slots_free > 0 ? `${e.slots_free} slot` : 'Penuh'}
            </Text>
          </Row>
          <Muted>{dateTime(e.opens_at)}–{time(e.closes_at)} · {distance(e.distance_m)}</Muted>
          {e.address ? <Muted numberOfLines={1}>{e.address}</Muted> : null}
          <Row style={{ marginTop: 6, gap: 6, flexWrap: 'wrap' }}>
            {e.area !== undefined ? <RiskChip level={e.area ? e.area.risk_level : null} /> : null}
            {e.area ? <WeatherChip weather={e.area.weather} /> : null}
            {mine ? <Badge label="Golonganmu dibutuhkan" tone="bad" /> : null}
          </Row>
          <NearestDest dest={e.nearest_destination} />
          {Array.isArray(e.needed_blood_types) && e.needed_blood_types.length > 0 && !mine ? (
            <Muted style={{ marginTop: 4 }}>Dibutuhkan: {e.needed_blood_types.map(groupKeyLabel).join(', ')}</Muted>
          ) : null}
        </View>
      </Row>
    </Card>
  );
}

const s = StyleSheet.create({
  title: { fontWeight: '700', color: colors.text, fontSize: 15, flex: 1 },
  summary: { color: colors.navy, fontWeight: '600', marginTop: space.sm },
  hint: { marginTop: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#fff' },
  legendMe: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#1D4ED8', borderWidth: 2, borderColor: '#DBEAFE' },
  legendDest: { width: 12, height: 12, borderRadius: 3, backgroundColor: '#0F766E' },
  destRow: { paddingVertical: space.md, gap: space.md },
  destDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  destBadge: { width: 26, height: 26, borderRadius: 6, backgroundColor: '#0F766E', alignItems: 'center', justifyContent: 'center' },
  destBadgeText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  destName: { fontWeight: '700', color: colors.text, fontSize: 15 },
  nearest: { color: '#0F766E', fontSize: 12.5, fontWeight: '600', flex: 1 },
  legendText: { fontSize: 12, color: colors.text },
  num: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  selected: { marginTop: space.md, borderColor: colors.primary, borderWidth: 1.5 },
  rowSelected: { borderColor: colors.primary, borderWidth: 1.5 },
  advice: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', borderRadius: radius.sm, padding: space.sm, marginTop: space.sm },
  adviceText: { flex: 1, fontWeight: '600', fontSize: 13 },
  slots: { fontWeight: '700', fontSize: 13, marginLeft: space.sm },
});
