# DonorKita Mobile

Aplikasi mobile **DonorKita** (domain Health & Wellbeing) untuk Tugas Besar II3140 Pengembangan Aplikasi Web dan Mobile × II3160 Teknologi Sistem Terintegrasi, ITB 2026.

- Pengembang: Reza Nashwan Faizi (18224008), kelas K02, kelompok **donorkita**
- Backend (microservice): https://github.com/rnfaizi/DonorKita, API `https://donorkita.stei.site/api`
- Klaster integrasi: KotaSiaga (Smart City) dan JelajahLokal (Tourism)

DonorKita mempertemukan permintaan darah dari rumah sakit dengan pendonor terdekat yang memenuhi syarat. Pendonor menerima undangan, memesan slot kegiatan donor, dan melihat stok darah. Pemohon membuat dan memantau permintaan. Petugas UDD/RS memverifikasi permintaan dan mencatat kedatangan pendonor.

## Teknologi

- Expo SDK 57 (React Native 0.86, React 19.2), JavaScript
- Expo Router: Stack untuk layar detail dan form, Tabs untuk menu utama, `Stack.Protected` untuk rute yang perlu login
- `expo-secure-store` untuk menyimpan access token dan refresh token
- Jest (`jest-expo`) untuk pengujian

## Menjalankan aplikasi

Prasyarat: Node.js 20 LTS atau lebih baru, aplikasi **Expo Go** (SDK 57) di HP Android/iOS.

```bash
git clone https://github.com/rnfaizi/DonorKita-mobile.git
cd DonorKita-mobile
npm install
cp .env.example .env        # Windows: copy .env.example .env
npx expo start -c
```

Pindai QR code di terminal dengan Expo Go. HP dan laptop harus berada di jaringan yang sama, atau jalankan `npx expo start --tunnel`.

Alamat API diatur di `.env`:

| Variabel | Bawaan | Keterangan |
|---|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | `https://donorkita.stei.site/api` | Gateway DonorKita. Untuk uji di LAN STB: `http://192.168.137.96:8081/api` |
| `EXPO_PUBLIC_INTEGRATION_BASE_URL` | `https://donorkita-integration.vercel.app` | Layanan Integrasi (Tugas 3) |
| `EXPO_PUBLIC_POLL_MS` | `7000` | Interval polling layar live (5–10 detik) |

Setelah mengubah `.env`, jalankan ulang `npx expo start -c` agar nilainya ikut di-bundle.

### Build APK

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

Profil `preview` di `eas.json` menghasilkan APK dan memakai alamat HTTPS `https://donorkita.stei.site/api`.

## Akun demo

Semua akun demo memakai password **`DonorKita123`**. Di layar login tersedia tombol untuk mengisi akun demo secara otomatis.

| Peran | Email | Yang bisa dicoba |
|---|---|---|
| Pendonor | `pendonor@demo.test` | Profil pendonor, pra-skrining, status kelayakan, terima/tolak undangan, pesan slot kegiatan donor |
| Pemohon | `pemohon@demo.test` | Buat permintaan darah, pantau progres pencarian pendonor, batalkan permintaan |
| Petugas UDD/RS | `petugas@demo.test` | Verifikasi (setujui/tolak) permintaan, catat kedatangan pendonor dengan kode 6 karakter |

Akun baru dengan peran pendonor atau pemohon dapat dibuat dari layar **Daftar**. Akun petugas dibuat oleh admin.

### Skenario demo singkat

1. Masuk sebagai **pemohon**, buat permintaan darah dengan golongan darah pendonor demo.
2. Masuk sebagai **petugas**, buka Beranda, pilih permintaan yang menunggu verifikasi, lalu **Setujui**.
3. Masuk sebagai **pendonor**. Undangan baru muncul di tab Undangan (tanpa refresh manual). Pilih **Saya bisa datang** untuk mendapat kode kedatangan.
4. Masuk sebagai **petugas**, buka **Catat kedatangan**, masukkan kode, pilih **Berhasil donor**.
5. Masuk sebagai **pemohon**. Status permintaan berubah menjadi **Terpenuhi**.

## Layar dan navigasi

```
Stack (akar)
├── login, register                 hanya saat belum login
├── (tabs)                          setelah login
│   ├── Beranda                     ringkasan sesuai peran (live)
│   ├── Undangan                    pendonor (live)
│   ├── Permintaan                  pemohon dan petugas (live)
│   ├── Jadwal                      kegiatan donor terdekat dan reservasi (live)
│   ├── Stok Darah                  stok per fasilitas, filter menipis/kritis (live)
│   └── Akun                        profil, menu sesuai peran, keluar
├── invitation/[id]                 detail undangan, terima/tolak, kode kedatangan
├── event/[id]                      detail kegiatan, pilih slot per jam
├── request/[id]                    detail dan progres permintaan, verifikasi/batal
├── request/new                     form permintaan darah
├── donor-profile                   form profil pendonor
├── screening                       form pra-skrining kesehatan
├── arrival                         form catat kedatangan (petugas)
└── notifications                   daftar notifikasi
```

