// Komponen beranda dan jadwal: judul bagian dengan tautan, menu cepat, chip risiko, chip sumber data.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RISK_LABEL, WEATHER_LABEL } from '../lib/labels';
import { colors, radius, riskColor, riskIcon, space, tone as tones } from '../lib/theme';
import PressableScale from './PressableScale';

export function go(item) {
  if (item.tab) router.navigate(item.to);
  else router.push(item.to);
}

// Judul bagian + tautan "lihat semua" di sebelahnya (ui-ux-pro-max: kontrol dekat dengan yang diaturnya).
export function SectionHeader({ title, action, onAction, subtitle }) {
  return (
    <View style={s.sectionRow}>
      <View style={{ flex: 1 }}>
        <Text style={s.sectionTitle} accessibilityRole="header">{title}</Text>
        {subtitle ? <Text style={s.sectionSub}>{subtitle}</Text> : null}
      </View>
      {action ? (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="link" style={s.sectionLink}>
          <Text style={s.sectionLinkText}>{action}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

// Menu cepat 3 kolom. Setiap tile minimal 88 dp tinggi (area sentuh ≥ 48 dp), ikon + teks + jumlah.
export function QuickActions({ items }) {
  return (
    <View style={s.grid}>
      {items.map((it) => {
        const label = it.count ? `${it.label}, ${it.count} baru` : it.label;
        return (
          <PressableScale key={it.key} onPress={() => go(it)} outerStyle={s.tileOuter} style={s.tile} accessibilityLabel={label}>
            <View style={s.tileIcon}>
              <Ionicons name={it.icon} size={22} color={colors.primary} />
              {it.count ? (
                <View style={s.count}><Text style={s.countText}>{it.count > 9 ? '9+' : it.count}</Text></View>
              ) : null}
            </View>
            <Text style={s.tileLabel} numberOfLines={2}>{it.label}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

export function RiskChip({ level, compact }) {
  const key = RISK_LABEL[level] ? level : 'unknown';
  const label = RISK_LABEL[level] ? RISK_LABEL[level].label : 'Tanpa data';
  const t = tones[RISK_LABEL[level] ? RISK_LABEL[level].tone : 'muted'];
  return (
    <View style={[s.chip, { backgroundColor: t.bg }]} accessibilityLabel={`Risiko wilayah ${label}`}>
      <Ionicons name={riskIcon[key]} size={13} color={riskColor[key]} />
      {compact ? null : <Text style={[s.chipText, { color: t.fg }]}>{label}</Text>}
    </View>
  );
}

const WEATHER_ICON = { clear: 'sunny', cloudy: 'cloudy', rain: 'rainy', heavy_rain: 'rainy', storm: 'thunderstorm' };

export function WeatherChip({ weather }) {
  if (!weather || !weather.condition) return null;
  return (
    <View style={[s.chip, { backgroundColor: '#F3F4F6' }]}>
      <Ionicons name={WEATHER_ICON[weather.condition] || 'partly-sunny'} size={13} color={colors.navy} />
      <Text style={[s.chipText, { color: colors.navy }]}>
        {WEATHER_LABEL[weather.condition] || weather.condition}
        {weather.temperature_c != null ? ` ${Math.round(weather.temperature_c)}°` : ''}
      </Text>
    </View>
  );
}

const STATE = {
  live: { label: 'live', icon: 'radio-button-on', color: colors.ok },
  stale: { label: 'cache', icon: 'time', color: colors.warn },
  down: { label: 'tidak tersedia', icon: 'cloud-offline', color: colors.bad },
  unknown: { label: '—', icon: 'ellipse-outline', color: colors.muted },
};
// Data dari generator demo ditampilkan sama seperti data live (tanpa label khusus).
STATE.mock = STATE.live;

// Asal data tiap bagian. Memperlihatkan bahwa data benar-benar datang dari kelompok lain dan statusnya.
export function SourceStrip({ states, title = 'Sumber data' }) {
  return (
    <View style={s.sources} accessibilityLabel={`${title}: ${states.map((x) => `${x.name} ${STATE[x.state].label}`).join(', ')}`}>
      <Text style={s.sourcesTitle}>{title}</Text>
      <View style={s.sourcesRow}>
        {states.map((x) => {
          const st = STATE[x.state] || STATE.unknown;
          return (
            <View key={x.key} style={s.source}>
              <View style={s.sourceHead}>
                <Ionicons name={st.icon} size={10} color={st.color} />
                <Text style={s.sourceName}>{x.name}</Text>
              </View>
              <Text style={s.sourceWhat} numberOfLines={1}>{x.what}</Text>
              <Text style={[s.sourceState, { color: st.color }]}>{st.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function SourceTag({ name, state }) {
  const st = STATE[state] || STATE.unknown;
  return (
    <View style={s.tag}>
      <Ionicons name={st.icon} size={9} color={st.color} />
      <Text style={s.tagText}>{name}{state === 'stale' ? ' · cache' : ''}</Text>
    </View>
  );
}

// Tampilan kosong: ikon, penjelasan, dan satu langkah berikutnya (ui-ux-pro-max: empty state yang membantu).
export function EmptyState({ icon = 'file-tray-outline', title, text, action, onAction }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}><Ionicons name={icon} size={26} color={colors.primary} /></View>
      <Text style={s.emptyTitle}>{title}</Text>
      {text ? <Text style={s.emptyText}>{text}</Text> : null}
      {action ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button" style={s.emptyBtn}>
          <Text style={s.emptyBtnText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// Ringkasan di atas layar daftar: ikon + kalimat, latar lembut sesuai nada.
export function Summary({ icon, text, tone = 'info' }) {
  const t = tones[tone] || tones.info;
  return (
    <View style={[s.summary, { backgroundColor: t.bg }]}>
      <Ionicons name={icon} size={20} color={t.fg} />
      <Text style={[s.summaryText, { color: t.fg }]}>{text}</Text>
    </View>
  );
}

export function ProgressBar({ value, total, color = colors.primary }) {
  const pct = total > 0 ? Math.min(1, value / total) : 0;
  return (
    <View style={s.bar} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: value }}>
      <View style={[s.barFill, { width: `${Math.round(pct * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

const s = StyleSheet.create({
  sectionRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: space.xl, marginBottom: space.sm },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.navy, letterSpacing: -0.2 },
  sectionSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  sectionLink: { flexDirection: 'row', alignItems: 'center', minHeight: 32, paddingLeft: space.sm },
  sectionLinkText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm },
  tileOuter: { width: '31.5%' },
  tile: {
    flex: 1, minHeight: 92, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.border, alignItems: 'center', justifyContent: 'center', paddingVertical: space.md, paddingHorizontal: 6,
  },
  tileIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  tileLabel: { fontSize: 12.5, fontWeight: '600', color: colors.text, textAlign: 'center' },
  count: { position: 'absolute', top: -4, right: -6, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.bad, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: '#fff' },
  countText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  chipText: { fontSize: 12, fontWeight: '700' },
  sources: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.md, marginTop: space.md },
  sourcesTitle: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: space.sm },
  sourcesRow: { flexDirection: 'row', gap: space.sm },
  source: { flex: 1, backgroundColor: colors.bg, borderRadius: radius.sm, padding: space.sm },
  sourceHead: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sourceName: { fontWeight: '700', color: colors.navy, fontSize: 12.5 },
  sourceWhat: { color: colors.muted, fontSize: 11, marginTop: 2 },
  sourceState: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'flex-start' },
  tagText: { fontSize: 11, color: colors.muted, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: space.xxl, paddingHorizontal: space.xl },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  emptyTitle: { fontWeight: '700', color: colors.navy, fontSize: 16, textAlign: 'center' },
  emptyText: { color: colors.muted, fontSize: 13.5, textAlign: 'center', marginTop: 4, lineHeight: 19 },
  emptyBtn: { marginTop: space.md, minHeight: 44, justifyContent: 'center', paddingHorizontal: space.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary },
  emptyBtnText: { color: colors.primary, fontWeight: '700' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderRadius: radius.md, padding: space.md, marginBottom: space.md },
  summaryText: { flex: 1, fontWeight: '600', fontSize: 14, lineHeight: 19 },
  bar: { height: 8, borderRadius: 4, backgroundColor: '#EEF0F3', overflow: 'hidden', marginTop: space.sm },
  barFill: { height: 8, borderRadius: 4 },
});
