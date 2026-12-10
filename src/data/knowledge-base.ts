import {
  CFUserOption,
  DiagnosisCode,
  DiagnosisInfo,
  Gejala,
  KasusCBR,
  PasienInput,
  PatientRecord,
  ProductionRule,
  TrimesterType,
  UserCFMap,
} from '@/types/stunting';

// ============================================================================
// 1. KLASIFIKASI KELUARAN (DIAGNOSIS P01 - P03) & PROTOKOL TINDAK LANJUT KLINIS
// ============================================================================
export const MASTER_DIAGNOSIS: Record<DiagnosisCode, DiagnosisInfo> = {
  P01: {
    kode: 'P01',
    nama: 'Risiko Tinggi',
    labelLengkap: 'P01 — Risiko Tinggi',
    kriteria:
      'Komplikasi gizi ganda (KEK + anemia / BB tidak memadai / riwayat BBLR), anemia sedang–berat (Hb < 10,0 g/dL), atau infeksi/komorbid maternal.',
    protokol:
      'Rujuk segera ke Dokter / RS (wajib rujuk bila Hb < 10,0 g/dL atau infeksi berat); pemberian PMT pangan lokal minimal 120 hari bila KEK; tata laksana medis & pemantauan ketat tiap kunjungan.',
    tingkatUrgensi: 'Rujuk Segera ke Dokter / RS',
    statusColor: 'rose',
  },
  P02: {
    kode: 'P02',
    nama: 'Risiko Sedang',
    labelLengkap: 'P02 — Risiko Sedang',
    kriteria:
      'Satu indikator abnormal tunggal (KEK murni tanpa komplikasi, anemia ringan Hb 10,0–10,9 g/dL, pertambahan BB lambat tunggal, IMT pra-hamil kurus) atau akumulasi ≥ 2 faktor risiko minor.',
    protokol:
      'Terapi TTD 2×1/hari atau 1 MMS + 1 TTD/hari (evaluasi Hb ulang 4 minggu, rujuk RS bila Hb tetap/turun); PMT pangan lokal minimal 120 hari bila KEK; konseling gizi & pantau BB/LILA.',
    tingkatUrgensi: 'Intervensi Puskesmas & Evaluasi 4 Minggu',
    statusColor: 'amber',
  },
  P03: {
    kode: 'P03',
    nama: 'Risiko Rendah / Normal',
    labelLengkap: 'P03 — Risiko Rendah / Normal',
    kriteria:
      'Seluruh parameter antropometri (LILA ≥ 23,5 cm, pertambahan BB sesuai kurva Buku KIA) dan biokimia darah (Hb ≥ 11,0 g/dL) berada dalam batas normal.',
    protokol:
      'Pelayanan ANC terpadu rutin, suplementasi TTD/MMS sesuai program pemerintah, serta konseling gizi seimbang kaya protein hewani.',
    tingkatUrgensi: 'Pelayanan ANC Terpadu Rutin',
    statusColor: 'emerald',
  },
};

