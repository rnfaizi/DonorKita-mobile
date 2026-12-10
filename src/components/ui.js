// Komponen UI bersama: layar, kartu, tombol, input dengan pesan error, pilihan, status live.
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { clock } from '../lib/format';
import PressableScale from './PressableScale';
import { colors, tone as tones } from '../lib/theme';

export function Screen({ children, onRefresh, refreshing = false, scroll = true, edges = ['left', 'right'] }) {
  if (!scroll) return <SafeAreaView edges={edges} style={s.screen}>{children}</SafeAreaView>;
  return (
    <SafeAreaView edges={edges} style={s.screen}>
      <ScrollView
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }) {
  if (!onPress) return <View style={[s.card, style]}>{children}</View>;
  return (
    <PressableScale onPress={onPress} style={[s.card, style]} accessibilityLabel={accessibilityLabel}>
      {children}
    </PressableScale>
  );
}

export function Title({ children }) {
  return <Text style={s.title}>{children}</Text>;
}

export function Section({ children }) {
  return <Text style={s.section}>{children}</Text>;
}

export function Muted({ children, style, ...props }) {
  return <Text style={[s.muted, style]} {...props}>{children}</Text>;
}

export function Row({ children, style }) {
  return <View style={[s.row, style]}>{children}</View>;
}

export function Button({ title, onPress, variant = 'primary', disabled, loading, style }) {
  const v = variants[variant] || variants.primary;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [s.button, v.box, (disabled || loading) && { opacity: 0.5 }, pressed && { opacity: 0.8 }, style]}
    >
      {loading ? <ActivityIndicator color={v.text.color} /> : <Text style={[s.buttonText, v.text]}>{title}</Text>}
    </Pressable>
  );
}

const variants = {
  primary: { box: { backgroundColor: colors.primary }, text: { color: '#fff' } },
  secondary: { box: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.primary }, text: { color: colors.primary } },
  ghost: { box: { backgroundColor: 'transparent' }, text: { color: colors.navy } },
  danger: { box: { backgroundColor: colors.bad }, text: { color: '#fff' } },
};

export function Field({ label, error, hint, style, ...props }) {
  return (
    <View style={[s.field, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor="#9CA3AF"
        style={[s.input, error && { borderColor: colors.bad }]}
        {...props}
      />
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Choice({ label, options, value, onChange, error }) {
  return (
    <View style={s.field}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={s.choices}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={String(o.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(o.value)}
              style={[s.choice, active && s.choiceActive]}
            >
              <Text style={[s.choiceText, active && s.choiceTextActive]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

export function Badge({ label, tone = 'muted' }) {
  const t = tones[tone] || tones.muted;
  return <Text style={[s.badge, { color: t.fg, backgroundColor: t.bg }]}>{label}</Text>;
}

export function Banner({ text, tone = 'bad' }) {
  const t = tones[tone] || tones.bad;
  return <View style={[s.banner, { backgroundColor: t.bg }]}><Text style={{ color: t.fg }}>{text}</Text></View>;
}

export function ErrorBanner({ error }) {
  if (!error) return null;
  return <Banner text={error.message || 'Terjadi kesalahan'} tone="bad" />;
}

export function Empty({ text }) {
  return <Text style={s.empty}>{text}</Text>;
}

export function Loading() {
  return <View style={s.loading}><ActivityIndicator color={colors.primary} /></View>;
}

// Status data live: jam pembaruan terakhir, chip MOCK, dan banner data lama (AGENTS.md bagian 7).
export function LiveStatus({ meta, updatedAt }) {
  return (
    <View>
      {meta && meta.stale ? <Banner text="Sebagian data berasal dari cache karena sumber sedang tidak tersedia." tone="warn" /> : null}
      <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <Muted>{updatedAt ? `Diperbarui ${clock(updatedAt)}` : 'Memuat…'}</Muted>
        {meta && meta.source === 'mock' ? <Badge label="MOCK" tone="warn" /> : null}
      </Row>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 22, fontWeight: '700', color: colors.navy, marginBottom: 12 },
  section: { fontSize: 16, fontWeight: '700', color: colors.navy, marginTop: 8, marginBottom: 8 },
  muted: { color: colors.muted, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  button: { borderRadius: 10, paddingVertical: 13, paddingHorizontal: 16, alignItems: 'center', marginVertical: 4 },
  buttonText: { fontWeight: '700', fontSize: 15 },
  field: { marginBottom: 12 },
  label: { fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff', fontSize: 15, color: colors.text },
  error: { color: colors.bad, marginTop: 4, fontSize: 12 },
  hint: { color: colors.muted, marginTop: 4, fontSize: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingVertical: 7, paddingHorizontal: 14, backgroundColor: '#fff' },
  choiceActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  choiceText: { color: colors.text, fontWeight: '600' },
  choiceTextActive: { color: '#fff' },
  badge: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, fontSize: 12, fontWeight: '700', overflow: 'hidden' },
  banner: { borderRadius: 10, padding: 10, marginBottom: 12 },
  empty: { color: colors.muted, textAlign: 'center', marginVertical: 24 },
  loading: { padding: 32, alignItems: 'center' },
});