Form yang divalidasi di aplikasi sebelum dikirim (server tetap memvalidasi ulang): login, daftar, profil pendonor (usia ≥ 17 tahun, berat 30–250 kg, koordinat), permintaan darah (nomor formulir 3–40 karakter, 1–10 kantong, batas waktu), pra-skrining (semua pertanyaan wajib), alasan penolakan/pembatalan, dan kode kedatangan (6 karakter).

## Integrasi API

Semua permintaan HTTP melewati satu berkas: [`src/lib/ApiService.js`](src/lib/ApiService.js).

- Base URL dari environment (`EXPO_PUBLIC_API_BASE_URL`), tidak ada alamat yang ditulis langsung di layar.
- Respons sukses `{ data, meta }` dan respons gagal `{ error: { code, message, request_id } }` sesuai kontrak klaster (AGENTS.md). Error diubah menjadi `ApiError` dan pesannya ditampilkan di layar.
- Setiap permintaan membawa header `X-Request-ID`.
- Access token kedaluwarsa diperbarui otomatis satu kali dengan refresh token. Bila gagal, pengguna dikembalikan ke layar login.

### Data live

Hook [`src/lib/useLive.js`](src/lib/useLive.js) mengikuti AGENTS.md bagian 7:

- Memuat data saat layar fokus, lalu setiap 7 detik memeriksa `GET /changes?since=<seq>`. Data diambil ulang hanya bila `meta.seq` server berubah.
- Polling berhenti saat layar tidak fokus atau aplikasi masuk latar belakang, dan berjalan lagi saat aplikasi aktif. Tidak memakai SSE.
- Setiap layar live menampilkan **Diperbarui HH:MM:SS**, chip **MOCK** bila `meta.source === "mock"`, dan banner peringatan bila `meta.stale === true`.

### Kelompok lain (Layanan Integrasi)

Data kelompok lain masuk lewat **Layanan Integrasi DonorKita** (Tugas 3, di Vercel, di luar STB), dipanggil dari
grup `integration` di `ApiService.js` dengan token login DonorKita. API key KotaSiaga dan JelajahLokal disimpan di
layanan integrasi, bukan di APK.

| Fungsi | Endpoint layanan integrasi | Data |
|---|---|---|
| `integration.eventTrip(id, from)` | `GET /donation-events/{id}/trip` | Risiko & cuaca (KotaSiaga), rute aman (KotaSiaga), destinasi sekitar (JelajahLokal), saran perjalanan |
| `integration.invitationTrip(id, from)` | `GET /invitations/{id}/trip` | Sama, untuk undangan donor |
| `integration.eventsNearby(lat, lon, r)` | `GET /donation-events/nearby` | Kegiatan donor + risiko lokasi |

Hasilnya tampil sebagai kartu **Perjalanan ke lokasi** di detail kegiatan dan detail undangan. Titik asal rute
adalah lokasi di profil pendonor. Alamat layanan diatur lewat `EXPO_PUBLIC_INTEGRATION_BASE_URL`.

## Pengujian

```bash
npm test
```

- `__tests__/validation.test.js`: validasi form dan pembentukan body API
- `__tests__/ApiService.test.js`: token, header Authorization, format error, refresh token, error jaringan
- `__tests__/integration.test.js`: alur lengkap terhadap backend sungguhan (pemohon → verifikasi petugas → undangan diterima → donasi dicatat → permintaan terpenuhi). Dilewati secara bawaan; jalankan terhadap backend dengan basis data baru:

```bash
INTEGRATION=1 EXPO_PUBLIC_API_BASE_URL=http://localhost:8081/api npx jest integration
```

## Struktur folder

```
src/
├── app/            rute Expo Router (satu berkas = satu layar)
├── components/     komponen UI bersama (ui.js, cards.js)
└── lib/
    ├── ApiService.js   satu-satunya pintu HTTP
    ├── auth.js         sesi login (AuthProvider, useAuth)
    ├── useLive.js      polling data live
    ├── validation.js   validasi form
    ├── payloads.js     pembentuk body API
    ├── labels.js, format.js, theme.js, config.js
__tests__/          pengujian Jest
```