// ============================================================================
// 2. DAFTAR 15 GEJALA / INDIKATOR KLINIS & BOBOT CBR TERVALIDASI PAKAR (G01–G15)
// ============================================================================
export const MASTER_GEJALA: Gejala[] = [
  {
    kode: 'G01',
    nama: 'Lingkar Lengan Atas (LILA) < 23,5 cm (Indikasi KEK)',
    deskripsi:
      'Indikasi Kurang Energi Kronis (KEK) maternal yang menghambat suplai makronutrien janin.',
    pertanyaan: 'Apakah ukuran Lingkar Lengan Atas (LILA) kurang dari 23,5 cm?',
    bantuan: 'Otomatis terdeteksi dari input angka LILA Buku KIA (pilih 0.5 bila belum diukur).',
    kategori: 'Antropometri Utama',
    bobotCBR: 1.0,
    isAutoDetectable: true,
  },
  {
    kode: 'G02',
    nama: 'Kadar Hemoglobin (Hb) < 10,0 g/dL (Anemia Sedang–Berat)',
    deskripsi:
      'Anemia maternal derajat sedang hingga berat yang berisiko memicu hipoksia uteroplasenta.',
    pertanyaan: 'Apakah kadar Hemoglobin (Hb) darah kurang dari 10,0 g/dL?',
    bantuan: 'Otomatis terdeteksi dari hasil cek lab Hb (pilih Tidak Tahu 0.5 jika belum cek lab).',
    kategori: 'Biokimia Utama',
    bobotCBR: 1.0,
    isAutoDetectable: true,
  },
  {
    kode: 'G03',
    nama: 'Kadar Hemoglobin (Hb) 10,0–10,9 g/dL (Anemia Ringan)',
    deskripsi:
      'Anemia derajat ringan pada kehamilan yang memerlukan peningkatan terapi TTD/MMS.',
    pertanyaan: 'Apakah kadar Hemoglobin (Hb) berada pada rentang 10,0 – 10,9 g/dL?',
    bantuan: 'Otomatis terdeteksi dari hasil cek lab Hb (pilih Tidak Tahu 0.5 jika belum cek lab).',
    kategori: 'Biokimia Sedang',
    bobotCBR: 0.8,
    isAutoDetectable: true,
  },
  {
    kode: 'G04',
    nama: 'Pertambahan BB selama hamil tidak sesuai kurva usia gestasi (Buku KIA)',
    deskripsi:
      'Kenaikan berat badan ibu berada di bawah kurva target pertambahan BB kehamilan Buku KIA.',
    pertanyaan: 'Apakah pertambahan berat badan selama hamil di bawah grafik kurva Buku KIA?',
    bantuan: 'Lihat grafik kenaikan BB di Buku KIA; pilih Ya bila kenaikan BB lambat/tetap.',
    kategori: 'Antropometri Dinamis',
    bobotCBR: 0.9,
  },
  {
    kode: 'G05',
    nama: 'IMT Pra-Hamil Kurus (< 18,5 kg/m²)',
    deskripsi:
      'Indeks Massa Tubuh ibu sebelum hamil berada di bawah 18,5 kg/m² (cadangan gizi awal rendah).',
    pertanyaan: 'Apakah sebelum hamil tubuh Ibu tergolong kurus (IMT Pra-Hamil < 18,5 kg/m²)?',
    bantuan: 'Otomatis dihitung dari Berat Badan Pra-Hamil & Tinggi Badan Ibu.',
    kategori: 'Antropometri Awal',
    bobotCBR: 0.8,
    isAutoDetectable: true,
  },
  {
    kode: 'G06',
    nama: 'Tinggi Badan Ibu < 145 cm (Perawakan Pendek)',
    deskripsi:
      'Perawakan ibu pendek (< 145 cm) yang berkorelasi dengan risiko restriksi pertumbuhan janin.',
    pertanyaan: 'Apakah tinggi badan Ibu kurang dari 145 cm?',
    bantuan: 'Otomatis terdeteksi dari input angka Tinggi Badan Ibu.',
    kategori: 'Konstitusional',
    bobotCBR: 0.7,
    isAutoDetectable: true,
  },
  {
    kode: 'G07',
    nama: 'Riwayat melahirkan bayi BBLR (< 2.500 gram) atau Prematur',
    deskripsi:
      'Riwayat obstetri pernah melahirkan bayi Berat Badan Lahir Rendah (< 2.500 g) atau kurang bulan.',
    pertanyaan: 'Apakah Ibu pernah melahirkan bayi BBLR (< 2.500 gram) atau prematur sebelumnya?',
    bantuan: 'Pilih Tidak bila ini merupakan kehamilan pertama atau bayi sebelumnya lahir ≥ 2.500 g.',
    kategori: 'Riwayat Obstetri',
    bobotCBR: 0.8,
  },
  {
    kode: 'G08',
    nama: 'Hiperemesis Gravidarum (mual muntah berat hingga asupan terganggu)',
    deskripsi:
      'Mual dan muntah hebat terus-menerus hingga mengganggu asupan makan, cairan, dan berat badan.',
    pertanyaan: 'Apakah Ibu mengalami mual muntah berat (Hiperemesis) hingga sulit makan/minum?',
    bantuan: 'Pilih Ya jika muntah berat sampai asupan gizi harian tidak bisa masuk.',
    kategori: 'Klinis Akut',
    bobotCBR: 0.8,
  },
  {
    kode: 'G09',
    nama: 'Usia hamil terlalu muda (< 20 tahun) atau terlalu tua (> 35 tahun)',
    deskripsi:
      'Kehamilan pada usia remaja (< 20 tahun) atau usia lanjut (> 35 tahun).',
    pertanyaan: 'Apakah usia Ibu saat ini kurang dari 20 tahun atau lebih dari 35 tahun?',
    bantuan: 'Otomatis terdeteksi dari input angka Usia Ibu.',
    kategori: 'Demografis',
    bobotCBR: 0.8,
    catatanPakar: 'Revisi Pakar dari 0.6',
    isAutoDetectable: true,
  },
  {
    kode: 'G10',
    nama: 'Jarak kehamilan terlalu dekat (< 2 tahun dari persalinan terakhir)',
    deskripsi:
      'Jarak antar-persalinan kurang dari 2 tahun sehingga cadangan nutrisi ibu belum pulih optimal.',
    pertanyaan: 'Apakah jarak kehamilan ini kurang dari 2 tahun dari persalinan terakhir?',
    bantuan: 'Otomatis terdeteksi dari input jarak kehamilan (pilih Tidak jika kehamilan pertama).',
    kategori: 'Reproduksi',
    bobotCBR: 0.8,
    catatanPakar: 'Revisi Pakar dari 0.6',
    isAutoDetectable: true,
  },
  {
    kode: 'G11',
    nama: 'Kepatuhan TTD/MMS rendah (tidak rutin / tidak sesuai target trimester)',
    deskripsi:
      'Konsumsi suplemen Tablet Tambah Darah (TTD) atau Multiple Micronutrient Supplement (MMS) tidak rutin.',
    pertanyaan: 'Apakah Ibu jarang / tidak rutin meminum Tablet Tambah Darah (TTD/MMS)?',
    bantuan: 'Pilih Ya apabila sering lupa atau tidak rutin minum suplemen sesuai jadwal trimester.',
    kategori: 'Perilaku Gizi',
    bobotCBR: 0.5,
  },
  {
    kode: 'G12',
    nama: 'Penyakit infeksi / komorbid maternal (ISK, malaria, TBC, cacingan, hipertensi)',
    deskripsi:
      'Adanya penyakit infeksi kronis/akut atau komorbid maternal yang menghambat transfer nutrisi plasenta.',
    pertanyaan: 'Apakah Ibu sedang mengalami penyakit infeksi / komorbid (ISK, TBC, malaria, cacingan, dll.)?',
    bantuan: 'Pilih Tidak Tahu (0.5) bila ada keluhan curiga infeksi namun belum diperiksa dokter/lab.',
    kategori: 'Klinis Penyerta',
    bobotCBR: 0.9,
  },
  {
    kode: 'G13',
    nama: 'Paparan asap rokok aktif maupun pasif di dalam rumah',
    deskripsi:
      'Paparan nikotin dan karbon monoksida dari asap rokok yang menurunkan aliran oksigen plasenta.',
    pertanyaan: 'Apakah Ibu terpapar asap rokok (baik perokok aktif maupun asap rokok anggota keluarga di rumah)?',
    bantuan: 'Pilih Ya jika ada anggota keluarga yang sering merokok di dekat Ibu / di dalam rumah.',
    kategori: 'Lingkungan',
    bobotCBR: 0.8,
    catatanPakar: 'Revisi Pakar dari 0.5',
  },
  {
    kode: 'G14',
    nama: 'Hipoalbuminemia / tanda klinis kekurangan asupan protein hewani kronis',
    deskripsi:
      'Rendahnya kadar albumin serum atau pola makan sangat minim protein hewani (telur, ikan, ayam, daging) secara kronis.',
    pertanyaan: 'Apakah terdapat hipoalbuminemia lab atau pola makan sangat kurang protein hewani (ikan/telur/daging)?',
    bantuan: 'Pilih Ya jika hasil lab albumin rendah atau sangat jarang mengonsumsi lauk protein hewani.',
    kategori: 'Biokimia / Asupan',
    bobotCBR: 0.7,
  },
  {
    kode: 'G15',
    nama: 'Kondisi ibu hamil dengan Hipertensi / Pre-Eklamsia',
    deskripsi:
      'Tekanan darah tinggi (≥ 140/90 mmHg) pada kehamilan atau tanda pre-eklamsia yang mengganggu perfusi uteroplasenta.',
    pertanyaan: 'Apakah tekanan darah Ibu tinggi (Hipertensi ≥ 140/90 mmHg) atau didiagnosis Pre-Eklamsia?',
    bantuan: 'Indikator baru catatan pakar klinis; cek catatan tekanan darah di Buku KIA.',
    kategori: 'Klinis Penyerta / Obstetri',
    bobotCBR: 0.5,
    catatanPakar: 'Indikator Baru Hasil Catatan Pakar',
  },
];

