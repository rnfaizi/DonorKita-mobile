// Kartu "Perjalanan ke lokasi": data gabungan dari Layanan Integrasi DonorKita.
// Kondisi lokasi dan rute aman dari KotaSiaga, destinasi sekitar dari JelajahLokal.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { distance } from '../lib/format';
import { ADVICE_TONE, RISK_LABEL } from '../lib/labels';
import { tripMapData, upstreamStates } from '../lib/mapData';
import { colors, radius, riskColor, riskIcon, space, tone as tones } from '../lib/theme';
import { RiskChip, SectionHeader, SourceTag, WeatherChip } from './hub';
import LeafletMap from './LeafletMap';
import { Badge, Banner, Button, Card, Muted, Row } from './ui';

const minutes = (s) => `${Math.max(1, Math.round(s / 60))} menit`;

export function useTrip(loader, deps) {
  const [state, setState] = useState({ loading: true, data: null, meta: null, error: null });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const r = await loaderRef.current();
      setState({ loading: false, data: r.data, meta: r.meta, error: null });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e }));
    }
  }, []);
  // Dimuat saat layar dibuka; tidak di-poll karena kondisi kota cukup diperbarui per kunjungan layar.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { load(); }, deps));
  return { ...state, refresh: load };
}

function RiskBadge({ level }) {
  const r = RISK_LABEL[level];
  return r ? <Badge label={r.label} tone={r.tone} /> : <Badge label="Tidak diketahui" />;
}

export default function TripCard({ trip, hasOrigin }) {
  const { loading, data, meta, error, refresh } = trip;
  return (
    <View>
      <SectionHeader title="Perjalanan ke lokasi" subtitle="Gabungan DonorKita, KotaSiaga, dan JelajahLokal" />
      {loading && !data ? (
        <Card>
          <Row><ActivityIndicator color={colors.primary} /><Muted>Mengambil kondisi kota, rute aman, dan destinasi sekitar…</Muted></Row>
        </Card>
      ) : null}
      {error && !data ? (
        <Card>
          <Muted>Info perjalanan belum tersedia: {error.message}</Muted>
          <Button title="Coba lagi" variant="secondary" onPress={refresh} />
        </Card>
      ) : null}
      {data ? <TripBody data={data} meta={meta} hasOrigin={hasOrigin} onRefresh={refresh} loading={loading} /> : null}
    </View>
  );
}

