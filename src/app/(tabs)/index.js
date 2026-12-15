// Beranda: pusat aplikasi. Urutan mengikuti prioritas pengguna (ui-ux-pro-max: hierarki jelas,
// tindakan utama paling menonjol): 1) status + satu tindakan utama, 2) yang perlu ditanggapi,
// 3) menu cepat ke fitur lain, 4) informasi pendukung (kegiatan terdekat dari layanan integrasi, stok).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { InviteCard } from '../../components/cards';
import { go, ProgressBar, QuickActions, RiskChip, SectionHeader, SourceTag, WeatherChip } from '../../components/hub';
import PressableScale from '../../components/PressableScale';
import { useTrip } from '../../components/TripCard';
import { Button, Card, ErrorBanner, LiveStatus, Loading, Muted, Row, Screen } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { useAuth } from '../../lib/auth';
import { DEFAULT_LOCATION, NEARBY_RADIUS_M } from '../../lib/config';
import { dateTime, distance, relative, time } from '../../lib/format';
import { donorPrimaryAction, greeting, quickActionsFor, stockAlerts } from '../../lib/home';
import { bloodLabel, COMPONENT_LABEL, ELIGIBILITY_REASON, REQUEST_STATUS, URGENCY_LABEL } from '../../lib/labels';
import { donorGroupKey, upstreamStates } from '../../lib/mapData';
import { colors, radius, space } from '../../lib/theme';
import { useLive } from '../../lib/useLive';

const notFoundAsNull = (p) => p.catch((e) => (e.status === 404 ? { data: null, meta: null } : Promise.reject(e)));
// Stok hanya pelengkap: bila gagal, beranda tetap tampil.
const optional = (p) => p.catch(() => ({ data: [], meta: null }));
const ACTIVE = ['submitted', 'verified', 'searching'];

async function loadHome(role) {
  const unread = Api.notifications.list({ unread: true });
  const stock = optional(Api.stock.list({ ...DEFAULT_LOCATION, radius_m: NEARBY_RADIUS_M * 2 }));
  if (role === 'donor') {
    const [profile, inv, res, ntf, st] = await Promise.all([
      notFoundAsNull(Api.donors.me()), Api.invitations.list({ status: 'invited' }), Api.events.myReservations(), unread, stock,
    ]);
    return {
      meta: ntf.meta,
      data: {
        profile: profile.data,
        invitations: inv.data,
        reservations: res.data.filter((r) => r.status === 'reserved'),
        unread: ntf.data.length,
        stock: st.data,
      },
    };
  }
  const requests = role === 'requester' ? Api.requests.mine() : Api.requests.list({ status: 'submitted' });
  const [req, ntf, st] = await Promise.all([requests, unread, stock]);
  return { meta: req.meta, data: { requests: req.data, unread: ntf.data.length, stock: st.data } };
}

export default function Home() {
  const { user } = useAuth();
  const live = useLive(() => loadHome(user.role), [user.role]);
  const d = live.data;
  // Pendonor disapa dengan nama tampilan di profil pendonor (bisa diubah di Akun), selain itu nama akun.
  const displayName = (d && d.profile && d.profile.display_name) || user.name || '';
  const first = displayName.trim().split(/\s+/)[0];
  return (
    <Screen onRefresh={live.refresh}>
      {d && user.role === 'donor' ? <DonorHome d={d} first={first} live={live} /> : null}
      {d && user.role === 'requester' ? <RequesterHome d={d} first={first} live={live} /> : null}
      {d && ['staff', 'admin'].includes(user.role) ? <StaffHome d={d} first={first} live={live} /> : null}
      {!d && live.loading ? <Loading /> : null}
      {!d ? <ErrorBanner error={live.error} /> : null}
    </Screen>
  );
}

// ---------------- kerangka bersama ----------------

