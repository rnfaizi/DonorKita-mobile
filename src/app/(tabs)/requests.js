// Daftar permintaan darah: milik sendiri (pemohon) atau semua permintaan (petugas). Layar live.
import { router } from 'expo-router';
import { useState } from 'react';

import { RequestCard } from '../../components/cards';
import { Button, Choice, Empty, ErrorBanner, LiveStatus, Loading, Screen } from '../../components/ui';
import * as Api from '../../lib/ApiService';
import { useAuth } from '../../lib/auth';
import { useLive } from '../../lib/useLive';

const FILTERS = [
  { value: '', label: 'Semua' },
  { value: 'submitted', label: 'Menunggu' },
  { value: 'searching', label: 'Mencari' },
  { value: 'fulfilled', label: 'Terpenuhi' },
  { value: 'expired', label: 'Kedaluwarsa' },
];

export default function Requests() {
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  const isStaff = ['staff', 'admin'].includes(user.role);
  const live = useLive(
    () => (isStaff ? Api.requests.list({ status }) : Api.requests.mine({ status })),
    [status, isStaff],
  );
  return (
    <Screen onRefresh={live.refresh}>
      <LiveStatus meta={live.meta} updatedAt={live.updatedAt} />
      <Button title="Buat permintaan darah" onPress={() => router.push('/request/new')} />
      <Choice options={FILTERS} value={status} onChange={setStatus} />
      <ErrorBanner error={live.error} />
      {live.loading && !live.data ? <Loading /> : null}
      {live.data && live.data.length === 0 ? <Empty text="Belum ada permintaan." /> : null}
      {(live.data || []).map((r) => <RequestCard key={r.id} r={r} />)}
    </Screen>
  );
}
