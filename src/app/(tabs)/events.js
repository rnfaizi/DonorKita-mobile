// Kegiatan donor terdekat dan reservasi saya (live).
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Badge, Card, Empty, ErrorBanner, LiveStatus, Loading, Muted, Row, Screen, Section } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { useAuth } from '../../lib/auth';
import { DEFAULT_LOCATION, NEARBY_RADIUS_M } from '../../lib/config';
import { dateTime, distance, time } from '../../lib/format';
import { groupKeyLabel, RESERVATION_STATUS } from '../../lib/labels';
import { useLive } from '../../lib/useLive';

async function loadEvents(isDonor) {
  let where = DEFAULT_LOCATION;
  let reservations = [];
  if (isDonor) {
    const [profile, res] = await Promise.all([
      Api.donors.me().catch(() => null),
      Api.events.myReservations(),
    ]);
    if (profile && profile.data.lat != null) where = { lat: profile.data.lat, lon: profile.data.lon };
    reservations = res.data;
  }
  const ev = await Api.events.list({ ...where, radius_m: NEARBY_RADIUS_M });
  return { meta: ev.meta, data: { events: ev.data, reservations } };
}

export default function Events() {
  const { user } = useAuth();
  const isDonor = user.role === 'donor';
  const live = useLive(() => loadEvents(isDonor), [isDonor]);
  const d = live.data;
  const active = d ? d.reservations.filter((r) => r.status === 'reserved') : [];
  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      <ErrorBanner error={live.error} />
      {live.loading && !d ? <Loading /> : null}
      {isDonor && active.length > 0 ? (
        <View>
          <Section>Reservasi saya</Section>
          {active.map((r) => (
            <Card key={r.id} onPress={() => router.push(`/event/${r.event_id}`)}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '700', flex: 1 }}>{r.event_name}</Text>
                <Badge label={RESERVATION_STATUS[r.status].label} tone={RESERVATION_STATUS[r.status].tone} />
              </Row>
              <Muted>{dateTime(r.slot_start)} · kode {r.code}</Muted>
            </Card>
          ))}
        </View>
      ) : null}
      <Section>Kegiatan donor dalam {NEARBY_RADIUS_M / 1000} km</Section>
      {d && d.events.length === 0 ? <Empty text="Belum ada kegiatan donor di sekitar." /> : null}
      {(d ? d.events : []).map((e) => (
        <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '700', flex: 1 }}>{e.name}</Text>
            <Badge label={`${e.slots_free} slot`} tone={e.slots_free > 0 ? 'ok' : 'muted'} />
          </Row>
          <Muted>{dateTime(e.opens_at)}–{time(e.closes_at)} · {distance(e.distance_m)}</Muted>
          <Muted>{e.address}</Muted>
          {e.needed_blood_types && e.needed_blood_types.length ? (
            <Muted>Dibutuhkan: {e.needed_blood_types.map(groupKeyLabel).join(', ')}</Muted>
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}
