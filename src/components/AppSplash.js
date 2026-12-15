// Splash di dalam aplikasi. Expo Go tidak memakai splash native dari app.json (hanya menampilkan
// nama aplikasi), jadi layar ini menggambar ulang desain yang sama: gambar splash-icon.png (tetesan
// darah dan tulisan DonorKita) di atas merah marun. Di APK, splash native langsung berganti ke layar
// ini tanpa lompatan. Layar ini dirender sendirian (layar penuh), bukan lapisan di atas navigator.
import { Image, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { colors } from '../lib/theme';

export default function AppSplash({ onLayout }) {
  return (
    <View style={s.root} onLayout={onLayout} accessibilityRole="image" accessibilityLabel="DonorKita sedang dimuat">
      <StatusBar style="light" />
      <Image source={require('../../assets/splash-icon.png')} style={s.icon} resizeMode="contain" />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  // Ukuran sama dengan imageWidth splash native (220 dp) agar peralihan dari splash native mulus.
  icon: { width: 220, height: 220 },
});
