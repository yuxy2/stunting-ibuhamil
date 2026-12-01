# Sistem Pakar Deteksi Stunting Ibu Hamil (Next.js + MongoDB Atlas)

Aplikasi web **Sistem Pakar Deteksi Dini Risiko Stunting Ibu Hamil** berbasis kecerdasan buatan terpadu yang menggabungkan metode **Case-Based Reasoning (CBR)** dan **Certainty Factor (CF)**, terintegrasi penuh dengan database **MongoDB Atlas**.

- **Program Studi:** Informatika — Fakultas Teknik — Universitas Janabadra Yogyakarta
- **Dosen Pengampu:** YUMARLIN MZ, S.Kom., M.Pd., M.Kom
- **Tim Pengembang:** Yusuf Mustofa, Sulthon Syahril Oku, Kadang Katon

---

## Arsitektur Database MongoDB (`sistem_pakar_stunting`)

Saat pertama kali terhubung, aplikasi otomatis melakukan *auto-seeding* pada koleksi berikut jika masih kosong:
- `gejala` — 13 indikator gejala klinis ibu hamil (`G01`–`G13`), bobot CBR, dan derajat keyakinan pakar (`cfPakar`).
- `cases` — 5 arsip kasus rujukan masa lalu (`KASUS-001`–`KASUS-005`) beserta solusi intervensi medis & gizi.
- `patients` — Riwayat rekam medis hasil skrining ibu hamil (`PAS-001`, dst.).
- `users` — Akun pengguna terenkripsi (`scrypt` + *salt*). Akun bawaan untuk pengujian:
  - **Pasien Ibu Hamil:** `siti.rahma@email.com` / `password123`
  - **Petugas KIA Puskesmas:** `petugas@puskesmas.id` / `password123`

---

## Rute Halaman & API (Next.js App Router)

### Halaman Antarmuka
- `/` — **Halaman Pembuka (Landing Page)**
- `/login` — **Portal Login & Pendaftaran Ibu Hamil**
- `/dashboard` — **Dashboard Analitik & Rekam Medis MongoDB**
- `/skrining` — **Formulir Skrining & Mesin Inferensi Hybrid CBR + CF**
- `/pengetahuan` — **Basis Pengetahuan & Basis Kasus Rujukan**
- `/tentang` — **Tim & Laporan Projek**

### Endpoint API
- `GET /api/health` — Status koneksi & jumlah dokumen koleksi MongoDB Atlas
- `GET /api/patients` & `POST /api/patients` — Membaca & menyimpan rekam medis skrining
- `DELETE /api/patients/[id]` — Menghapus rekam medis berdasarkan kode `PAS-XXX`
- `GET /api/knowledge` — Mengambil data gejala (`G01`–`G13`) dan basis kasus (`KASUS-001`–`KASUS-005`)
- `POST /api/auth/login` & `POST /api/auth/register` — Autentikasi & pendaftaran akun ke MongoDB

---

## Konfigurasi Environment (`.env.local`)

```env
MONGODB_USERNAME="username_mongodb"
MONGODB_PASSWORD="password_mongodb"
MONGODB_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net"
MONGODB_DB="sistem_pakar_stunting"
```

## Cara Menjalankan Proyek

```bash
# Menjalankan server development
npm run dev

# Build & jalankan mode produksi
npm run build
npm run start
```
