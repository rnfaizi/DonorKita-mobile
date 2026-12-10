// Kartu yang dipakai di beberapa layar, supaya gaya beranda, undangan, dan permintaan seragam.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { dateTime, distance, relative } from '../lib/format';
import { bloodLabel, COMPONENT_LABEL, INVITATION_STATUS, REQUEST_STATUS, URGENCY_LABEL } from '../lib/labels';
import { colors, radius, space } from '../lib/theme';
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

// Undangan donor: garis kiri dan ikon menandai urgensi, status selalu ditulis (tidak hanya warna).
export function InviteCard({ i, showStatus = false }) {
  const urgent = i.urgency !== 'normal';
  const waiting = i.status === undefined || i.status === 'invited';
  const st = INVITATION_STATUS[i.status] || null;
  const accent = waiting ? (urgent ? colors.bad : colors.info) : colors.border;
  return (
    <Card onPress={() => router.push(`/invitation/${i.id}`)} style={[s.invite, { borderLeftColor: accent }]}
      accessibilityLabel={`Undangan ${URGENCY_LABEL[i.urgency]} dari ${i.facility_name}${st ? `, ${st.label}` : ''}`}>
      <Row style={{ gap: space.md }}>
        <View style={[s.icon, { backgroundColor: waiting ? (urgent ? colors.badSoft : colors.infoSoft) : '#F3F4F6' }]}>
          <Ionicons name={waiting ? (urgent ? 'alert' : 'mail-open') : 'checkmark-done'} size={20}
            color={waiting ? (urgent ? colors.bad : colors.info) : colors.muted} />
        </View>
        <View style={{ flex: 1 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={s.title} numberOfLines={1}>{i.facility_name}</Text>
            {showStatus && st ? <Badge label={st.label} tone={st.tone} /> : null}
          </Row>
          <Muted>
            {URGENCY_LABEL[i.urgency]} · {bloodLabel(i.blood_type, i.rhesus)}
            {i.component ? ` ${COMPONENT_LABEL[i.component]}` : ''}
            {i.distance_m != null ? ` · ${distance(i.distance_m)}` : ''}
          </Muted>
          {waiting && i.expires_at ? <Muted>Berakhir {relative(i.expires_at)}</Muted> : null}
          {i.status === 'accepted' && i.code ? <Muted>Kode kedatangan {i.code}</Muted> : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Row>
    </Card>
  );
}

const s = StyleSheet.create({
  invite: { borderLeftWidth: 4 },
  icon: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '700', color: colors.text, fontSize: 15, flex: 1 },
});
