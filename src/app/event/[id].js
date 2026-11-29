// Detail kegiatan donor dengan slot per jam. Pendonor dapat memesan atau membatalkan slot. Layar live.
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import TripCard, { loadTrip, originFor, useTrip } from '../../components/TripCard';
import { Badge, Banner, Button, Card, ErrorBanner, LiveStatus, Loading, Muted, Row, Screen, Section } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { useAuth } from '../../lib/auth';
import { dateTime, time } from '../../lib/format';
import { groupKeyLabel } from '../../lib/labels';
import { colors } from '../../lib/theme';
import { useLive } from '../../lib/useLive';

async function loadEvent(id, isDonor) {
  const ev = await Api.events.get(id);
  let mine = null;
  if (isDonor) {
    const res = await Api.events.myReservations();
    mine = res.data.find((r) => r.event_id === id && r.status === 'reserved') || null;
  }
  return { meta: ev.meta, data: { event: ev.data, mine } };
}

export default function EventDetail() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const isDonor = user.role === 'donor';
  const live = useLive(() => loadEvent(id, isDonor), [id, isDonor]);
  const trip = useTrip(async () => loadTrip((from) => Api.integration.eventTrip(id, from), await originFor(Api, isDonor)),
    [id, isDonor]);
  const [slot, setSlot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  async function run(fn) {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      setSlot(null);
      await live.refresh();
    } catch (e) {
      setActionError(e);
    } finally {
      setBusy(false);
    }
  }

  if (!live.data) {
    return <Screen><ErrorBanner error={live.error} />{live.loading ? <Loading /> : null}</Screen>;
  }
  const { event: e, mine } = live.data;
  const now = Date.now();
  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      <ErrorBanner error={actionError || live.error} />
      <Card>
        <Text style={s.title}>{e.name}</Text>
        <Muted>{e.organizer}</Muted>
        <Muted>{e.address}</Muted>
        <Muted>{dateTime(e.opens_at)}–{time(e.closes_at)}</Muted>
        <Row style={{ marginTop: 6 }}>
          <Badge label={`${e.slots_free}/${e.slots_total} slot tersedia`} tone={e.slots_free ? 'ok' : 'muted'} />
          {e.status !== 'scheduled' ? <Badge label="Dibatalkan" tone="bad" /> : null}
        </Row>
        {e.needed_blood_types.length ? (
          <Muted style={{ marginTop: 6 }}>Stok menipis: {e.needed_blood_types.map(groupKeyLabel).join(', ')}</Muted>
        ) : null}
      </Card>
      {mine ? (
        <Card style={{ alignItems: 'center' }}>
          <Muted>Reservasi Anda pukul {time(mine.slot_start)}</Muted>
          <Text style={s.code}>{mine.code}</Text>
          <Button title="Batalkan reservasi" variant="secondary" loading={busy}
            onPress={() => run(() => Api.events.cancelReservation(mine.id))} />
        </Card>
      ) : null}
      <TripCard trip={trip} hasOrigin={Boolean(trip.data && trip.data.hasOrigin)} />
      <Section>Slot per jam</Section>
      {!isDonor ? <Banner tone="info" text="Pemesanan slot hanya untuk akun pendonor." /> : null}
      <View style={s.grid}>
        {(e.slots || []).map((sl) => {
          const past = new Date(sl.slot_start).getTime() + 3600000 <= now;
          const disabled = !isDonor || Boolean(mine) || past || sl.free === 0 || e.status !== 'scheduled';
          const active = slot === sl.slot_start;
          return (
            <Pressable key={sl.slot_start} disabled={disabled} onPress={() => setSlot(sl.slot_start)}
              style={[s.slot, active && s.slotActive, disabled && { opacity: 0.45 }]}>
              <Text style={[s.slotTime, active && { color: '#fff' }]}>{time(sl.slot_start)}</Text>
              <Text style={[s.slotFree, active && { color: '#fff' }]}>{past ? 'lewat' : `sisa ${sl.free}`}</Text>
            </Pressable>
          );
        })}
      </View>
      {isDonor && !mine ? (
        <Button title={slot ? `Pesan slot ${time(slot)}` : 'Pilih slot terlebih dahulu'} disabled={!slot} loading={busy}
          onPress={() => run(() => Api.events.reserve(id, slot))} style={{ marginTop: 12 }} />
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '700', color: colors.navy },
  code: { fontSize: 34, fontWeight: '800', letterSpacing: 5, color: colors.navy, marginVertical: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { width: '31%', borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', borderRadius: 10, padding: 10, alignItems: 'center' },
  slotActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotTime: { fontWeight: '700', color: colors.navy },
  slotFree: { fontSize: 12, color: colors.muted },
});
