// Semua alamat layanan berasal dari environment (file .env, awalan EXPO_PUBLIC_).
// Rilis APK wajib memakai HTTPS (AGENTS.md bagian 7).
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || 'https://donorkita.stei.site/api').replace(/\/+$/, '');

// Layanan Integrasi DonorKita (Tugas 3, di luar STB): menggabungkan KotaSiaga dan JelajahLokal.
export const INTEGRATION_BASE_URL = (process.env.EXPO_PUBLIC_INTEGRATION_BASE_URL
  || 'https://donorkita-integration.vercel.app').replace(/\/+$/, '');
// Layanan integrasi memanggil tiga layanan lain (masing-masing timeout 5 detik + satu kali ulang).
export const INTEGRATION_TIMEOUT_MS = 30000;

// Polling layar live (AGENTS.md bagian 7: 5 sampai 10 detik).
export const POLL_MS = Number(process.env.EXPO_PUBLIC_POLL_MS || 7000);

export const REQUEST_TIMEOUT_MS = 10000;

// Titik bawaan bila profil pendonor belum punya lokasi: pusat Kota Bandung.
export const DEFAULT_LOCATION = { lat: -6.9147, lon: 107.6098 };
export const NEARBY_RADIUS_M = 15000;
