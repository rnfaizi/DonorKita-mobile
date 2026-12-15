// Splash di dalam aplikasi. Expo Go tidak memakai splash native dari app.json (hanya menampilkan
// nama aplikasi), jadi layar ini menggambar ulang desain yang sama: tetesan darah di atas merah
// marun. Di APK, splash native langsung berganti ke layar ini tanpa terlihat lompatan, lalu layar
// ini memudar setelah sesi selesai dimuat.
import { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { colors } from '../lib/theme';

export default function AppSplash({ opacity, reduceMotion, onLayout }) {
  const word = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(word, { toValue: 1, duration: reduceMotion ? 0 : 420, delay: reduceMotion ? 0 : 150, useNativeDriver: true }).start();
  }, [word, reduceMotion]);
  const rise = word.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
  return (
    <Animated.View style={[s.root, { opacity }]} onLayout={onLayout} accessibilityRole="image" accessibilityLabel="DonorKita sedang dimuat">
      <StatusBar style="light" />
      <Image source={require('../../assets/splash-icon.png')} style={s.icon} resizeMode="contain" />
      <Animated.View style={[s.wordWrap, { opacity: word, transform: [{ translateY: rise }] }]}>
        <Text style={s.word}>DonorKita</Text>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  // Ukuran sama dengan imageWidth splash native (220 dp) agar peralihan dari splash native mulus.
  icon: { width: 220, height: 220 },
  wordWrap: { position: 'absolute', bottom: 72 },
  word: { color: '#fff', fontSize: 20, fontWeight: '700', letterSpacing: 0.5 },
});
