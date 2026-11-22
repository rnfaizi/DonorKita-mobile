// Beranda: ringkasan sesuai peran (pendonor, pemohon, petugas). Layar live.
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Badge, Button, Card, ErrorBanner, LiveStatus, Loading, Muted, Row, Screen, Section } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { useAuth } from '../../lib/auth';
import { dateTime, relative } from '../../lib/format';
import { bloodLabel, ELIGIBILITY_REASON, ROLE_LABEL, URGENCY_LABEL } from '../../lib/labels';
import { colors } from '../../lib/theme';
import { useLive } from '../../lib/useLive';
import { RequestCard } from '../../components/cards';

const notFoundAsNull = (p) => p.catch((e) => (e.status === 404 ? { data: null, meta: null } : Promise.reject(e)));

async function loadHome(role) {
  const unread = Api.notifications.list({ unread: true });
  if (role === 'donor') {
    const [profile, inv, res, ntf] = await Promise.all([
      notFoundAsNull(Api.donors.me()), Api.invitations.list({ status: 'invited' }), Api.events.myReservations(), unread,
    ]);
    return {
      meta: ntf.meta,
      data: {
        profile: profile.data,
        invitations: inv.data,
        reservations: res.data.filter((r) => r.status === 'reserved'),
        unread: ntf.data.length,
      },
    };
  }
  const requests = role === 'requester' ? Api.requests.mine() : Api.requests.list({ status: 'submitted' });
  const [req, ntf] = await Promise.all([requests, unread]);
  return { meta: req.meta, data: { requests: req.data, unread: ntf.data.length } };
}

export default function Home() {
  const { user } = useAuth();
  const live = useLive(() => loadHome(user.role), [user.role]);
  const d = live.data;
  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.navy }}>Halo, {user.name}</Text>
        <Muted>{ROLE_LABEL[user.role]} · {user.email}</Muted>
        {d ? (
          <Button title={d.unread ? `Notifikasi (${d.unread} belum dibaca)` : 'Notifikasi'} variant="secondary"
            onPress={() => router.push('/notifications')} style={{ marginTop: 10 }} />
        ) : null}
      </Card>
      <ErrorBanner error={live.error} />
      {live.loading && !d ? <Loading /> : null}
      {d && user.role === 'donor' ? <DonorHome d={d} /> : null}
      {d && user.role === 'requester' ? <RequesterHome d={d} /> : null}
      {d && ['staff', 'admin'].includes(user.role) ? <StaffHome d={d} /> : null}
    </Screen>
  );
}

function DonorHome({ d }) {
  const p = d.profile;
  const e = p ? p.eligibility : null;
  return (
    <View>
      <Section>Status kelayakan</Section>
      <Card>
        {!p ? (
          <View>
            <Badge label="Profil belum lengkap" tone="warn" />
            <Muted style={{ marginVertical: 8 }}>Lengkapi profil agar bisa diundang saat ada kebutuhan darah.</Muted>
            <Button title="Lengkapi profil" onPress={() => router.push('/donor-profile')} />
          </View>
        ) : (
          <View>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 28, fontWeight: '800', color: colors.primary }}>
                {bloodLabel(p.blood_type, p.rhesus)}
              </Text>
              <Badge label={e.eligible ? 'Siap donor' : 'Belum bisa donor'} tone={e.eligible ? 'ok' : 'bad'} />
            </Row>
            {e.reasons.map((r) => <Muted key={r}>• {ELIGIBILITY_REASON[r] || r}</Muted>)}
            {e.next_eligible_at ? <Muted>Bisa donor lagi {dateTime(e.next_eligible_at)}</Muted> : null}
            <Muted>Donor 12 bulan terakhir: {e.donations_last_365d} kali</Muted>
            {e.reasons.includes('screening_required') || e.reasons.includes('screening_flagged') ? (
              <Button title="Isi pra-skrining" onPress={() => router.push('/screening')} style={{ marginTop: 8 }} />
            ) : null}
          </View>
        )}
      </Card>
      <Section>Undangan menunggu respons</Section>
      {d.invitations.length === 0 ? <Muted>Belum ada undangan.</Muted> : d.invitations.map((i) => (
        <Card key={i.id} onPress={() => router.push(`/invitation/${i.id}`)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '700' }}>{i.facility_name}</Text>
            <Badge label={URGENCY_LABEL[i.urgency]} tone={i.urgency === 'normal' ? 'info' : 'bad'} />
          </Row>
          <Muted>{bloodLabel(i.blood_type, i.rhesus)} · berakhir {relative(i.expires_at)}</Muted>
        </Card>
      ))}
      <Section>Reservasi kegiatan</Section>
      {d.reservations.length === 0 ? <Muted>Belum ada reservasi.</Muted> : d.reservations.map((r) => (
        <Card key={r.id} onPress={() => router.push(`/event/${r.event_id}`)}>
          <Text style={{ fontWeight: '700' }}>{r.event_name}</Text>
          <Muted>{dateTime(r.slot_start)} · kode {r.code}</Muted>
        </Card>
      ))}
    </View>
  );
}

function RequesterHome({ d }) {
  const active = d.requests.filter((r) => ['submitted', 'verified', 'searching'].includes(r.status));
  return (
    <View>
      <Button title="Buat permintaan darah" onPress={() => router.push('/request/new')} />
      <Section>Permintaan aktif ({active.length})</Section>
      {active.length === 0 ? <Muted>Tidak ada permintaan aktif.</Muted> : active.map((r) => <RequestCard key={r.id} r={r} />)}
    </View>
  );
}

function StaffHome({ d }) {
  return (
    <View>
      <Row>
        <Button title="Catat kedatangan" onPress={() => router.push('/arrival')} style={{ flex: 1 }} />
        <Button title="Buat permintaan" variant="secondary" onPress={() => router.push('/request/new')} style={{ flex: 1 }} />
      </Row>
      <Section>Menunggu verifikasi ({d.requests.length})</Section>
      {d.requests.length === 0 ? <Muted>Semua permintaan sudah diverifikasi.</Muted>
        : d.requests.map((r) => <RequestCard key={r.id} r={r} />)}
    </View>
  );
}

