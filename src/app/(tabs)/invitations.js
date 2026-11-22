// Undangan donor untuk pendonor (live).
import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Badge, Card, Choice, Empty, ErrorBanner, LiveStatus, Loading, Muted, Row, Screen } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { distance, relative } from '../../lib/format';
import { bloodLabel, COMPONENT_LABEL, INVITATION_STATUS, URGENCY_LABEL } from '../../lib/labels';
import { useLive } from '../../lib/useLive';

const FILTERS = [
  { value: 'invited', label: 'Menunggu' },
  { value: 'accepted', label: 'Diterima' },
  { value: '', label: 'Semua' },
];

export default function Invitations() {
  const [status, setStatus] = useState('invited');
  const live = useLive(() => Api.invitations.list({ status }), [status]);
  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      <Choice options={FILTERS} value={status} onChange={setStatus} />
      <ErrorBanner error={live.error} />
      {live.loading && !live.data ? <Loading /> : null}
      {live.data && live.data.length === 0 ? <Empty text="Tidak ada undangan." /> : null}
      {(live.data || []).map((i) => {
        const st = INVITATION_STATUS[i.status] || { label: i.status, tone: 'muted' };
        return (
          <Card key={i.id} onPress={() => router.push(`/invitation/${i.id}`)}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontWeight: '700', flex: 1 }}>{i.facility_name}</Text>
              <Badge label={st.label} tone={st.tone} />
            </Row>
            <Muted>
              {bloodLabel(i.blood_type, i.rhesus)} {COMPONENT_LABEL[i.component]} · {URGENCY_LABEL[i.urgency]}
              {i.distance_m != null ? ` · ${distance(i.distance_m)}` : ''}
            </Muted>
            {i.status === 'invited' ? <Muted>Berakhir {relative(i.expires_at)}</Muted> : null}
          </Card>
        );
      })}
    </Screen>
  );
}
