import { Gejala, KasusCBR, PatientRecord, CFUserOption, PasienInput, UserCFMap } from '@/types/stunting';

export const MASTER_GEJALA: Gejala[] = [
  {
    kode: 'G01',
    nama: 'Lingkar Lengan Atas (LiLA) < 23,5 cm',
    deskripsi: 'Indikasi Kurang Energi Kronis (KEK) maternal yang berisiko pasokan nutrisi janin rendah.',
    kategori: 'Antropometri',
    bobotCBR: 5,
    cfPakar: 0.90,
  },
  {
    kode: 'G02',
    nama: 'Kadar Hemoglobin (Hb) < 9 g/dL',
    deskripsi: 'Anemia derajat sedang hingga berat yang memicu hipoksia jaringan plasenta.',
    kategori: 'Laboratorium',
    bobotCBR: 5,
    cfPakar: 0.95,
  },
  {
    kode: 'G03',
    nama: 'Kadar Hemoglobin (Hb) 9 – 10,9 g/dL',
    deskripsi: 'Anemia derajat ringan pada trimester kehamilan.',
    kategori: 'Laboratorium',
    bobotCBR: 4,
    cfPakar: 0.70,
  },
  {
    kode: 'G04',
    nama: 'Tinggi Badan Ibu < 145 cm',
    deskripsi: 'Ibu berperawakan pendek, risiko sempitnya panggul dan vaskularisasi uteroplasenta terbatas.',
    kategori: 'Antropometri',
    bobotCBR: 3,
    cfPakar: 0.60,
  },
  {
    kode: 'G05',
    nama: 'Kenaikan Berat Badan Tidak Sesuai Usia Gestasi',
    deskripsi: 'Pertambahan BB di bawah target kurva kenaikan berat badan maternal (KMS Bumil).',
    kategori: 'Antropometri',
    bobotCBR: 4,
    cfPakar: 0.80,
  },
  {
    kode: 'G06',
    nama: 'Indeks Massa Tubuh (IMT) Pra-Hamil < 18,5 kg/m²',
    deskripsi: 'Kondisi kurus sebelum konsepsi mengurangi cadangan gizi awal pembuahan.',
    kategori: 'Riwayat Gizi',
    bobotCBR: 3,
    cfPakar: 0.65,
  },
  {
    kode: 'G07',
    nama: 'Riwayat Melahirkan Bayi BBLR (< 2500 g) atau Prematur',
    deskripsi: 'Faktor obstetri risiko berulang hambatan sirkulasi plasenta pada kehamilan saat ini.',
    kategori: 'Obstetri',
    bobotCBR: 4,
    cfPakar: 0.75,
  },
  {
    kode: 'G08',
    nama: 'Usia Ibu Hamil Berisiko (< 20 th atau > 35 th)',
    deskripsi: 'Usia reproduksi terlalu dini atau risiko vaskular lanjut pada usia di atas 35 tahun.',
    kategori: 'Sosiodemografi',
    bobotCBR: 2,
    cfPakar: 0.50,
  },
  {
    kode: 'G09',
    nama: 'Jarak Kehamilan Terlalu Dekat (< 2 Tahun)',
    deskripsi: 'Rahim dan cadangan mikronutrien ibu belum pulih sempurna dari kehamilan sebelumnya.',
    kategori: 'Obstetri',
    bobotCBR: 2,
    cfPakar: 0.50,
  },
  {
    kode: 'G10',
    nama: 'Mual dan Muntah Berat (Hiperemesis Gravidarum)',
    deskripsi: 'Asupan nutrisi tidak terserap optimal akibat gangguan gastrointestinal berlebih.',
    kategori: 'Klinis Maternal',
    bobotCBR: 3,
    cfPakar: 0.60,
  },
  {
    kode: 'G11',
    nama: 'Konsumsi Tablet Tambah Darah (TTD) Tidak Rutin (< 90 butir)',
    deskripsi: 'Kepatuhan suplemen zat besi dan asam folat tidak mencapai standar rekomendasi antenatal.',
    kategori: 'Perilaku Kesehatan',
    bobotCBR: 3,
    cfPakar: 0.55,
  },
  {
    kode: 'G12',
    nama: 'LiLA Normal (≥ 23,5 cm) dan Hb Normal (≥ 11 g/dL)',
    deskripsi: 'Indikator fisiologis maternal dalam rentang ideal tanpa tanda defisiensi nutrisi kritis.',
    kategori: 'Fisiologis Normal',
    bobotCBR: 5,
    cfPakar: 0.90,
  },
  {
    kode: 'G13',
    nama: 'Kenaikan Berat Badan Teratur Sesuai Panduan Buku KIA',
    deskripsi: 'Pertambahan massa tubuh ibu dan janin berada di pita hijau standar penimbangan antenatal.',
    kategori: 'Fisiologis Normal',
    bobotCBR: 4,
    cfPakar: 0.85,
  },
];