// ============================================================================
// 3. ATURAN PRODUKSI (RULE BASE R01–R13) & NILAI CF PAKAR
// ============================================================================
export const MASTER_RULES: ProductionRule[] = [
  {
    kode: 'R01',
    kondisi: 'IF G02 OR G12',
    deskripsi: 'Anemia sedang–berat (Hb < 10,0 g/dL) atau penyakit infeksi/komorbid maternal.',
    target: 'P01',
    cfPakar: 0.95,
  },
  {
    kode: 'R02',
    kondisi: 'IF G01 AND (G03 OR G04 OR G05)',
    deskripsi: 'KEK (LILA < 23,5 cm) disertai anemia ringan, kenaikan BB lambat, atau IMT pra-hamil kurus.',
    target: 'P01',
    cfPakar: 0.95,
  },
  {
    kode: 'R03',
    kondisi: 'IF G01 AND (G06 OR G07 OR G08)',
    deskripsi: 'KEK (LILA < 23,5 cm) disertai TB pendek, riwayat BBLR/prematur, atau hiperemesis.',
    target: 'P01',
    cfPakar: 0.90,
  },
  {
    kode: 'R04',
    kondisi: 'IF G04 AND (G05 OR G07 OR G08)',
    deskripsi: 'Pertambahan BB tidak sesuai kurva disertai IMT kurus, riwayat BBLR, atau hiperemesis.',
    target: 'P01',
    cfPakar: 0.90,
  },
  {
    kode: 'R05',
    kondisi: 'IF G03 AND G07 AND G04',
    deskripsi: 'Kombinasi trias anemia ringan, riwayat BBLR/prematur, dan kenaikan BB tidak sesuai kurva.',
    target: 'P01',
    cfPakar: 0.88,
  },
  {
    kode: 'R06',
    kondisi: 'IF NOT (R01–R05) AND G01 tunggal',
    deskripsi: 'Indikasi KEK murni (LILA < 23,5 cm) tanpa komplikasi mayor R01–R05.',
    target: 'P02',
    cfPakar: 0.85,
  },
  {
    kode: 'R07',
    kondisi: 'IF NOT (R01–R05) AND G03 tunggal',
    deskripsi: 'Anemia ringan (Hb 10,0–10,9 g/dL) tanpa komplikasi mayor R01–R05.',
    target: 'P02',
    cfPakar: 0.85,
  },
  {
    kode: 'R08',
    kondisi: 'IF NOT (R01–R05) AND G04 tunggal',
    deskripsi: 'Pertambahan BB lambat tunggal tanpa komplikasi mayor R01–R05.',
    target: 'P02',
    cfPakar: 0.80,
  },
  {
    kode: 'R09',
    kondisi: 'IF NOT (R01–R05) AND (G05 OR G07 OR G08 tunggal)',
    deskripsi: 'IMT pra-hamil kurus, riwayat BBLR, atau hiperemesis tunggal tanpa komplikasi R01–R05.',
    target: 'P02',
    cfPakar: 0.80,
  },
  {
    kode: 'R10',
    kondisi: 'IF NOT (R01–R09) AND ≥ 2 faktor minor (G06, G09, G10, G11, G13, G14, G15)',
    deskripsi: 'Akumulasi minimal 2 faktor risiko minor konstitusional/demografis/lingkungan.',
    target: 'P02',
    cfPakar: 0.75,
  },
  {
    kode: 'R11',
    kondisi: 'IF NOT (R01–R10) AND hanya 1 faktor minor (G06, G09, G10, G11, G13, G14, G15)',
    deskripsi: 'Hanya terdapat 1 faktor risiko minor tunggal dengan parameter gizi utama normal.',
    target: 'P03',
    cfPakar: 0.70,
  },
  {
    kode: 'R12',
    kondisi: 'IF tidak ada satu pun gejala G01–G15 terpenuhi (semua normal)',
    deskripsi: 'Seluruh parameter antropometri, biokimia darah, dan klinis berada dalam batas normal.',
    target: 'P03',
    cfPakar: 0.95,
  },
  {
    kode: 'R13',
    kondisi: 'IF (RBR = P02/P03 dengan CF < 0.75 & CBR Top-1 = P01) ATAU (CBR Similarity ≥ 80% pada Kasus P01)',
    deskripsi: 'Aturan Eskalasi Hybrid: menaikkan kelas diagnosis ke P01 (CF = 0.80) berdasarkan kemiripan kasus historis risiko tinggi.',
    target: 'P01',
    cfPakar: 0.80,
  },
];

