import { router } from 'expo-router';
import { Text } from 'react-native';

import { Button, Card, Muted, Screen, Section } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { API_BASE_URL, POLL_MS } from '../../lib/config';
import { ROLE_LABEL } from '../../lib/labels';
import { colors } from '../../lib/theme';

export default function Account() {
  const { user, signOut } = useAuth();
  const isDonor = user.role === 'donor';
  const isStaff = ['staff', 'admin'].includes(user.role);
  return (
    <Screen>
      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.navy }}>{user.name}</Text>
        <Muted>{user.email}</Muted>
        <Muted>Peran: {ROLE_LABEL[user.role]}</Muted>
      </Card>
      {isDonor ? (
        <>
          <Section>Pendonor</Section>
          <Button title="Profil pendonor" variant="secondary" onPress={() => router.push('/donor-profile')} />
          <Button title="Pra-skrining kesehatan" variant="secondary" onPress={() => router.push('/screening')} />
        </>
      ) : null}
      {isStaff ? (
        <>
          <Section>Petugas</Section>
          <Button title="Catat kedatangan pendonor" variant="secondary" onPress={() => router.push('/arrival')} />
        </>
      ) : null}
      <Button title="Notifikasi" variant="secondary" onPress={() => router.push('/notifications')} />
      <Button title="Keluar" variant="danger" onPress={signOut} style={{ marginTop: 16 }} />
      <Muted style={{ marginTop: 16 }}>Server: {API_BASE_URL}</Muted>
      <Muted>Pembaruan otomatis setiap {Math.round(POLL_MS / 1000)} detik</Muted>
    </Screen>
  );
}
