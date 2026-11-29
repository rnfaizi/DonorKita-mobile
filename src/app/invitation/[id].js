// Detail undangan: terima (mendapat kode kedatangan) atau tolak. Layar live.
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import TripCard, { loadTrip, originFor, useTrip } from '../../components/TripCard';
import { Badge, Button, Card, ErrorBanner, LiveStatus, Loading, Muted, Row, Screen } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { dateTime, distance, relative } from '../../lib/format';
import { bloodLabel, COMPONENT_LABEL, INVITATION_STATUS, URGENCY_LABEL } from '../../lib/labels';
import { colors } from '../../lib/theme';
import { useLive } from '../../lib/useLive';

export default function InvitationDetail() {
  const { id } = useLocalSearchParams();
  const live = useLive(() => Api.invitations.get(id), [id]);
  const trip = useTrip(async () => loadTrip((from) => Api.integration.invitationTrip(id, from), await originFor(Api, true)),
    [id]);
  const [busy, setBusy] = useState(null);
  const [actionError, setActionError] = useState(null);
  const i = live.data;

  async function act(kind) {
    setBusy(kind);
    setActionError(null);
    try {
      await (kind === 'accept' ? Api.invitations.accept(id) : Api.invitations.decline(id));
      await live.refresh();
    } catch (e) {
      setActionError(e);
    } finally {
      setBusy(null);
    }
  }

  if (!i) {
    return <Screen><ErrorBanner error={live.error} />{live.loading ? <Loading /> : null}</Screen>;
  }
  const st = INVITATION_STATUS[i.status] || { label: i.status, tone: 'muted' };
  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      <ErrorBanner error={actionError || live.error} />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.title}>{i.facility_name}</Text>
          <Badge label={st.label} tone={st.tone} />
        </Row>
        <Text style={s.group}>{bloodLabel(i.blood_type, i.rhesus)}</Text>
        <Muted>Komponen: {COMPONENT_LABEL[i.component]}</Muted>
        <Muted>Urgensi: {URGENCY_LABEL[i.urgency]}</Muted>
        <Muted>Dibutuhkan sebelum {dateTime(i.needed_by)}</Muted>
        {i.distance_m != null ? <Muted>Jarak dari lokasi Anda: {distance(i.distance_m)}</Muted> : null}
        {i.status === 'invited' ? <Muted>Undangan berakhir {relative(i.expires_at)}</Muted> : null}
      </Card>
      {i.status === 'accepted' && i.code ? (
        <Card style={{ alignItems: 'center' }}>
          <Muted>Tunjukkan kode ini kepada petugas saat tiba</Muted>
          <Text style={s.code}>{i.code}</Text>
          <Muted>Berlaku sampai {dateTime(i.expires_at)}</Muted>
        </Card>
      ) : null}
      {i.status === 'invited' ? (
        <View>
          <Button title="Saya bisa datang" onPress={() => act('accept')} loading={busy === 'accept'} disabled={Boolean(busy)} />
          <Button title="Tidak bisa" variant="secondary" onPress={() => act('decline')} loading={busy === 'decline'}
            disabled={Boolean(busy)} />
          <Muted>Identitas pasien tidak ditampilkan kepada pendonor.</Muted>
        </View>
      ) : null}
      <TripCard trip={trip} hasOrigin={Boolean(trip.data && trip.data.hasOrigin)} />
    </Screen>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 17, fontWeight: '700', color: colors.navy, flex: 1 },
  group: { fontSize: 34, fontWeight: '800', color: colors.primary, marginVertical: 6 },
  code: { fontSize: 40, fontWeight: '800', letterSpacing: 6, color: colors.navy, marginVertical: 8 },
});
