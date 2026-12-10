// Logika murni beranda: menu cepat per peran dan ringkasan stok (tanpa React, diuji dengan Jest).

// Menu cepat. Label menyebut isi tujuan secara spesifik (apple-design: "direct, specific labels").
// `to` adalah rute expo-router; tab dibuka dengan router.navigate, layar detail dengan router.push.
export function quickActionsFor(role, counts = {}) {
  const notif = { key: 'notifications', icon: 'notifications', label: 'Notifikasi', to: '/notifications', count: counts.unread };
  const stock = { key: 'stock', icon: 'water', label: 'Stok darah', to: '/stock', tab: true };
  const events = { key: 'events', icon: 'map', label: 'Peta kegiatan', to: '/events', tab: true };
  if (role === 'donor') {
    return [
      { key: 'invitations', icon: 'mail-unread', label: 'Undangan', to: '/invitations', tab: true, count: counts.invitations },
      events,
      stock,
      { key: 'profile', icon: 'person', label: 'Profil donor', to: '/donor-profile' },
      { key: 'screening', icon: 'clipboard', label: 'Pra-skrining', to: '/screening' },
      notif,
    ];
  }
  if (role === 'requester') {
    return [
      { key: 'new', icon: 'add-circle', label: 'Minta darah', to: '/request/new' },
      { key: 'requests', icon: 'document-text', label: 'Permintaan saya', to: '/requests', tab: true, count: counts.active },
      stock,
      events,
      { key: 'account', icon: 'person-circle', label: 'Akun', to: '/account', tab: true },
      notif,
    ];
  }
  return [
    { key: 'arrival', icon: 'qr-code', label: 'Catat kedatangan', to: '/arrival' },
    { key: 'verify', icon: 'checkmark-done', label: 'Verifikasi', to: '/requests', tab: true, count: counts.pending },
    { key: 'new', icon: 'add-circle', label: 'Buat permintaan', to: '/request/new' },
    { ...stock, label: 'Perbarui stok' },
    events,
    notif,
  ];
}

// Golongan darah berstatus kritis/menipis di seluruh fasilitas, untuk komponen PRC (paling sering diminta).
export function stockAlerts(facilities, component = 'prc') {
  const byGroup = {};
  (facilities || []).forEach((f) => {
    (f.items || []).forEach((i) => {
      if (i.component !== component || !['critical', 'low'].includes(i.level)) return;
      const key = `${i.blood_type}_${i.rhesus}`;
      const prev = byGroup[key];
      if (!prev || (i.level === 'critical' && prev.level !== 'critical')) {
        byGroup[key] = { key, blood_type: i.blood_type, rhesus: i.rhesus, level: i.level, facilities: 1 };
      } else if (prev.level === i.level) prev.facilities += 1;
    });
  });
  const order = { critical: 0, low: 1 };
  return Object.values(byGroup).sort((a, b) => order[a.level] - order[b.level] || a.key.localeCompare(b.key));
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

// Tindakan utama di kartu sambutan pendonor: satu langkah paling penting sesuai keadaannya.
export function donorPrimaryAction(profile) {
  if (!profile) return { label: 'Lengkapi profil donor', to: '/donor-profile' };
  const reasons = (profile.eligibility && profile.eligibility.reasons) || [];
  if (reasons.includes('screening_required') || reasons.includes('screening_flagged')) {
    return { label: 'Isi pra-skrining', to: '/screening' };
  }
  if (reasons.includes('profile_incomplete')) return { label: 'Lengkapi profil donor', to: '/donor-profile' };
  return { label: 'Cari kegiatan donor terdekat', to: '/events', tab: true };
}
