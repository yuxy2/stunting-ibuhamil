# Sistem Pakar Deteksi Stunting Ibu Hamil (Next.js + MongoDB Atlas)

Aplikasi web **Penerapan Algoritma Certainty Factor pada Metode Case-Based Reasoning untuk Sistem Pakar Deteksi Stunting Ibu Hamil** yang mengimplementasikan basis pengetahuan, aturan produksi, dan basis kasus hasil validasi pakar klinis.

- **Program Studi:** Informatika — Fakultas Teknik — Universitas Janabadra Yogyakarta
- **Dosen Pengampu:** YUMARLIN MZ, S.Kom., M.Pd., M.Kom
- **Tim Pengembang:** Yusuf Mustofa, Sulthon Syahril Oku, Kadang Katon

---

## Spesifikasi Klinis & Algoritma Hybrid Tervalidasi

1. **15 Indikator Klinis & Bobot CBR (`G01`–`G15`, Total Bobot $\sum w_i = 11.8$)**
   - Skala `CF_user`: `Ya / Pasti = 1.0`, `Tidak Tahu / Belum Periksa Lab = 0.5`, `Tidak = 0.0`.
   - Deteksi otomatis dari parameter antropometri & biokimia (`LILA`, `Hb`, `IMT Pra-Hamil`, `Tinggi Badan`, `Usia`, dan `Jarak Kehamilan`).
2. **13 Aturan Produksi Forward Chaining (`R01`–`R13`) & Certainty Factor**
   - Premis gabungan menggunakan `AND = min(...)` dan `OR = max(...)`.
   - Perhitungan aturan `CF_rule = CF_premis × CF_pakar` dan kombinasi paralel `CF_combine(CF1, CF2) = CF1 + CF2 × (1 - CF1)`.
3. **Case-Based Reasoning (Weighted Nearest Neighbor) & Eskalasi Hybrid (`R13`)**
   - Menghitung $\text{Similarity}(T, S)$ terhadap basis kasus tervalidasi (`C01`–`C15` + kasus hasil *Retain* `C16+`) dan menampilkan **Top-3 Kasus Paling Mirip**.
   - Aturan Eskalasi Hybrid (`R13`) menaikkan diagnosis ke `P01 — Risiko Tinggi` (`CF = 80%`) bila hasil RBR (`P02`/`P03`) berkeyakinan rendah (`< 75%`) dengan rujukan terdekat `P01`, atau memiliki kemiripan CBR $\ge 80\%$ terhadap kasus `P01`.
4. **Fitur Siklus CBR — Tahap Retain (Simpan Kasus Baru)**
   - Petugas KIA / Pakar dapat menambahkan kasus terverifikasi baru ke dalam koleksi `cases` MongoDB (`C16`, `C17`, dst.) langsung dari halaman hasil skrining, detail rekam medis Dashboard, maupun halaman Basis Pengetahuan.

---

## Arsitektur Koleksi MongoDB (`sistem_pakar_stunting`)

- `gejala` — 15 indikator klinis (`G01`–`G15`) beserta bobot CBR tervalidasi.
- `rules` — 13 aturan produksi hierarkis (`R01`–`R13`) beserta nilai `CF_pakar`.
- `cases` — 15 basis kasus awal (`C01`–`C15`) serta kasus baru hasil *Retain* (`C16+`).
- `patients` — Riwayat rekam medis pemeriksaan ibu hamil (`PAS-001`, dst.) terproteksi RBAC (`ownerEmail`).
- `users` — Akun pengguna terenkripsi (`scrypt` + *salt*) dengan sesi `httpOnly` HMAC-SHA256.

---

## Cara Menjalankan Proyek

```bash
# Menjalankan server development
npm run dev

# Build & jalankan mode produksi
npm run build
npm run start
```