function Hero({ first, unread, children }) {
  return (
    <View style={s.hero}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={s.heroHello}>{greeting()},</Text>
          <Text style={s.heroName} numberOfLines={1}>{first}</Text>
        </View>
        <Pressable
          onPress={() => router.push('/notifications')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={unread ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'}
          style={({ pressed }) => [s.bell, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="notifications" size={22} color="#fff" />
          {unread ? <View style={s.bellDot}><Text style={s.bellDotText}>{unread > 9 ? '9+' : unread}</Text></View> : null}
        </Pressable>
      </Row>
      {children}
    </View>
  );
}

function HeroButton({ label, onPress }) {
  return (
    <PressableScale onPress={onPress} style={s.heroBtn} accessibilityLabel={label}>
      <Text style={s.heroBtnText}>{label}</Text>
      <Ionicons name="arrow-forward" size={18} color={colors.primary} />
    </PressableScale>
  );
}

function Status({ live, d }) {
  return (
    <View style={{ marginTop: space.md }}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      {d ? <ErrorBanner error={live.error} /> : null}
    </View>
  );
}

function StockAlerts({ stock, highlight }) {
  const alerts = stockAlerts(stock);
  return (
    <View>
      <SectionHeader title="Stok darah menipis" subtitle="Komponen PRC di fasilitas sekitar" action="Lihat stok"
        onAction={() => router.navigate('/stock')} />
      {alerts.length === 0 ? (
        <Card><Row><Ionicons name="checkmark-circle" size={18} color={colors.ok} /><Muted>Semua golongan dalam stok aman.</Muted></Row></Card>
      ) : (
        <Card>
          {highlight && alerts.some((a) => a.key === highlight) ? (
            <Text style={s.alertLead}>Golonganmu sedang dibutuhkan. Donor sekarang bisa langsung membantu.</Text>
          ) : null}
          <View style={s.alertWrap}>
            {alerts.map((a) => {
              const mine = a.key === highlight;
              const crit = a.level === 'critical';
              return (
                <View key={a.key} style={[s.alert, crit ? s.alertCrit : s.alertLow, mine && s.alertMine]}
                  accessibilityLabel={`${bloodLabel(a.blood_type, a.rhesus)} ${crit ? 'kritis' : 'menipis'}`}>
                  <Text style={[s.alertType, { color: crit ? colors.bad : colors.warn }]}>{bloodLabel(a.blood_type, a.rhesus)}</Text>
                  <Text style={s.alertLevel}>{crit ? 'Kritis' : 'Menipis'}</Text>
                </View>
              );
            })}
          </View>
        </Card>
      )}
    </View>
  );
}

// ---------------- pendonor ----------------

function DonorHome({ d, first, live }) {
  const p = d.profile;
  const e = p ? p.eligibility : null;
  const action = donorPrimaryAction(p);
  const here = p && p.lat != null ? { lat: p.lat, lon: p.lon } : DEFAULT_LOCATION;
  const hereKey = `${here.lat},${here.lon}`;
  const nearby = useTrip(() => Api.integration.eventsNearby(here.lat, here.lon, NEARBY_RADIUS_M), [hereKey]);
  const actions = useMemo(() => quickActionsFor('donor', { invitations: d.invitations.length, unread: d.unread }),
    [d.invitations.length, d.unread]);
  let statusText = 'Lengkapi profil supaya kamu bisa diundang saat ada pasien yang membutuhkan golongan darahmu.';
  if (e && e.eligible) statusText = 'Kamu bisa donor hari ini';
  else if (e && e.next_eligible_at) statusText = `Bisa donor lagi ${dateTime(e.next_eligible_at)}`;
  else if (e && e.reasons.length) statusText = ELIGIBILITY_REASON[e.reasons[0]] || 'Belum bisa donor';
  return (
    <View>
      <Hero first={first} unread={d.unread}>
        {p ? (
          <Row style={{ marginTop: space.lg, gap: space.md }}>
            <View style={s.blood} accessibilityLabel={`Golongan darah ${bloodLabel(p.blood_type, p.rhesus)}`}>
              <Text style={s.bloodText}>{bloodLabel(p.blood_type, p.rhesus)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={s.pill}>
                <Ionicons name={e.eligible ? 'checkmark-circle' : 'time'} size={14} color="#fff" />
                <Text style={s.pillText}>{e.eligible ? 'Siap donor' : 'Belum bisa donor'}</Text>
              </View>
              <Text style={s.heroSub}>{statusText}</Text>
              <Text style={s.heroSub2}>Donor 12 bulan terakhir: {e.donations_last_365d} kali</Text>
            </View>
          </Row>
        ) : <Text style={[s.heroSub, { marginTop: space.md }]}>{statusText}</Text>}
        <HeroButton label={action.label} onPress={() => go(action)} />
      </Hero>
      <Status live={live} d={d} />

      {d.invitations.length > 0 ? (
        <View>
          <SectionHeader title="Perlu ditanggapi" subtitle="Pasien sedang menunggu jawabanmu" />
          {d.invitations.map((i) => <InviteCard key={i.id} i={i} />)}
        </View>
      ) : null}

      <SectionHeader title="Menu" />
      <QuickActions items={actions} />

      <SectionHeader title="Kegiatan donor terdekat" subtitle="Kondisi wilayah KotaSiaga, destinasi JelajahLokal" action="Lihat peta"
        onAction={() => router.navigate('/events')} />
      <NearbyTeaser nearby={nearby} />

      {d.reservations.length > 0 ? (
        <View>
          <SectionHeader title="Jadwal donor saya" />
          {d.reservations.map((r) => (
            <Card key={r.id} onPress={() => router.push(`/event/${r.event_id}`)}>
              <Row style={{ gap: space.md }}>
                <View style={s.dateBox}>
                  <Ionicons name="calendar" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardTitle} numberOfLines={1}>{r.event_name}</Text>
                  <Muted>{dateTime(r.slot_start)} · kode {r.code}</Muted>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Row>
            </Card>
          ))}
        </View>
      ) : null}

      <StockAlerts stock={d.stock} highlight={donorGroupKey(p)} />
    </View>
  );
}

function NearbyTeaser({ nearby }) {
  const { loading, data, meta, error, refresh } = nearby;
  if (loading && !data) {
    return <Card><Row><ActivityIndicator color={colors.primary} /><Muted>Mengambil kegiatan dan kondisi kota…</Muted></Row></Card>;
  }
  if (error && !data) {
    return (
      <Card>
        <Muted>Kegiatan terdekat belum bisa dimuat: {error.message}</Muted>
        <Button title="Coba lagi" variant="secondary" onPress={refresh} />
      </Card>
    );
  }
  const list = (data || []).slice(0, 3);
  if (list.length === 0) return <Card><Muted>Belum ada kegiatan donor dalam {NEARBY_RADIUS_M / 1000} km.</Muted></Card>;
  const st = Object.fromEntries(upstreamStates(meta).map((x) => [x.key, x.state]));
  return (
    <Card style={{ paddingVertical: space.xs }}>
      {list.map((e, idx) => (
        <Pressable key={e.id} onPress={() => router.push(`/event/${e.id}`)} accessibilityRole="button"
          style={({ pressed }) => [s.nearRow, idx > 0 && s.nearDivider, pressed && { opacity: 0.6 }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle} numberOfLines={1}>{e.name}</Text>
            <Muted>{dateTime(e.opens_at)}–{time(e.closes_at)} · {distance(e.distance_m)}</Muted>
            <Row style={{ marginTop: 6, gap: 6 }}>
              <RiskChip level={e.area ? e.area.risk_level : null} />
              {e.area ? <WeatherChip weather={e.area.weather} /> : null}
            </Row>
            {e.nearest_destination ? (
              <Row style={{ gap: 4, marginTop: 4 }}>
                <Ionicons name="compass" size={13} color="#0F766E" />
                <Text style={s.nearest} numberOfLines={1}>
                  Dekat {e.nearest_destination.name} · {distance(e.nearest_destination.distance_m)}
                </Text>
              </Row>
            ) : null}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      ))}
      <Row style={[s.nearDivider, { paddingVertical: space.sm, gap: 6 }]}>
        <SourceTag name="DonorKita" state={st.donorkita} />
        <SourceTag name="KotaSiaga" state={st.kotasiaga} />
        <SourceTag name="JelajahLokal" state={st.jelajahlokal} />
      </Row>
    </Card>
  );
}

// ---------------- pemohon ----------------

function RequesterHome({ d, first, live }) {
  const active = d.requests.filter((r) => ACTIVE.includes(r.status));
  const units = active.reduce((a, r) => [a[0] + r.units_fulfilled, a[1] + r.units_needed], [0, 0]);
  const actions = quickActionsFor('requester', { active: active.length, unread: d.unread });
  return (
    <View>
      <Hero first={first} unread={d.unread}>
        <Text style={[s.heroTitle, { marginTop: space.md }]}>Butuh darah untuk pasien?</Text>
        <Text style={s.heroSub}>Ajukan permintaan, DonorKita mencarikan pendonor yang cocok di sekitar.</Text>
        <Row style={{ marginTop: space.md, gap: space.sm }}>
          <Kpi value={active.length} label="permintaan aktif" />
          <Kpi value={`${units[0]}/${units[1]}`} label="kantong terkumpul" />
        </Row>
        <HeroButton label="Buat permintaan darah" onPress={() => router.push('/request/new')} />
      </Hero>
      <Status live={live} d={d} />
      <SectionHeader title="Permintaan aktif" action={d.requests.length ? 'Semua' : null}
        onAction={() => router.navigate('/requests')} />
      {active.length === 0 ? <Card><Muted>Tidak ada permintaan aktif.</Muted></Card> : active.map((r) => <ProgressCard key={r.id} r={r} />)}
      <SectionHeader title="Menu" />
      <QuickActions items={actions} />
      <StockAlerts stock={d.stock} />
    </View>
  );
}

function ProgressCard({ r }) {
  const st = REQUEST_STATUS[r.status] || { label: r.status, tone: 'muted' };
  return (
    <Card onPress={() => router.push(`/request/${r.id}`)}
      accessibilityLabel={`${r.facility_name}, ${st.label}, ${r.units_fulfilled} dari ${r.units_needed} kantong`}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={[s.cardTitle, { flex: 1 }]} numberOfLines={1}>{r.facility_name}</Text>
        <Text style={s.units}>{r.units_fulfilled}/{r.units_needed} kantong</Text>
      </Row>
      <Muted>{bloodLabel(r.blood_type, r.rhesus)} {COMPONENT_LABEL[r.component]} · {URGENCY_LABEL[r.urgency]} · {st.label}</Muted>
      <ProgressBar value={r.units_fulfilled} total={r.units_needed} color={r.urgency === 'normal' ? colors.info : colors.primary} />
    </Card>
  );
}

// ---------------- petugas ----------------

function StaffHome({ d, first, live }) {
  const critical = stockAlerts(d.stock).filter((a) => a.level === 'critical').length;
  const actions = quickActionsFor('staff', { pending: d.requests.length, unread: d.unread });
  return (
    <View>
      <Hero first={first} unread={d.unread}>
        <Row style={{ marginTop: space.md, gap: space.sm }}>
          <Kpi value={d.requests.length} label="menunggu verifikasi" />
          <Kpi value={critical} label="golongan kritis" />
        </Row>
        <HeroButton label="Catat kedatangan pendonor" onPress={() => router.push('/arrival')} />
      </Hero>
      <Status live={live} d={d} />
      <SectionHeader title="Menu" />
      <QuickActions items={actions} />
      <SectionHeader title="Menunggu verifikasi" action={d.requests.length ? 'Semua' : null}
        onAction={() => router.navigate('/requests')} />
      {d.requests.length === 0 ? (
        <Card><Row><Ionicons name="checkmark-circle" size={18} color={colors.ok} /><Muted>Semua permintaan sudah diverifikasi.</Muted></Row></Card>
      ) : d.requests.slice(0, 5).map((r) => <ProgressCard key={r.id} r={r} />)}
      <StockAlerts stock={d.stock} />
    </View>
  );
}

function Kpi({ value, label }) {
  return (
    <View style={s.kpi}>
      <Text style={s.kpiValue}>{value}</Text>
      <Text style={s.kpiLabel}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: space.xl - 4 },
  heroHello: { color: 'rgba(255,255,255,0.85)', fontSize: 14 },
  heroName: { color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  heroTitle: { color: '#fff', fontSize: 18, fontWeight: '700', letterSpacing: -0.2 },
  heroSub: { color: '#fff', fontSize: 14, lineHeight: 20, marginTop: 6 },
  heroSub2: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, marginTop: 2 },
  bell: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 4, right: 3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  bellDotText: { color: colors.primary, fontSize: 10, fontWeight: '800' },
  blood: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  bloodText: { color: colors.primary, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { color: '#fff', fontWeight: '700', fontSize: 12.5 },
  heroBtn: { marginTop: space.lg, backgroundColor: '#fff', borderRadius: radius.md, minHeight: 48, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroBtnText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  kpi: { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: radius.md, padding: space.md },
  kpiValue: { color: '#fff', fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  kpiLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 12 },
  cardTitle: { fontWeight: '700', color: colors.text, fontSize: 15 },
  dateBox: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  nearRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.md, gap: space.sm },
  nearDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  nearest: { color: '#0F766E', fontSize: 12.5, fontWeight: '600', flex: 1 },
  units: { fontWeight: '700', color: colors.primary, fontSize: 13 },
  alertLead: { color: colors.text, fontWeight: '600', marginBottom: space.sm },
  alertWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  alert: { borderRadius: radius.sm, paddingVertical: 6, paddingHorizontal: 10, alignItems: 'center', minWidth: 64, borderWidth: 1 },
  alertCrit: { backgroundColor: colors.badSoft, borderColor: colors.badSoft },
  alertLow: { backgroundColor: colors.warnSoft, borderColor: colors.warnSoft },
  alertMine: { borderColor: colors.primary, borderWidth: 2 },
  alertType: { fontSize: 18, fontWeight: '800' },
  alertLevel: { fontSize: 11, color: colors.text, fontWeight: '600' },
});
