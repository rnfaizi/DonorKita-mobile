import { router } from 'expo-router';
import { Text } from 'react-native';

import { dateTime } from '../lib/format';
import { bloodLabel, COMPONENT_LABEL, REQUEST_STATUS, URGENCY_LABEL } from '../lib/labels';
import { Badge, Card, Muted, Row } from './ui';

export function RequestCard({ r }) {
  const st = REQUEST_STATUS[r.status] || { label: r.status, tone: 'muted' };
  return (
    <Card onPress={() => router.push(`/request/${r.id}`)}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontWeight: '700', flex: 1 }}>{r.facility_name}</Text>
        <Badge label={st.label} tone={st.tone} />
      </Row>
      <Muted>
        {bloodLabel(r.blood_type, r.rhesus)} {COMPONENT_LABEL[r.component]} · {r.units_fulfilled}/{r.units_needed} kantong
        · {URGENCY_LABEL[r.urgency]}
      </Muted>
      <Muted>Dibutuhkan {dateTime(r.needed_by)}</Muted>
    </Card>
  );
}
