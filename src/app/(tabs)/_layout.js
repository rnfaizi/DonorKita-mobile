// Tab utama. Tab yang tidak relevan untuk peran pengguna disembunyikan (href: null).
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';

import { useAuth } from '../../lib/auth';
import { colors } from '../../lib/theme';

const icon = (name) => function TabIcon({ color, size }) {
  return <Ionicons name={name} color={color} size={size} />;
};

export default function TabsLayout() {
  const { user } = useAuth();
  const role = user ? user.role : null;
  const isDonor = role === 'donor';
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        headerTitleStyle: { color: colors.navy, fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="invitations"
        options={{ title: 'Undangan', tabBarIcon: icon('mail-unread'), href: isDonor ? undefined : null }} />
      <Tabs.Screen name="requests"
        options={{ title: 'Permintaan', tabBarIcon: icon('document-text'), href: isDonor ? null : undefined }} />
      <Tabs.Screen name="events" options={{ title: 'Jadwal', tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="stock" options={{ title: 'Stok Darah', tabBarIcon: icon('water') }} />
      <Tabs.Screen name="account" options={{ title: 'Akun', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