// ============================================================================
// 4. SKALA CERTAINTY FACTOR PENGGUNA (CF_USER) TERVALIDASI
// ============================================================================
export const CF_USER_OPTIONS: CFUserOption[] = [
  {
    label: 'Tidak (CF: 0.0)',
    shortLabel: 'Tidak',
    value: 0.0,
    badge: 'bg-slate-100 text-slate-700',
  },
  {
    label: 'Tidak Tahu / Belum Periksa Lab (CF: 0.5)',
    shortLabel: 'Tidak Tahu / Belum Lab',
    value: 0.5,
    badge: 'bg-amber-50 text-amber-800',
  },
  {
    label: 'Ya / Pasti (CF: 1.0)',
    shortLabel: 'Ya / Pasti',
    value: 1.0,
    badge: 'bg-emerald-50 text-emerald-700',
  },
];

// ============================================================================
// 5. BASIS KASUS AWAL (CASE BASE SEEDER — 15 KASUS TERVALIDASI C01–C15)
// ============================================================================
function makeSeedCase(
  id: string,
  namaKasus: string,
  usiaIbu: number,
  trimester: TrimesterType,
  usiaKehamilan: number,
  lila: number,
  hb: number,
  gejalaIds: string[],
  kelas: DiagnosisCode
): KasusCBR {
  const diag = MASTER_DIAGNOSIS[kelas];
  return {
    id,
    namaKasus,
    usiaIbu,
    trimester,
    usiaKehamilan,
    lila,
    hb,
    gejalaIds,
    kelas,
    kategori: diag.labelLengkap,
    solusi: diag.protokol,
    tingkatUrgensi: diag.tingkatUrgensi,
    isBaseline: true,
    sumber: 'Validasi Pakar Klinis',
  };
}