export const CASE_BASE: KasusCBR[] = [
  {
    id: 'KASUS-001',
    namaKasus: 'Ibu Hamil KEK Trimester 2 dengan Anemia Sedang',
    usiaIbu: 23,
    usiaKehamilan: 22,
    gejalaIds: ['G01', 'G02', 'G05', 'G06'],
    kategori: 'P01 (Risiko Tinggi Stunting)',
    cfSistem: 0.96,
    solusi:
      'Rujukan ke Dokter Spesialis Obstetri & Ginekologi (Sp.OG) dan Nutrisionis Faskes Tingkat Pertama. Pemberian Makanan Tambahan (PMT) Pemulihan berbasis protein hewani (telur, ikan, daging) selama 90 hari, terapi kombinasi zat besi oral dosis tinggi, serta pemantauan USG fetomaternal berkala.',
    tingkatUrgensi: 'Segera / Rujukan Prioritas',
  },
  {
    id: 'KASUS-002',
    namaKasus: 'Ibu Hamil Primigravida Remaja dengan TB Pendek & KEK',
    usiaIbu: 18,
    usiaKehamilan: 16,
    gejalaIds: ['G01', 'G04', 'G08', 'G10'],
    kategori: 'P01 (Risiko Tinggi Stunting)',
    cfSistem: 0.92,
    solusi:
      'Pendampingan khusus oleh Tim Pendamping Keluarga (TPK) dan bidan desa. Terapi antiemetik bertahap untuk hiperemesis, asupan enteral padat kalori porsi kecil tetapi sering, edukasi konseling psikososial maternal, serta pemantauan kenaikan BB setiap 2 minggu.',
    tingkatUrgensi: 'Prioritas Tinggi',
  },
  {
    id: 'KASUS-003',
    namaKasus: 'Ibu Hamil Multigravida dengan Anemia Ringan & Kepatuhan TTD Rendah',
    usiaIbu: 29,
    usiaKehamilan: 28,
    gejalaIds: ['G03', 'G05', 'G11'],
    kategori: 'P02 (Risiko Sedang Stunting)',
    cfSistem: 0.82,
    solusi:
      'Pemberian edukasi kepatuhan minum Tablet Tambah Darah (TTD) 1 tablet setiap malam bersama air putih/jus kaya vitamin C. Konseling piring makan bergizi seimbang tinggi zat besi (hati ayam, sayuran hijau tua, kacang-kacangan), dan evaluasi kadar Hb ulang setelah 30 hari.',
    tingkatUrgensi: 'Pengawasan Posyandu / Puskesmas',
  },
  {
    id: 'KASUS-004',
    namaKasus: 'Ibu Hamil Grandemultipara Usia Lanjut dengan Jarak Rapat',
    usiaIbu: 37,
    usiaKehamilan: 18,
    gejalaIds: ['G01', 'G08', 'G09'],
    kategori: 'P02 (Risiko Sedang Stunting)',
    cfSistem: 0.79,
    solusi:
      'Konsultasi perencanaan persalinan aman (P4K), pemantauan pertambahan berat badan maternal dan fundus uteri secara teratur, suplementasi mikronutrien kalsium dan seng, serta pendampingan edukasi kontrasepsi pascapersalinan.',
    tingkatUrgensi: 'Pengawasan Rutin',
  },
  {
    id: 'KASUS-005',
    namaKasus: 'Ibu Hamil Gestasi Fisiologis Sehat',
    usiaIbu: 26,
    usiaKehamilan: 24,
    gejalaIds: ['G12', 'G13'],
    kategori: 'P03 (Risiko Rendah / Pertumbuhan Optimal)',
    cfSistem: 0.95,
    solusi:
      'Pertahankan status gizi optimal dengan pola makan gizi seimbang, lanjutkan asupan TTD pencegahan dan asam folat sampai masa nifas, istirahat cukup, senam hamil teratur, dan patuhi jadwal kontrol Antenatal Care (ANC) terpadu 6 kali selama masa kehamilan.',
    tingkatUrgensi: 'Pemantauan Berkala',
  },
];

