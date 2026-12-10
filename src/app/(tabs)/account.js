// Akun: kartu profil di paling atas (ketuk untuk mengubah profil), lalu pengaturan dan pintasan per peran
// dalam kelompok bergaya daftar pengaturan. Keluar diletakkan terpisah di bawah dengan konfirmasi.
import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { go } from '../../components/hub';
import PressableScale from '../../components/PressableScale';
import { Muted, Row, Screen } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { useAuth } from '../../lib/auth';
import { API_BASE_URL, INTEGRATION_BASE_URL, POLL_MS } from '../../lib/config';
import { dateTime } from '../../lib/format';
import { bloodLabel, ROLE_LABEL } from '../../lib/labels';
import { colors, radius, space } from '../../lib/theme';
import { useFocusLoad } from '../../lib/useFocusLoad';

const host = (url) => url.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
const initials = (name) => (name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

function groupsFor(role, donor) {
  if (role === 'donor') {
    const screened = donor && donor.screening_at ? `Terakhir diisi ${dateTime(donor.screening_at)}` : 'Belum diisi';
    return [{
      title: 'Donor',
      rows: [
        { icon: 'clipboard', label: 'Pra-skrining kesehatan', sub: screened, to: '/screening' },
        { icon: 'mail-unread', label: 'Undangan saya', to: '/invitations', tab: true },
        { icon: 'map', label: 'Peta kegiatan & reservasi', to: '/events', tab: true },
      ],
    }];
  }
  if (role === 'requester') {
    return [{
      title: 'Permintaan darah',
      rows: [
        { icon: 'add-circle', label: 'Buat permintaan darah', to: '/request/new' },
        { icon: 'document-text', label: 'Permintaan saya', to: '/requests', tab: true },
      ],
    }];
  }
  return [{
    title: 'Petugas',
    rows: [
      { icon: 'qr-code', label: 'Catat kedatangan pendonor', to: '/arrival' },
      { icon: 'checkmark-done', label: 'Verifikasi permintaan', to: '/requests', tab: true },
      { icon: 'water', label: 'Perbarui stok darah', to: '/stock', tab: true },
    ],
  }];
}

export default function Account() {
  const { user, signOut } = useAuth();
  const isDonor = user.role === 'donor';
  const donor = useFocusLoad(
    () => (isDonor ? Api.donors.me().catch((e) => (e.status === 404 ? { data: null } : Promise.reject(e))) : null),
    [isDonor],
  );
  const p = donor.data;

  const confirmSignOut = () => {
    if (Platform.OS === 'web') return signOut();
    return Alert.alert('Keluar dari DonorKita?', 'Kamu perlu login lagi untuk menerima undangan donor.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: signOut },
    ]);
  };

  const groups = [
    ...groupsFor(user.role, p),
    { title: 'Umum', rows: [{ icon: 'notifications', label: 'Notifikasi', to: '/notifications' }] },
  ];

  return (
    <Screen onRefresh={donor.refresh}>
      <ProfileCard user={user} donor={p} loading={isDonor && donor.loading && !p} />
      {groups.map((g) => (
        <Group key={g.title} title={g.title}>
          {g.rows.map((r, i) => <SettingRow key={r.label} {...r} first={i === 0} onPress={() => go(r)} />)}
        </Group>
      ))}
      <Group title="Tentang aplikasi">
        <SettingRow first icon="information-circle" label="Versi aplikasi" value={(Constants.expoConfig && Constants.expoConfig.version) || '1.0.0'} />
        <SettingRow icon="server" label="Layanan DonorKita" value={host(API_BASE_URL)} />
        <SettingRow icon="git-network" label="Layanan integrasi" value={host(INTEGRATION_BASE_URL)} />
        <SettingRow icon="sync" label="Pembaruan otomatis" value={`tiap ${Math.round(POLL_MS / 1000)} detik`} />
      </Group>
      <View style={[s.group, { marginTop: space.xl }]}>
        <SettingRow first icon="log-out" label="Keluar" danger onPress={confirmSignOut} />
      </View>
    </Screen>
  );
}

function ProfileCard({ user, donor, loading }) {
  const isDonor = user.role === 'donor';
  const body = (
    <View style={s.profile}>
      <Row style={{ gap: space.lg }}>
        <View style={s.avatar}><Text style={s.avatarText}>{initials(user.name)}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={s.name} numberOfLines={1}>{(donor && donor.display_name) || user.name}</Text>
          <Text style={s.email} numberOfLines={1}>{user.email}</Text>
          <Row style={{ marginTop: 6, gap: 6, flexWrap: 'wrap' }}>
            <View style={s.chip}><Text style={s.chipText}>{ROLE_LABEL[user.role]}</Text></View>
            {donor && donor.blood_type ? (
              <View style={[s.chip, s.chipBlood]}><Text style={[s.chipText, { color: colors.primary }]}>Golongan {bloodLabel(donor.blood_type, donor.rhesus)}</Text></View>
            ) : null}
          </Row>
        </View>
        {isDonor ? <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.85)" /> : null}
      </Row>
      {isDonor ? (
        <View style={s.profileFoot}>
          <Ionicons name={donor ? 'create-outline' : 'alert-circle-outline'} size={16} color="#fff" />
          <Text style={s.profileFootText}>
            {loading ? 'Memuat profil…' : donor ? 'Ubah nama, golongan darah, berat badan, dan lokasi' : 'Profil donor belum lengkap. Ketuk untuk melengkapi'}
          </Text>
        </View>
      ) : (
        <View style={s.profileFoot}>
          <Ionicons name="shield-checkmark-outline" size={16} color="#fff" />
          <Text style={s.profileFootText}>Nama dan email akun ini dikelola admin DonorKita</Text>
        </View>
      )}
    </View>
  );
  if (!isDonor) return body;
  return (
    <PressableScale onPress={() => router.push('/donor-profile')} accessibilityLabel="Profil, ketuk untuk mengubah profil donor">
      {body}
    </PressableScale>
  );
}

function Group({ title, children }) {
  return (
    <View style={{ marginTop: space.xl }}>
      <Text style={s.groupTitle} accessibilityRole="header">{title}</Text>
      <View style={s.group}>{children}</View>
    </View>
  );
}

function SettingRow({ icon, label, sub, value, onPress, first, danger }) {
  const content = (pressed) => (
    <View style={[s.row, !first && s.rowDivider, pressed && { backgroundColor: '#F3F4F6' }]}>
      <View style={[s.rowIcon, danger && { backgroundColor: colors.badSoft }]}>
        <Ionicons name={icon} size={18} color={danger ? colors.bad : colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.rowLabel, danger && { color: colors.bad }]}>{label}</Text>
        {sub ? <Muted>{sub}</Muted> : null}
      </View>
      {value ? <Text style={s.rowValue} numberOfLines={1}>{value}</Text> : null}
      {onPress && !danger ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : null}
    </View>
  );
  if (!onPress) return content(false);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {({ pressed }) => content(pressed)}
    </Pressable>
  );
}

const s = StyleSheet.create({
  profile: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: space.xl - 4 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.primary, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  name: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  email: { color: 'rgba(255,255,255,0.88)', fontSize: 13.5, marginTop: 1 },
  chip: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  chipBlood: { backgroundColor: '#fff' },
  chipText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  profileFoot: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.22)' },
  profileFootText: { color: '#fff', fontSize: 13, flex: 1 },
  groupTitle: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 6, marginLeft: 4 },
  group: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.md, paddingVertical: 10 },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  rowIcon: { width: 32, height: 32, borderRadius: radius.sm, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  rowValue: { color: colors.muted, fontSize: 13, maxWidth: '45%' },
});