export const CASE_BASE: KasusCBR[] = [
  makeSeedCase(
    'C01',
    'Ibu Hamil KEK Trimester II dengan Anemia Sedang & Kenaikan BB Lambat',
    24,
    'Trimester II',
    20,
    21.5,
    9.2,
    ['G01', 'G02', 'G04'],
    'P01'
  ),
  makeSeedCase(
    'C02',
    'Ibu Hamil Remaja Trimester III KEK, Anemia Ringan & Perawakan Pendek',
    18,
    'Trimester III',
    30,
    22.0,
    10.4,
    ['G01', 'G03', 'G06', 'G09'],
    'P01'
  ),
  makeSeedCase(
    'C03',
    'Ibu Hamil Usia >35 Tahun dengan Anemia Berat, Riwayat BBLR & Komorbid Infeksi',
    36,
    'Trimester II',
    22,
    24.0,
    8.8,
    ['G02', 'G07', 'G09', 'G12'],
    'P01'
  ),
  makeSeedCase(
    'C04',
    'Ibu Hamil Trimester I KEK dengan IMT Pra-Hamil Kurus & Hiperemesis Gravidarum',
    22,
    'Trimester I',
    10,
    22.3,
    11.2,
    ['G01', 'G05', 'G08'],
    'P01'
  ),
  makeSeedCase(
    'C05',
    'Ibu Hamil Trimester III Trias Anemia Ringan, BB Lambat, Riwayat BBLR & Defisiensi Protein',
    29,
    'Trimester III',
    32,
    23.8,
    10.2,
    ['G03', 'G04', 'G07', 'G14'],
    'P01'
  ),
  makeSeedCase(
    'C06',
    'Ibu Hamil Trimester II KEK Murni Tanpa Komplikasi Anemia',
    25,
    'Trimester II',
    18,
    22.8,
    11.5,
    ['G01'],
    'P02'
  ),
  makeSeedCase(
    'C07',
    'Ibu Hamil Trimester II Anemia Ringan & Kepatuhan TTD Rendah',
    27,
    'Trimester II',
    22,
    24.5,
    10.3,
    ['G03', 'G11'],
    'P02'
  ),
  makeSeedCase(
    'C08',
    'Ibu Hamil Trimester III Pertambahan BB Lambat & Paparan Asap Rokok',
    23,
    'Trimester III',
    29,
    24.0,
    11.4,
    ['G04', 'G13'],
    'P02'
  ),
  makeSeedCase(
    'C09',
    'Ibu Hamil Trimester I IMT Pra-Hamil Kurus & Jarak Kehamilan < 2 Tahun',
    31,
    'Trimester I',
    11,
    23.6,
    11.8,
    ['G05', 'G10'],
    'P02'
  ),
  makeSeedCase(
    'C10',
    'Ibu Hamil Remaja Perawakan Pendek dengan Kepatuhan TTD Rendah',
    19,
    'Trimester II',
    16,
    24.2,
    11.0,
    ['G06', 'G09', 'G11'],
    'P02'
  ),
  makeSeedCase(
    'C11',
    'Ibu Hamil Trimester II Fisiologis Sehat & Status Gizi Normal',
    26,
    'Trimester II',
    20,
    25.0,
    12.1,
    [],
    'P03'
  ),
  makeSeedCase(
    'C12',
    'Ibu Hamil Trimester III Pertumbuhan Optimal Tanpa Faktor Risiko',
    28,
    'Trimester III',
    31,
    26.2,
    11.6,
    [],
    'P03'
  ),
  makeSeedCase(
    'C13',
    'Ibu Hamil Trimester I Gizi Normal dengan Faktor Lingkungan Asap Rokok Tunggal',
    21,
    'Trimester I',
    9,
    24.0,
    12.4,
    ['G13'],
    'P03'
  ),
  makeSeedCase(
    'C14',
    'Ibu Hamil Trimester II Gizi Normal dengan Jarak Kehamilan Dekat Tunggal',
    33,
    'Trimester II',
    21,
    25.5,
    11.5,
    ['G10'],
    'P03'
  ),
  makeSeedCase(
    'C15',
    'Ibu Hamil Trimester III Gizi Normal dengan Ketidakpatuhan TTD Tunggal',
    25,
    'Trimester III',
    30,
    24.8,
    11.9,
    ['G11'],
    'P03'
  ),
];

