// Kartu "Perjalanan ke lokasi": data gabungan dari Layanan Integrasi DonorKita.
// Kondisi lokasi dan rute aman dari KotaSiaga, destinasi sekitar dari JelajahLokal.
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { distance } from '../lib/format';
import { ADVICE_TONE, RISK_LABEL, WEATHER_LABEL } from '../lib/labels';
import { colors, tone as tones } from '../lib/theme';
import { Badge, Banner, Button, Card, Muted, Row, Section } from './ui';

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
      <Section>Perjalanan ke lokasi</Section>
      {loading && !data ? (
        <Card>
          <Row><ActivityIndicator color={colors.primary} /><Muted>Mengambil kondisi kota dan destinasi sekitar…</Muted></Row>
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

function TripBody({ data, meta, hasOrigin, onRefresh, loading }) {
  const { area, route, nearby_destinations: nearby, advice } = data;
  const adviceTone = tones[ADVICE_TONE[advice.level]] || tones.muted;
  const ups = (meta && meta.upstreams) || {};
  return (
    <View>
      {meta && meta.stale ? <Banner tone="warn" text="Sebagian data perjalanan berasal dari cache karena layanan kelompok lain sedang tidak tersedia." /> : null}
      <View style={[s.advice, { backgroundColor: adviceTone.bg }]}>
        <Text style={[s.adviceText, { color: adviceTone.fg }]}>{advice.message}</Text>
      </View>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.title}>Kondisi di lokasi</Text>
          {area ? <RiskBadge level={area.risk_level} /> : null}
        </Row>
        {area ? (
          <View>
            <Muted>
              Cuaca {WEATHER_LABEL[area.weather.condition] || '-'} · {area.weather.temperature_c ?? '-'}°C
              {area.weather.rain_mm_h ? ` · hujan ${area.weather.rain_mm_h} mm/jam` : ''}
            </Muted>
            <Muted>Laporan warga aktif: {area.active_reports} · sinyal bencana: {area.disaster_signals}</Muted>
          </View>
        ) : <Muted>Data kondisi kota belum tersedia.</Muted>}
      </Card>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.title}>Rute aman</Text>
          {route ? <RiskBadge level={route.max_risk_level} /> : null}
        </Row>
        {route ? (
          <View>
            <Muted>{distance(Math.round(route.distance_m))} · sekitar {minutes(route.duration_s)} berkendara</Muted>
            {route.reasons.map((r) => <Muted key={r}>• {r}</Muted>)}
            <Muted>Dipilih dari {route.alternatives} rute alternatif berdasarkan risiko terkecil.</Muted>
          </View>
        ) : (
          <Muted>{hasOrigin ? 'Rute belum tersedia.' : 'Lengkapi lokasi di profil pendonor untuk melihat rute aman.'}</Muted>
        )}
      </Card>
      <Card>
        <Text style={s.title}>Sekalian mampir</Text>
        <Muted style={{ marginBottom: 6 }}>Destinasi wisata dalam 3 km dari lokasi donor</Muted>
        {nearby === null ? <Muted>Data destinasi belum tersedia.</Muted> : null}
        {nearby && nearby.length === 0 ? <Muted>Tidak ada destinasi terdaftar di sekitar lokasi.</Muted> : null}
        {(nearby || []).map((d) => (
          <Row key={d.id} style={s.dest}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600', color: colors.text }}>{d.name}</Text>
              <Muted>{d.category_label}</Muted>
            </View>
            <Muted>{distance(d.distance_m)}</Muted>
          </Row>
        ))}
      </Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Muted>
          Sumber: KotaSiaga{ups.kotasiaga && ups.kotasiaga.source === 'mock' ? ' (mock)' : ''} · JelajahLokal
          {ups.jelajahlokal && ups.jelajahlokal.source === 'mock' ? ' (mock)' : ''}
        </Muted>
        <Button title={loading ? 'Memuat…' : 'Perbarui'} variant="ghost" onPress={onRefresh} disabled={loading} />
      </Row>
    </View>
  );
}

const s = StyleSheet.create({
  advice: { borderRadius: 10, padding: 12, marginBottom: 12 },
  adviceText: { fontWeight: '700' },
  title: { fontWeight: '700', color: colors.navy, fontSize: 15, flex: 1 },
  dest: { borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 8 },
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
  return { meta: r.meta, data: { ...r.data, hasOrigin: Boolean(from) } };
}