function Stat({ icon, value, label }) {
  return (
    <View style={s.stat}>
      <Ionicons name={icon} size={18} color={colors.navy} />
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

function TripBody({ data, meta, hasOrigin, onRefresh, loading }) {
  const { area, route, nearby_destinations: nearby, advice } = data;
  const adviceTone = tones[ADVICE_TONE[advice.level]] || tones.muted;
  const st = Object.fromEntries(upstreamStates(meta).map((x) => [x.key, x.state]));
  const mapData = useMemo(() => tripMapData(data, data.origin || null), [data]);
  const level = area && RISK_LABEL[area.risk_level] ? area.risk_level : 'unknown';
  return (
    <View>
      {meta && meta.stale ? <Banner tone="warn" text="Sebagian data perjalanan berasal dari cache karena layanan kelompok lain sedang tidak tersedia." /> : null}
      <View style={[s.advice, { backgroundColor: adviceTone.bg }]} accessibilityRole="summary">
        <Ionicons name={riskIcon[{ go: 'safe', caution: 'caution', avoid: 'danger' }[advice.level] || 'unknown']} size={20} color={adviceTone.fg} />
        <Text style={[s.adviceText, { color: adviceTone.fg }]}>{advice.message}</Text>
      </View>

      <LeafletMap data={mapData} height={260}
        accessibilityLabel={`Peta perjalanan. ${route ? `Rute aman ${distance(Math.round(route.distance_m))}.` : 'Rute belum tersedia.'} ${(nearby || []).length} destinasi sekitar.`} />
      <View style={s.legend}>
        <LegendItem color={riskColor[level]} round label="Lokasi donor" />
        {data.origin ? <LegendItem color="#1D4ED8" round label="Kamu" /> : null}
        {route ? <LegendItem color={mapData && mapData.routeColor} line label="Rute aman" /> : null}
        {nearby && nearby.length ? <LegendItem color="#0F766E" label="Destinasi" /> : null}
      </View>

      <Card style={{ marginTop: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.title}>Rute aman</Text>
          <SourceTag name="KotaSiaga" state={st.kotasiaga} />
        </Row>
        {route ? (
          <View>
            <Row style={{ marginTop: space.sm, gap: space.sm }}>
              <Stat icon="navigate" value={distance(Math.round(route.distance_m))} label="jarak" />
              <Stat icon="time" value={minutes(route.duration_s)} label="berkendara" />
              <View style={s.stat}>
                <RiskBadge level={route.max_risk_level} />
                <Text style={s.statLabel}>risiko terburuk</Text>
              </View>
            </Row>
            {route.reasons.map((r) => <Muted key={r} style={{ marginTop: 4 }}>• {r}</Muted>)}
            <Muted style={{ marginTop: 4 }}>Dipilih dari {route.alternatives} rute alternatif dengan risiko terkecil.</Muted>
          </View>
        ) : (
          <Muted style={{ marginTop: 4 }}>{hasOrigin ? 'Rute belum tersedia.' : 'Lengkapi lokasi di profil pendonor untuk melihat rute aman.'}</Muted>
        )}
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.title}>Kondisi di lokasi</Text>
          <SourceTag name="KotaSiaga" state={st.kotasiaga} />
        </Row>
        {area ? (
          <View>
            <Row style={{ marginTop: space.sm, gap: 6, flexWrap: 'wrap' }}>
              <RiskChip level={area.risk_level} />
              <WeatherChip weather={area.weather} />
              {area.weather.rain_mm_h ? <Badge label={`Hujan ${area.weather.rain_mm_h} mm/jam`} tone="info" /> : null}
            </Row>
            <Muted style={{ marginTop: 6 }}>Laporan warga aktif: {area.active_reports} · sinyal bencana: {area.disaster_signals}</Muted>
          </View>
        ) : <Muted style={{ marginTop: 4 }}>Data kondisi kota belum tersedia.</Muted>}
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.title}>Sekalian mampir</Text>
          <SourceTag name="JelajahLokal" state={st.jelajahlokal} />
        </Row>
        <Muted style={{ marginBottom: 6 }}>
          {data.destinations_radius_m && data.destinations_radius_m > 3000
            ? `Tidak ada destinasi dalam 3 km, jadi ditampilkan yang terdekat dalam ${data.destinations_radius_m / 1000} km`
            : 'Destinasi wisata dalam 3 km dari lokasi donor'}
        </Muted>
        {nearby === null ? (
          <Row style={{ gap: 6 }}>
            <Ionicons name="cloud-offline" size={16} color={colors.muted} />
            <Muted style={{ flex: 1 }}>Layanan JelajahLokal sedang tidak tersedia. Info lain tetap bisa dipakai.</Muted>
          </Row>
        ) : null}
        {nearby && nearby.length === 0 ? <Muted>Tidak ada destinasi terdaftar di sekitar lokasi.</Muted> : null}
        {(nearby || []).map((d, i) => (
          <Row key={d.id} style={s.dest}>
            <View style={s.destNum}><Text style={s.destNumText}>{i + 1}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600', color: colors.text }}>{d.name}</Text>
              <Muted>{d.category_label}</Muted>
            </View>
            <Muted>{distance(d.distance_m)}</Muted>
          </Row>
        ))}
      </Card>
      <Button title={loading ? 'Memuat…' : 'Perbarui info perjalanan'} variant="ghost" onPress={onRefresh} disabled={loading} />
    </View>
  );
}

function LegendItem({ color, label, round, line }) {
  let mark = <View style={[s.lgSquare, { backgroundColor: color }]} />;
  if (round) mark = <View style={[s.lgDot, { backgroundColor: color }]} />;
  if (line) mark = <View style={[s.lgLine, { backgroundColor: color }]} />;
  return <View style={s.lgItem}>{mark}<Text style={s.lgText}>{label}</Text></View>;
}

const s = StyleSheet.create({
  advice: { borderRadius: radius.md, padding: space.md, marginBottom: space.md, flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  adviceText: { fontWeight: '700', flex: 1, fontSize: 14.5, lineHeight: 20 },
  title: { fontWeight: '700', color: colors.navy, fontSize: 15, flex: 1 },
  dest: { borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: space.sm, gap: space.sm },
  destNum: { width: 24, height: 24, borderRadius: 6, backgroundColor: '#0F766E', alignItems: 'center', justifyContent: 'center' },
  destNumText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  stat: { flex: 1, backgroundColor: colors.bg, borderRadius: radius.sm, padding: space.sm, gap: 2 },
  statValue: { fontWeight: '800', color: colors.text, fontSize: 16, letterSpacing: -0.2 },
  statLabel: { color: colors.muted, fontSize: 11.5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.sm },
  lgItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  lgDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#fff' },
  lgSquare: { width: 12, height: 12, borderRadius: 3 },
  lgLine: { width: 18, height: 4, borderRadius: 2 },
  lgText: { fontSize: 12, color: colors.text },
});

// Titik asal rute: lokasi domisili di profil pendonor. Peran lain tidak punya lokasi, jadi tanpa rute.
export async function originFor(Api, isDonor) {
  if (!isDonor) return null;
  try {
    const p = (await Api.donors.me()).data;
    return p.lat != null && p.lon != null ? { lat: p.lat, lon: p.lon } : null;
  } catch (e) {
    return null;
  }
}

export async function loadTrip(fetchTrip, from) {
  const r = await fetchTrip(from);
  return { meta: r.meta, data: { ...r.data, origin: from || null, hasOrigin: Boolean(from) } };
}
