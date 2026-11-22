// Notifikasi pengguna (live). Ketuk untuk menandai sudah dibaca dan membuka data terkait.
import { router } from 'expo-router';
import { Text } from 'react-native';

import { Badge, Card, Empty, ErrorBanner, LiveStatus, Loading, Muted, Row, Screen } from '../components/ui';
import * as Api from '../lib/ApiService';
import { useAuth } from '../lib/auth';
import { relative } from '../lib/format';
import { notificationTarget } from '../lib/payloads';
import { useLive } from '../lib/useLive';

export default function Notifications() {
  const { user } = useAuth();
  const live = useLive(() => Api.notifications.list(), []);

  async function open(n) {
    if (!n.read_at) await Api.notifications.read(n.id).catch(() => {});
    const target = notificationTarget(n.ref_id, user.role);
    if (target) router.push(target);
    else live.refresh();
  }

  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      <ErrorBanner error={live.error} />
      {live.loading && !live.data ? <Loading /> : null}
      {live.data && live.data.length === 0 ? <Empty text="Belum ada notifikasi." /> : null}
      {(live.data || []).map((n) => (
        <Card key={n.id} onPress={() => open(n)} style={!n.read_at && { borderColor: '#F5B8C1' }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: n.read_at ? '500' : '700', flex: 1 }}>{n.title}</Text>
            {!n.read_at ? <Badge label="Baru" tone="bad" /> : null}
          </Row>
          <Muted>{n.body}</Muted>
          <Muted>{relative(n.created_at)}</Muted>
        </Card>
      ))}
    </Screen>
  );
}