// ============================================================================
// 6. DATA REKAM MEDIS CONTOH AWAL & DEFAULT FORMULIR SKRINING
// ============================================================================
export const INITIAL_PATIENTS: PatientRecord[] = [
  {
    id: 'PAS-001',
    nama: 'Ny. Siti Rahmawati',
    usia: 24,
    trimester: 'Trimester II',
    usiaKehamilan: 20,
    lila: 21.5,
    hb: 9.2,
    gejalaAktif: ['G01', 'G02', 'G04'],
    activeRules: ['R01', 'R02'],
    kodeDiagnosis: 'P01',
    kategori: MASTER_DIAGNOSIS.P01.labelLengkap,
    cf: '99.8%',
    cbrSimilarity: '100.0%',
    kasusRujukanId: 'C01',
    solusi: MASTER_DIAGNOSIS.P01.protokol,
    tanggal: '2026-10-24',
  },
  {
    id: 'PAS-002',
    nama: 'Ny. Dwi Lestari',
    usia: 27,
    trimester: 'Trimester II',
    usiaKehamilan: 22,
    lila: 24.5,
    hb: 10.3,
    gejalaAktif: ['G03', 'G11'],
    activeRules: ['R07'],
    kodeDiagnosis: 'P02',
    kategori: MASTER_DIAGNOSIS.P02.labelLengkap,
    cf: '85.0%',
    cbrSimilarity: '100.0%',
    kasusRujukanId: 'C07',
    solusi: MASTER_DIAGNOSIS.P02.protokol,
    tanggal: '2026-10-25',
  },
  {
    id: 'PAS-003',
    nama: 'Ny. Fitri Handayani',
    usia: 26,
    trimester: 'Trimester II',
    usiaKehamilan: 20,
    lila: 25.0,
    hb: 12.1,
    gejalaAktif: [],
    activeRules: ['R12'],
    kodeDiagnosis: 'P03',
    kategori: MASTER_DIAGNOSIS.P03.labelLengkap,
    cf: '95.0%',
    cbrSimilarity: '100.0%',
    kasusRujukanId: 'C11',
    solusi: MASTER_DIAGNOSIS.P03.protokol,
    tanggal: '2026-10-27',
  },
  {
    id: 'PAS-004',
    nama: 'Ny. Rina Marlina',
    usia: 36,
    trimester: 'Trimester II',
    usiaKehamilan: 22,
    lila: 24.0,
    hb: 8.8,
    gejalaAktif: ['G02', 'G07', 'G09', 'G12'],
    activeRules: ['R01'],
    kodeDiagnosis: 'P01',
    kategori: MASTER_DIAGNOSIS.P01.labelLengkap,
    cf: '95.0%',
    cbrSimilarity: '100.0%',
    kasusRujukanId: 'C03',
    solusi: MASTER_DIAGNOSIS.P01.protokol,
    tanggal: '2026-10-28',
  },
];

