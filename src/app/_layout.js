// Navigasi akar: Stack. Layar login/daftar hanya bisa dibuka saat belum masuk; tab utama dan layar
// detail hanya saat sudah masuk (Stack.Protected memindahkan pengguna secara otomatis).
import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppSplash from '../components/AppSplash';
import { Loading } from '../components/ui';
import { AuthProvider, useAuth } from '../lib/auth';
import { colors } from '../lib/theme';

// Tahan splash native sampai splash di dalam aplikasi sudah tergambar.
SplashScreen.preventAutoHideAsync().catch(() => {});

const MIN_SPLASH_MS = 1200;

// Selama sesi dimuat (minimal MIN_SPLASH_MS) yang dirender hanya AppSplash layar penuh; navigator
// baru dipasang sesudahnya. Splash sengaja tidak dibuat sebagai lapisan di atas Stack karena layar
// native Stack bisa tergambar di atas lapisan itu (bug splash terpotong di iOS).
function Root() {
  const { ready } = useAuth();
  const [minDone, setMinDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), MIN_SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  if (!ready || !minDone) {
    return <AppSplash onLayout={() => SplashScreen.hideAsync().catch(() => {})} />;
  }
  return (
    <>
      <StatusBar style="dark" />
      <RootNavigator />
    </>
  );
}

function RootNavigator() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />; // tidak terjadi lagi karena Root menunggu ready, tetap aman
  const isDonor = user && user.role === 'donor';
  const isRequester = user && ['requester', 'staff', 'admin'].includes(user.role);
  const isStaff = user && ['staff', 'admin'].includes(user.role);
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#fff' },
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.navy, fontWeight: '700' },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ title: 'Daftar Akun' }} />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(user)}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="event/[id]" options={{ title: 'Kegiatan Donor' }} />
        <Stack.Screen name="request/[id]" options={{ title: 'Detail Permintaan' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifikasi' }} />
        <Stack.Protected guard={Boolean(isDonor)}>
          <Stack.Screen name="invitation/[id]" options={{ title: 'Undangan Donor' }} />
          <Stack.Screen name="donor-profile" options={{ title: 'Profil Pendonor' }} />
          <Stack.Screen name="screening" options={{ title: 'Pra-skrining' }} />
        </Stack.Protected>
        <Stack.Protected guard={Boolean(isRequester)}>
          <Stack.Screen name="request/new" options={{ title: 'Permintaan Darah Baru' }} />
        </Stack.Protected>
        <Stack.Protected guard={Boolean(isStaff)}>
          <Stack.Screen name="arrival" options={{ title: 'Catat Kedatangan' }} />
        </Stack.Protected>
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
