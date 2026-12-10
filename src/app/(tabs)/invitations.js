// Undangan donor untuk pendonor (live). Gaya kartu sama dengan bagian "Perlu ditanggapi" di beranda.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { InviteCard } from '../../components/cards';
import { EmptyState, SectionHeader, Summary } from '../../components/hub';
import { Choice, ErrorBanner, LiveStatus, Loading, Screen } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { useLive } from '../../lib/useLive';

const FILTERS = [
  { value: 'invited', label: 'Menunggu' },
  { value: 'accepted', label: 'Diterima' },
  { value: '', label: 'Semua' },
];

const EMPTY = {
  invited: { title: 'Belum ada undangan baru', text: 'Saat pasien di sekitarmu membutuhkan golongan darahmu, undangannya muncul di sini.' },
  accepted: { title: 'Belum ada undangan yang diterima', text: 'Undangan yang kamu terima akan menampilkan kode kedatangan di sini.' },
  '': { title: 'Belum ada riwayat undangan', text: 'Pastikan profil dan pra-skrining sudah lengkap supaya kamu bisa diundang.' },
};

export default function Invitations() {
  const [status, setStatus] = useState('invited');
  const live = useLive(() => Api.invitations.list({ status }), [status]);
  const list = live.data || [];
  const urgent = list.filter((i) => i.status === 'invited' && i.urgency !== 'normal').length;
  const waiting = list.filter((i) => i.status === 'invited').length;
  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      {status === 'invited' && waiting > 0 ? (
        <Summary icon={urgent ? 'alert-circle' : 'mail-unread'} tone={urgent ? 'bad' : 'info'}
          text={urgent
            ? `${waiting} undangan menunggu jawabanmu, ${urgent} di antaranya mendesak.`
            : `${waiting} undangan menunggu jawabanmu.`} />
      ) : null}
      <Choice options={FILTERS} value={status} onChange={setStatus} />
      <ErrorBanner error={live.error} />
      {live.loading && !live.data ? <Loading /> : null}
      {live.data && list.length === 0 ? (
        <EmptyState icon="mail-open-outline" title={EMPTY[status].title} text={EMPTY[status].text}
          action="Lihat peta kegiatan donor" onAction={() => router.navigate('/events')} />
      ) : null}
      {list.length > 0 ? (
        <View>
          <SectionHeader title={FILTERS.find((f) => f.value === status).label === 'Semua' ? 'Semua undangan' : `Undangan ${FILTERS.find((f) => f.value === status).label.toLowerCase()}`}
            subtitle="Ketuk untuk melihat detail, rute aman, dan menjawab" />
          {list.map((i) => <InviteCard key={i.id} i={i} showStatus={status !== 'invited'} />)}
        </View>
      ) : null}
    </Screen>
  );
}