export function getTrimesterFromWeeks(weeks: number): TrimesterType {
  if (weeks <= 13) return 'Trimester I';
  if (weeks <= 27) return 'Trimester II';
  return 'Trimester III';
}

export const DEFAULT_PASIEN: PasienInput = {
  nama: '',
  usia: 26,
  usiaKehamilan: 20,
  beratBadanPraHamil: 50,
  beratBadan: 56,
  tinggiBadan: 155,
  jarakKehamilan: 0,
  lila: 24.5,
  belumUkurLila: false,
  hb: 11.8,
  belumPeriksaHb: false,
  keluhan: '',
};

export const DEFAULT_USER_CF: UserCFMap = {};

export const SAMPLE_DEMO_PASIEN: PasienInput = {
  nama: 'Ny. Ratna Kusuma',
  usia: 24,
  usiaKehamilan: 20,
  beratBadanPraHamil: 41,
  beratBadan: 44,
  tinggiBadan: 152,
  jarakKehamilan: 0,
  lila: 21.5,
  belumUkurLila: false,
  hb: 9.2,
  belumPeriksaHb: false,
  keluhan: 'Mudah lemas, pucat, dan kenaikan berat badan lambat di bawah pita hijau Buku KIA.',
};

export const SAMPLE_DEMO_USER_CF: UserCFMap = {
  G01: 1.0,
  G02: 1.0,
  G04: 1.0,
  G05: 1.0,
};
