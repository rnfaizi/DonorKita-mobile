// Navigasi akar: Stack. Layar login/daftar hanya bisa dibuka saat belum masuk; tab utama dan layar
// detail hanya saat sudah masuk (Stack.Protected memindahkan pengguna secara otomatis).
import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppSplash from '../components/AppSplash';
import { Loading } from '../components/ui';
import { AuthProvider, useAuth } from '../lib/auth';
import { colors } from '../lib/theme';
import { useReducedMotion } from '../lib/useReducedMotion';

// Tahan splash native sampai splash di dalam aplikasi sudah tergambar.
SplashScreen.preventAutoHideAsync().catch(() => {});

const MIN_SPLASH_MS = 1200;

// Menampilkan AppSplash di atas navigator sampai sesi selesai dimuat (minimal MIN_SPLASH_MS),
// lalu memudar. Dengan Kurangi Gerakan aktif, splash langsung hilang tanpa animasi.
function SplashGate() {
  const { ready } = useAuth();
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [minDone, setMinDone] = useState(false);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), MIN_SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!ready || !minDone) return;
    Animated.timing(opacity, { toValue: 0, duration: reduce ? 0 : 280, useNativeDriver: true })
      .start(() => setVisible(false));
  }, [ready, minDone, reduce, opacity]);

  if (!visible) return null;
  return <AppSplash opacity={opacity} reduceMotion={reduce} onLayout={() => SplashScreen.hideAsync().catch(() => {})} />;
}

function RootNavigator() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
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
        <StatusBar style="dark" />
        <RootNavigator />
        <SplashGate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