export const INITIAL_PATIENTS: PatientRecord[] = [
  {
    id: 'PAS-001',
    nama: 'Ny. Siti Rahmawati',
    usia: 24,
    usiaKehamilan: 20,
    lila: 21.8,
    hb: 8.8,
    kategori: 'P01 (Risiko Tinggi Stunting)',
    cf: '94.2%',
    tanggal: '2026-10-24',
  },
  {
    id: 'PAS-002',
    nama: 'Ny. Dwi Lestari',
    usia: 28,
    usiaKehamilan: 26,
    lila: 24.5,
    hb: 10.2,
    kategori: 'P02 (Risiko Sedang Stunting)',
    cf: '82.5%',
    tanggal: '2026-10-25',
  },
  {
    id: 'PAS-003',
    nama: 'Ny. Fitri Handayani',
    usia: 25,
    usiaKehamilan: 14,
    lila: 25.2,
    hb: 11.8,
    kategori: 'P03 (Risiko Rendah / Optimal)',
    cf: '95.0%',
    tanggal: '2026-10-27',
  },
  {
    id: 'PAS-004',
    nama: 'Ny. Rina Marlina',
    usia: 36,
    usiaKehamilan: 30,
    lila: 22.0,
    hb: 9.4,
    kategori: 'P01 (Risiko Tinggi Stunting)',
    cf: '89.6%',
    tanggal: '2026-10-28',
  },
];

export const CF_USER_OPTIONS: CFUserOption[] = [
  { label: 'Tidak Mengalami (CF: 0.0)', value: 0.0, badge: 'bg-slate-100 text-slate-700' },
  { label: 'Sedikit Yakin / Ragu (CF: 0.2)', value: 0.2, badge: 'bg-blue-50 text-blue-700' },
  { label: 'Cukup Yakin (CF: 0.4)', value: 0.4, badge: 'bg-amber-50 text-amber-700' },
  { label: 'Yakin Mengalami (CF: 0.6)', value: 0.6, badge: 'bg-orange-50 text-orange-700' },
  { label: 'Sangat Yakin (CF: 0.8)', value: 0.8, badge: 'bg-purple-50 text-purple-700' },
  { label: 'Pasti Mengalami (CF: 1.0)', value: 1.0, badge: 'bg-emerald-50 text-emerald-700' },
];

export const DEFAULT_PASIEN: PasienInput = {
  nama: '',
  usia: 25,
  usiaKehamilan: 16,
  beratBadan: 52,
  tinggiBadan: 155,
  lila: 24.0,
  hb: 11.5,
  keluhan: '',
};

export const DEFAULT_USER_CF: UserCFMap = {};

export const SAMPLE_DEMO_PASIEN: PasienInput = {
  nama: 'Ny. Ratna Kusuma',
  usia: 23,
  usiaKehamilan: 22,
  beratBadan: 44,
  tinggiBadan: 148,
  lila: 22.0,
  hb: 9.2,
  keluhan: 'Nafsu makan menurun dan berat badan sulit naik sejak bulan lalu.',
};

export const SAMPLE_DEMO_USER_CF: UserCFMap = {
  G01: 0.8,
  G03: 0.8,
  G05: 0.6,
  G06: 0.6,
};
