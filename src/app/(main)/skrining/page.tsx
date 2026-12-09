'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FlaskConical,
  Heart,
  HeartHandshake,
  Info,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Sparkles,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { calculateHybridInference } from '@/lib/inference';
import { useStunting } from '@/context/StuntingContext';
import { PasienInput, UserCFMap } from '@/types/stunting';

// Pertanyaan ramah pengguna sehari-hari agar Ibu Hamil tidak bingung membaca istilah klinis
const FRIENDLY_QUESTIONS: Record<
  string,
  {
    pertanyaan: string;
    bantuan: string;
    isAutoFromNumbers?: boolean;
  }
> = {
  G01: {
    pertanyaan: 'Lingkar Lengan Atas (LiLA) kurang dari 23,5 cm',
    bantuan: 'Menandakan risiko Kurang Energi Kronis (KEK). Otomatis terdeteksi dari angka LiLA.',
    isAutoFromNumbers: true,
  },
  G02: {
    pertanyaan: 'Kadar Hb darah sangat rendah (kurang dari 9 g/dL)',
    bantuan: 'Anemia kehamilan sedang hingga berat. Otomatis terdeteksi dari angka Hb.',
    isAutoFromNumbers: true,
  },
  G03: {
    pertanyaan: 'Kadar Hb darah agak rendah (9 sampai 10,9 g/dL)',
    bantuan: 'Anemia kehamilan ringan. Otomatis terdeteksi dari angka Hb.',
    isAutoFromNumbers: true,
  },
  G04: {
    pertanyaan: 'Tinggi badan Ibu kurang dari 145 cm',
    bantuan: 'Otomatis terdeteksi dari angka tinggi badan Ibu.',
    isAutoFromNumbers: true,
  },
  G05: {
    pertanyaan: 'Apakah berat badan Ibu sulit naik / di bawah grafik Buku KIA?',
    bantuan: 'Cek grafik KMS Ibu Hamil di Buku KIA, apakah berada di bawah pita hijau.',
  },
  G06: {
    pertanyaan: 'Apakah sebelum hamil tubuh Ibu tergolong sangat kurus (IMT < 18,5)?',
    bantuan: 'Pilih "Ya" jika berat badan sebelum hamil terasa jauh di bawah ideal.',
  },
  G07: {
    pertanyaan: 'Apakah pernah melahirkan bayi berat rendah (< 2,5 kg) atau prematur?',
    bantuan: 'Jika ini kehamilan pertama, pilih "Tidak".',
  },
  G08: {
    pertanyaan: 'Usia Ibu di bawah 20 tahun atau di atas 35 tahun',
    bantuan: 'Otomatis terdeteksi dari angka usia Ibu.',
    isAutoFromNumbers: true,
  },
  G09: {
    pertanyaan: 'Apakah jarak dengan kehamilan sebelumnya kurang dari 2 tahun?',
    bantuan: 'Jika ini kehamilan pertama atau jarak ≥ 2 tahun, pilih "Tidak".',
  },
  G10: {
    pertanyaan: 'Apakah Ibu mengalami mual & muntah berat hingga sulit makan/minum?',
    bantuan: 'Muntah terus-menerus (hiperemesis) yang mengganggu masuknya gizi harian.',
  },
  G11: {
    pertanyaan: 'Apakah Ibu sering lupa / jarang minum Tablet Tambah Darah (TTD)?',
    bantuan: 'Pilih "Ya" jika tidak rutin meminum TTD setiap hari sesuai anjuran bidan.',
  },
  G12: {
    pertanyaan: 'Ukuran LiLA normal (≥ 23,5 cm) dan Hb darah normal (≥ 11 g/dL)',
    bantuan: 'Kondisi gizi & darah ideal. Otomatis aktif jika angka LiLA dan Hb normal.',
    isAutoFromNumbers: true,
  },
  G13: {
    pertanyaan: 'Apakah kenaikan berat badan Ibu rutin & sesuai pita hijau Buku KIA?',
    bantuan: 'Pilih "Ya" jika timbangan berat badan naik teratur setiap kontrol bulanan.',
  },
};

const QUICK_CF_CHOICES = [
  { shortLabel: 'Tidak', subLabel: 'CF 0.0', value: 0.0 },
  { shortLabel: 'Ragu', subLabel: 'CF 0.2', value: 0.2 },
  { shortLabel: 'Cukup Yakin', subLabel: 'CF 0.4', value: 0.4 },
  { shortLabel: 'Yakin', subLabel: 'CF 0.6', value: 0.6 },
  { shortLabel: 'Sangat Yakin', subLabel: 'CF 0.8', value: 0.8 },
  { shortLabel: 'Ya, Pasti', subLabel: 'CF 1.0', value: 1.0 },
];

const AUTO_DETECTED_CODES = ['G01', 'G02', 'G03', 'G04', 'G08', 'G12'];

function applyNumbersToCF(p: PasienInput, prevCF: UserCFMap): UserCFMap {
  const next: UserCFMap = { ...prevCF };

  // Reset kode objektif terlebih dahulu agar tidak pernah bentrok
  AUTO_DETECTED_CODES.forEach((code) => {
    delete next[code];
  });

  const hasValidLila = p.lila > 0;
  const hasValidHb = p.hb > 0;

  if (hasValidLila && p.lila < 23.5) {
    next.G01 = 1.0;
  }

  if (hasValidHb && p.hb < 9.0) {
    next.G02 = 1.0;
  } else if (hasValidHb && p.hb < 11.0) {
    next.G03 = 1.0;
  }

  if (hasValidLila && hasValidHb && p.lila >= 23.5 && p.hb >= 11.0) {
    next.G12 = 1.0;
  }

  if (p.tinggiBadan > 0 && p.tinggiBadan < 145) {
    next.G04 = 1.0;
  }

  if (p.usia > 0 && (p.usia < 20 || p.usia > 35)) {
    next.G08 = 1.0;
  }

  return next;
}

export default function SkriningPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    isStaff,
    authReady,
    pasien,
    setPasien,
    userCF,
    setUserCF,
    gejalaList,
    caseList,
    handleResetForm,
    handleFillDemoData,
    saveMedicalRecord,
    triggerNotification,
  } = useStunting();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [autoDetect, setAutoDetect] = useState<boolean>(true);
  const [showAutoIndicators, setShowAutoIndicators] = useState<boolean>(false);
  const [showMathDetails, setShowMathDetails] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (authReady && !isAuthenticated) {
      triggerNotification(
        'Silakan masuk atau daftar akun terlebih dahulu untuk mengakses Skrining.'
      );
      router.replace('/login?next=/skrining');
    }
  }, [authReady, isAuthenticated, router, triggerNotification]);

  // Update Pasien + otomatis sinkronkan indikator fisik G01, G02, G03, G04, G08, G12
  const updatePasienField = useCallback(
    (patch: Partial<PasienInput>) => {
      setPasien((prev) => {
        const updated = { ...prev, ...patch };
        if (autoDetect) {
          setUserCF((prevCF) => applyNumbersToCF(updated, prevCF));
        }
        return updated;
      });
    },
    [autoDetect, setPasien, setUserCF]
  );

  const handleToggleAutoDetect = () => {
    const nextVal = !autoDetect;
    setAutoDetect(nextVal);
    if (nextVal) {
      setUserCF((prevCF) => applyNumbersToCF(pasien, prevCF));
      triggerNotification('Deteksi otomatis dari angka Buku KIA diaktifkan.');
    }
  };

  // Pilihan gejala dengan pencegahan kontradiksi otomatis (misal G05 vs G13, G01 vs G12)
  const handleSmartSelectCF = useCallback(
    (kode: string, val: number) => {
      setUserCF((prev) => {
        const updated = { ...prev };
        if (val === 0) {
          delete updated[kode];
        } else {
          updated[kode] = val;
          // Cegah gejala yang saling berlawanan aktif bersamaan
          if (kode === 'G05') delete updated.G13;
          if (kode === 'G13') delete updated.G05;
          if (kode === 'G12') {
            delete updated.G01;
            delete updated.G02;
            delete updated.G03;
          }
          if (kode === 'G01' || kode === 'G02' || kode === 'G03') {
            delete updated.G12;
          }
          if (kode === 'G02') delete updated.G03;
          if (kode === 'G03') delete updated.G02;
        }
        return updated;
      });
    },
    [setUserCF]
  );

  const handleProceedToStep2 = () => {
    if (autoDetect) {
      setUserCF((prevCF) => applyNumbersToCF(pasien, prevCF));
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProceedToStep3 = () => {
    setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeGejalaIds = useMemo(() => Object.keys(userCF), [userCF]);
  const inferenceResult = useMemo(
    () => calculateHybridInference(userCF, gejalaList, caseList),
    [userCF, gejalaList, caseList]
  );

  // Kalkulasi bantu otomatis (Trimester & IMT) agar pengguna tidak perlu menghitung manual
  const trimesterLabel = useMemo(() => {
    if (!pasien.usiaKehamilan || pasien.usiaKehamilan <= 0) return 'Belum diisi';
    if (pasien.usiaKehamilan <= 13) return 'Trimester 1 (Awal)';
    if (pasien.usiaKehamilan <= 27) return 'Trimester 2 (Tengah)';
    return 'Trimester 3 (Akhir)';
  }, [pasien.usiaKehamilan]);

  const imtInfo = useMemo(() => {
    if (!pasien.beratBadan || !pasien.tinggiBadan || pasien.tinggiBadan < 80) return null;
    const meter = pasien.tinggiBadan / 100;
    const imt = pasien.beratBadan / (meter * meter);
    const val = imt.toFixed(1);
    if (imt < 18.5) return { val, label: 'Kurus (< 18,5)', color: 'text-amber-700 bg-amber-50' };
    if (imt <= 24.9)
      return { val, label: 'Ideal (18,5–24,9)', color: 'text-emerald-700 bg-emerald-50' };
    return { val, label: 'Berlebih (≥ 25)', color: 'text-blue-700 bg-blue-50' };
  }, [pasien.beratBadan, pasien.tinggiBadan]);

  const manualQuestions = useMemo(
    () => gejalaList.filter((g) => !AUTO_DETECTED_CODES.includes(g.kode)),
    [gejalaList]
  );

  const autoQuestions = useMemo(
    () => gejalaList.filter((g) => AUTO_DETECTED_CODES.includes(g.kode)),
    [gejalaList]
  );

  const autoDetectedActiveCount = useMemo(
    () => AUTO_DETECTED_CODES.filter((k) => (userCF[k] ?? 0) > 0).length,
    [userCF]
  );

  const handleSaveToMedicalRecord = async () => {
    if (!inferenceResult || isSaving) return;

    if (!isAuthenticated) {
      triggerNotification(
        'Silakan masuk atau daftar akun terlebih dahulu untuk menyimpan hasil skrining.'
      );
      router.push('/login?next=/skrining');
      return;
    }

    setIsSaving(true);
    try {
      const newRecord = await saveMedicalRecord(inferenceResult);
      triggerNotification(
        `Rekam medis ${newRecord.id} (${newRecord.nama}) berhasil disimpan.`
      );
      router.push('/dashboard');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal menyimpan rekam medis.';
      triggerNotification(msg);
    } finally {
      setIsSaving(false);
    }
  };

  if (!authReady || !isAuthenticated) {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm text-center max-w-sm w-full space-y-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            {!authReady ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Lock className="w-6 h-6" />
            )}
          </div>
          <h2 className="text-sm font-bold text-slate-900">
            {!authReady ? 'Memverifikasi Sesi Keamanan...' : 'Layanan Khusus Pengguna Terdaftar'}
          </h2>
          <p className="text-xs text-slate-500">
            Formulir skrining ibu hamil hanya dapat diakses setelah Anda masuk ke akun resmi.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-6">
      {/* Header & Tombol Bantu Cepat */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
          <span className="text-[11px] uppercase font-bold tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
            Skrining Panduan Cerdas
          </span>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
            Cek Risiko Stunting Kehamilan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Isi angka dari Buku KIA Anda — sistem otomatis menerjemahkan ukuran medis tanpa perlu
            menghitung manual.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isStaff && (
            <button
              type="button"
              onClick={() => {
                handleFillDemoData();
                setStep(2);
              }}
              className="h-10 px-3.5 rounded-xl border border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100 text-xs font-bold flex items-center space-x-1.5 cursor-pointer transition-colors"
            >
              <FlaskConical className="w-4 h-4 text-emerald-600" />
              <span>Isi Contoh Kasus</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              handleResetForm();
              setStep(1);
            }}
            className="h-10 px-3.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center space-x-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Ulangi Kosong</span>
          </button>
        </div>
      </div>

      {/* Stepper Visual 3 Langkah Jelas */}
      <div
        aria-label="Tahapan Skrining"
        className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-xs grid grid-cols-3 gap-2 print:hidden"
      >
        {[
          { num: 1 as const, title: 'Data Buku KIA', desc: 'Ukuran fisik & Hb' },
          { num: 2 as const, title: 'Kondisi Harian', desc: '7 pertanyaan singkat' },
          { num: 3 as const, title: 'Hasil & Solusi', desc: 'Saran gizi & simpan' },
        ].map((item) => {
          const isActive = step === item.num;
          const isDone = step > item.num || (item.num === 3 && inferenceResult !== null && step === 3);
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num === 2 && autoDetect) {
                  setUserCF((prev) => applyNumbersToCF(pasien, prev));
                }
                setStep(item.num);
              }}
              className={`p-2.5 sm:p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                isActive
                  ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                  : isDone
                  ? 'border-emerald-200 bg-emerald-50/30 hover:bg-emerald-50/60'
                  : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70'
              }`}
            >
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : isDone
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {step > item.num ? <Check className="w-4 h-4" /> : item.num}
              </div>
              <div className="min-w-0">
                <span
                  className={`text-xs sm:text-sm font-bold block truncate ${
                    isActive ? 'text-emerald-950' : 'text-slate-800'
                  }`}
                >
                  {item.title}
                </span>
                <span className="text-[11px] text-slate-500 hidden sm:block truncate">
                  {item.desc}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Langkah Aktif (Step 1, Step 2, atau Step 3 Fokus Cetak) */}
        <div className="lg:col-span-7 space-y-5 print:hidden">
          {/* ========================================== */}
          {/* LANGKAH 1: DATA UKURAN TUBUH & BUKU KIA */}
          {/* ========================================== */}
          {step === 1 && (
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-emerald-600" />
                    <span>Langkah 1: Masukkan Catatan Buku KIA</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Salin angka pemeriksaan terakhir dari bidan atau Puskesmas.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoDetect}
                    onChange={handleToggleAutoDetect}
                    className="rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Deteksi Gejala Otomatis</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="sm:col-span-2">
                  <label htmlFor="input-nama" className="block text-slate-700 font-bold mb-1">
                    Nama Lengkap Ibu Hamil
                  </label>
                  <input
                    id="input-nama"
                    type="text"
                    placeholder="Contoh: Ny. Siti Rahmawati"
                    value={pasien.nama}
                    onChange={(e) => updatePasienField({ nama: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Usia Ibu */}
                <div>
                  <label htmlFor="input-usia" className="block text-slate-700 font-bold mb-1">
                    Usia Ibu (Tahun)
                  </label>
                  <input
                    id="input-usia"
                    type="number"
                    min={12}
                    max={60}
                    value={pasien.usia}
                    onChange={(e) => updatePasienField({ usia: Number(e.target.value) })}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span
                    className={`mt-1.5 inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                      pasien.usia < 20 || pasien.usia > 35
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {pasien.usia < 20 || pasien.usia > 35
                      ? '⚠ Usia perlu pemantauan ekstra (<20 / >35 th)'
                      : '✓ Usia reproduksi sehat (20–35 th)'}
                  </span>
                </div>

                {/* Usia Kehamilan */}
                <div>
                  <label htmlFor="input-gestasi" className="block text-slate-700 font-bold mb-1">
                    Usia Kehamilan (Minggu)
                  </label>
                  <input
                    id="input-gestasi"
                    type="number"
                    min={1}
                    max={44}
                    value={pasien.usiaKehamilan}
                    onChange={(e) => updatePasienField({ usiaKehamilan: Number(e.target.value) })}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="mt-1.5 inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    Fase: {trimesterLabel}
                  </span>
                </div>

                {/* LiLA */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="input-lila" className="block text-slate-800 font-bold">
                      Lingkar Lengan Atas / LiLA (cm)
                    </label>
                    <span className="text-[11px] text-slate-500">Normal ≥ 23,5</span>
                  </div>
                  <input
                    id="input-lila"
                    type="number"
                    step="0.1"
                    min={10}
                    max={50}
                    value={pasien.lila}
                    onChange={(e) => updatePasienField({ lila: Number(e.target.value) })}
                    className={`w-full h-11 px-3.5 rounded-xl border font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                      pasien.lila < 23.5
                        ? 'border-rose-400 bg-rose-50 text-rose-900'
                        : 'border-emerald-300 bg-white text-slate-900'
                    }`}
                  />
                  <p
                    className={`text-[11px] font-semibold ${
                      pasien.lila < 23.5 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {pasien.lila < 23.5
                      ? '⚠ Di bawah 23,5 cm — Indikasi Kurang Energi Kronis (KEK)'
                      : '✓ Normal (≥ 23,5 cm) — Cadangan energi lengan baik'}
                  </p>
                </div>

                {/* Hb Darah */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="input-hb" className="block text-slate-800 font-bold">
                      Kadar Hb Darah (g/dL)
                    </label>
                    <span className="text-[11px] text-slate-500">Normal ≥ 11,0</span>
                  </div>
                  <input
                    id="input-hb"
                    type="number"
                    step="0.1"
                    min={3}
                    max={20}
                    value={pasien.hb}
                    onChange={(e) => updatePasienField({ hb: Number(e.target.value) })}
                    className={`w-full h-11 px-3.5 rounded-xl border font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                      pasien.hb < 9.0
                        ? 'border-rose-400 bg-rose-50 text-rose-900'
                        : pasien.hb < 11.0
                        ? 'border-amber-400 bg-amber-50 text-amber-900'
                        : 'border-emerald-300 bg-white text-slate-900'
                    }`}
                  />
                  <p
                    className={`text-[11px] font-semibold ${
                      pasien.hb < 9.0
                        ? 'text-rose-700'
                        : pasien.hb < 11.0
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {pasien.hb < 9.0
                      ? '⚠ Anemia Sedang–Berat (< 9 g/dL)'
                      : pasien.hb < 11.0
                      ? '⚠ Anemia Ringan (9 – 10,9 g/dL)'
                      : '✓ Normal (≥ 11 g/dL) — Kadar hemoglobin optimal'}
                  </p>
                </div>

                {/* Tinggi Badan */}
                <div>
                  <label htmlFor="input-tb" className="block text-slate-700 font-bold mb-1">
                    Tinggi Badan (cm)
                  </label>
                  <input
                    id="input-tb"
                    type="number"
                    min={100}
                    max={210}
                    value={pasien.tinggiBadan}
                    onChange={(e) => updatePasienField({ tinggiBadan: Number(e.target.value) })}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span
                    className={`mt-1.5 inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                      pasien.tinggiBadan < 145
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {pasien.tinggiBadan < 145
                      ? '⚠ Tinggi < 145 cm (perlu perhatian panggul/nutrisi)'
                      : '✓ Tinggi badan ideal (≥ 145 cm)'}
                  </span>
                </div>

                {/* Berat Badan + Kalkulator IMT Otomatis */}
                <div>
                  <label htmlFor="input-bb" className="block text-slate-700 font-bold mb-1">
                    Berat Badan Saat Ini (kg)
                  </label>
                  <input
                    id="input-bb"
                    type="number"
                    step="0.1"
                    min={25}
                    max={180}
                    value={pasien.beratBadan}
                    onChange={(e) => updatePasienField({ beratBadan: Number(e.target.value) })}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {imtInfo && (
                    <span
                      className={`mt-1.5 inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md ${imtInfo.color}`}
                    >
                      IMT Otomatis: {imtInfo.val} kg/m² ({imtInfo.label})
                    </span>
                  )}
                </div>

                {/* Catatan Keluhan Singkat */}
                <div className="sm:col-span-2">
                  <label htmlFor="input-keluhan" className="block text-slate-700 font-bold mb-1">
                    Keluhan Tambahan (Opsional)
                  </label>
                  <input
                    id="input-keluhan"
                    type="text"
                    placeholder="Contoh: Mudah lemas atau mual di pagi hari (boleh dikosongkan)"
                    value={pasien.keluhan}
                    onChange={(e) => updatePasienField({ keluhan: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  {autoDetect
                    ? 'Indikator fisik & lab akan terisi otomatis di langkah berikutnya.'
                    : 'Mode pengisian manual aktif.'}
                </span>
                <button
                  type="button"
                  onClick={handleProceedToStep2}
                  className="h-11 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                >
                  <span>Lanjut ke Kondisi Harian</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* LANGKAH 2: PERTANYAAN KONDISI SEHARI-HARI */}
          {/* ========================================== */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Info Banner Gejala yang Sudah Terdeteksi Otomatis */}
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-emerald-950">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">
                      {autoDetectedActiveCount} Indikator Fisik Terdeteksi Otomatis dari Langkah 1
                    </span>
                    <span className="text-emerald-800">
                      Anda tinggal menjawab <strong>{manualQuestions.length} pertanyaan singkat</strong>{' '}
                      mengenai kondisi harian di bawah ini.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAutoIndicators(!showAutoIndicators)}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline shrink-0 cursor-pointer self-start sm:self-center"
                >
                  {showAutoIndicators ? 'Sembunyikan Indikator Fisik' : 'Lihat / Ubah Manual'}
                </button>
              </div>

              {/* Daftar Pertanyaan Kondisi & Riwayat Harian (Bahasa Manusiawi) */}
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-emerald-600" />
                      <span>Langkah 2: Kondisi &amp; Kebiasaan Kehamilan</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Klik jawaban yang paling sesuai (cukup pilih <strong>Tidak</strong> atau{' '}
                      <strong>Ya, Pasti</strong> bila yakin).
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
                    {activeGejalaIds.length} Aktif
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {manualQuestions.map((g) => {
                    const currentVal = userCF[g.kode] || 0;
                    const friendly = FRIENDLY_QUESTIONS[g.kode];
                    return (
                      <div key={g.kode} className="py-4 first:pt-1 last:pb-1 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-[11px] font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                                {g.kode}
                              </span>
                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                                {friendly?.pertanyaan || g.nama}
                              </h3>
                            </div>
                            <p className="text-xs text-slate-500">
                              {friendly?.bantuan || g.deskripsi}
                            </p>
                          </div>
                          {isStaff && (
                            <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded shrink-0">
                              CF Pakar: {g.cfPakar}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
                          {QUICK_CF_CHOICES.map((opt) => {
                            const selected = currentVal === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleSmartSelectCF(g.kode, opt.value)}
                                className={`min-h-10 py-1.5 px-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                                  selected
                                    ? opt.value === 0
                                      ? 'border-slate-700 bg-slate-800 text-white font-bold shadow-xs'
                                      : 'border-emerald-600 bg-emerald-600 text-white font-bold shadow-xs'
                                    : 'border-slate-200 bg-slate-50/80 text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <span className="text-xs leading-tight">{opt.shortLabel}</span>
                                <span
                                  className={`text-[10px] ${
                                    selected ? 'text-white/80' : 'text-slate-400'
                                  }`}
                                >
                                  {opt.subLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Panel Opsional: Indikator Fisik Otomatis (G01, G02, G03, G04, G08, G12) */}
                {showAutoIndicators && (
                  <div className="pt-4 border-t-2 border-dashed border-slate-200 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                      <Info className="w-4 h-4 text-emerald-600" />
                      <span>Indikator Fisik &amp; Lab (Terhubung dengan Langkah 1)</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {autoQuestions.map((g) => {
                        const currentVal = userCF[g.kode] || 0;
                        const friendly = FRIENDLY_QUESTIONS[g.kode];
                        return (
                          <div key={g.kode} className="py-3 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-200 px-2 py-0.5 rounded">
                                    {g.kode}
                                  </span>
                                  <span className="text-xs sm:text-sm font-bold text-slate-800">
                                    {friendly?.pertanyaan || g.nama}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {friendly?.bantuan || g.deskripsi}
                                </p>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
                              {QUICK_CF_CHOICES.map((opt) => {
                                const selected = currentVal === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => handleSmartSelectCF(g.kode, opt.value)}
                                    className={`min-h-10 py-1.5 px-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                                      selected
                                        ? opt.value === 0
                                          ? 'border-slate-700 bg-slate-800 text-white font-bold'
                                          : 'border-emerald-600 bg-emerald-600 text-white font-bold'
                                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                    }`}
                                  >
                                    <span className="text-xs">{opt.shortLabel}</span>
                                    <span
                                      className={`text-[10px] ${
                                        selected ? 'text-white/80' : 'text-slate-400'
                                      }`}
                                    >
                                      {opt.subLabel}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="h-11 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleProceedToStep3}
                    className="h-11 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                  >
                    <span>Lihat Hasil &amp; Saran Gizi</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* LANGKAH 3: RINGKASAN DATA INPUT & NAVIGASI */}
          {/* ========================================== */}
          {step === 3 && (
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Ringkasan Pemeriksaan Ibu Hamil</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  Ubah Data Input
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-500 block">Nama Ibu</span>
                  <span className="font-bold text-slate-900 text-sm">
                    {pasien.nama || 'Belum diisi'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-500 block">Usia &amp; Kehamilan</span>
                  <span className="font-bold text-slate-900 text-sm">
                    {pasien.usia} th • {pasien.usiaKehamilan} minggu
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-500 block">LiLA &amp; Hb</span>
                  <span className="font-bold text-slate-900 text-sm">
                    {pasien.lila} cm • {pasien.hb} g/dL
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 block">
                  Indikator Gejala yang Terpilih ({activeGejalaIds.length}):
                </span>
                {activeGejalaIds.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">
                    Belum ada gejala yang dipilih. Silakan kembali ke Langkah 2 untuk memilih minimal
                    satu kondisi.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {activeGejalaIds.map((gid) => {
                      const gObj = gejalaList.find((x) => x.kode === gid);
                      return (
                        <span
                          key={gid}
                          className="text-xs bg-emerald-50 text-emerald-900 border border-emerald-200 px-2.5 py-1 rounded-lg font-medium"
                        >
                          <strong>{gid}:</strong> {gObj?.nama || gid} (CF {userCF[gid]})
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-10 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Ubah Jawaban Gejala</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-10 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  <span>Cetak Kartu Hasil</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Kolom Kanan: Panel Hasil Real-Time & Kartu Cetak */}
        <div className="lg:col-span-5 print:col-span-12 space-y-5">
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm lg:sticky lg:top-20 print:border-0 print:shadow-none">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <span>Hasil Analisis Pakar</span>
              </h2>
              {inferenceResult && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  Live Preview
                </span>
              )}
            </div>

            {!inferenceResult ? (
              <div className="py-10 px-4 text-center space-y-3">
                <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Stethoscope className="w-7 h-7" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">Siap Menganalisis Kondisi Ibu</h3>
                <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                  Lengkapi ukuran Buku KIA di Langkah 1 lalu klik{' '}
                  <strong>Lanjut ke Kondisi Harian</strong> untuk melihat hasil deteksi otomatis di
                  sini.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Banner Hasil Risiko */}
                <div
                  className={`p-4 rounded-2xl border flex items-start space-x-3.5 relative overflow-hidden ${
                    inferenceResult.statusColor === 'rose'
                      ? 'bg-rose-50 border-rose-200 text-rose-950'
                      : inferenceResult.statusColor === 'amber'
                      ? 'bg-amber-50 border-amber-200 text-amber-950'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  }`}
                >
                  <div className="shrink-0 mt-0.5">
                    {inferenceResult.statusColor === 'rose' && (
                      <div className="relative">
                        <ShieldAlert className="w-7 h-7 text-rose-600 animate-pulse" />
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping"></span>
                      </div>
                    )}
                    {inferenceResult.statusColor === 'amber' && (
                      <AlertTriangle className="w-7 h-7 text-amber-600" />
                    )}
                    {inferenceResult.statusColor === 'emerald' && (
                      <div className="relative">
                        <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                        <Heart className="w-3 h-3 text-rose-400 fill-rose-400 absolute -top-1 -right-1 animate-ping" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full inline-block mb-1 ${
                        inferenceResult.statusColor === 'rose'
                          ? 'bg-rose-200/80 text-rose-900'
                          : inferenceResult.statusColor === 'amber'
                          ? 'bg-amber-200/80 text-amber-900'
                          : 'bg-emerald-200/80 text-emerald-900'
                      }`}
                    >
                      {inferenceResult.statusColor === 'rose'
                        ? 'Perlu Tindakan Segera'
                        : inferenceResult.statusColor === 'amber'
                        ? 'Perlu Pemantauan Gizi'
                        : 'Kondisi Kehamilan Baik'}
                    </span>
                    <h3 className="text-base sm:text-lg font-black leading-tight">
                      {inferenceResult.finalKategori}
                    </h3>
                    <p className="text-xs opacity-85 mt-1">
                      Pasien: <strong>{pasien.nama || 'Ibu Hamil'}</strong> ({pasien.usiaKehamilan}{' '}
                      minggu • LiLA {pasien.lila} cm • Hb {pasien.hb} g/dL)
                    </p>
                  </div>
                </div>

                {/* Skor Dual Algoritma */}
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-slate-50 border border-slate-200/70 p-3.5 rounded-xl">
                    <span className="text-[11px] font-semibold text-slate-500 block">
                      Tingkat Keyakinan (CF)
                    </span>
                    <span className="text-2xl font-black text-indigo-700 block mt-0.5">
                      {inferenceResult.finalCFPercent}%
                    </span>
                    <div className="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${Math.min(100, inferenceResult.finalCFPercent)}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/70 p-3.5 rounded-xl">
                    <span className="text-[11px] font-semibold text-slate-500 block">
                      Kemiripan Kasus (CBR)
                    </span>
                    <span className="text-2xl font-black text-emerald-700 block mt-0.5">
                      {inferenceResult.cbrSimilarityPercent}%
                    </span>
                    <div className="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${Math.min(100, Number(inferenceResult.cbrSimilarityPercent))}%`,
                        }}
                      ></div>
                    </div>
                  </div>
                </div>

                {/* Rekomendasi Solusi & Intervensi Gizi (Ditaruh paling menonjol agar langsung terbaca) */}
                <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200 space-y-2">
                  <div className="flex items-center space-x-2 text-emerald-950 font-bold text-xs sm:text-sm">
                    <HeartHandshake className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>Saran Tindakan &amp; Gizi Ibu Hamil:</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed text-xs sm:text-sm">
                    {inferenceResult.mostSimilarCase.solusi}
                  </p>
                  <div className="pt-1.5 text-[11px] text-emerald-800 font-medium flex items-center justify-between border-t border-emerald-200/60">
                    <span>Rujukan CBR: {inferenceResult.mostSimilarCase.id}</span>
                    <span>Urgensi: {inferenceResult.mostSimilarCase.tingkatUrgensi}</span>
                  </div>
                </div>

                {/* Tombol Utama Simpan Rekam Medis */}
                <div className="space-y-2 print:hidden">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleSaveToMedicalRecord}
                    className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center justify-center space-x-2 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                    <span>
                      {isSaving
                        ? 'Menyimpan...'
                        : isStaff
                        ? 'Simpan ke Rekam Medis Pasien'
                        : 'Simpan Hasil Pemeriksaan Saya'}
                    </span>
                  </button>
                </div>

                {/* Toggle Accordion Perhitungan Matematis (Khusus Petugas KIA / Pakar) */}
                {isStaff && (
                  <button
                    type="button"
                    onClick={() => setShowMathDetails(!showMathDetails)}
                    className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center justify-center space-x-1 py-1.5 cursor-pointer print:hidden"
                  >
                    <span>
                      {showMathDetails ? 'Sembunyikan' : 'Lihat'} Rincian Rumus Matematis (CBR &amp;
                      CF)
                    </span>
                    {showMathDetails ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                )}

                {isStaff && showMathDetails && (
                  <div className="bg-slate-900 text-slate-200 p-4 rounded-xl text-[11px] font-mono space-y-3 overflow-x-auto">
                    <div className="text-emerald-400 font-bold border-b border-slate-800 pb-1 flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5" />
                      <span>1. Kalkulasi Certainty Factor (CF)</span>
                    </div>
                    {inferenceResult.cfCalculations.map((c) => (
                      <div key={c.kode} className="flex justify-between text-slate-400">
                        <span>
                          {c.kode} ({c.cfUser} × {c.cfPakar})
                        </span>
                        <span className="text-white font-semibold">{c.cfHE}</span>
                      </div>
                    ))}
                    <div className="pt-1 text-slate-300">
                      <div className="text-slate-400 text-[10px]">Kombinasi Sekuensial:</div>
                      {inferenceResult.combinationSteps.map((st) => (
                        <div key={st.step} className="text-[10px] text-slate-400">
                          Langkah {st.step}: {st.expr} ={' '}
                          <span className="text-emerald-400">{st.res}</span>
                        </div>
                      ))}
                    </div>

                    <div className="text-emerald-400 font-bold border-b border-slate-800 pb-1 pt-2 flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5" />
                      <span>2. Kalkulasi Similarity CBR</span>
                    </div>
                    <div className="text-slate-400 text-[10px]">
                      <div>Rumus: ∑(w_i * sim_i) / ∑(w_i)</div>
                      <div>
                        Kasus Terdekat:{' '}
                        <span className="text-white">
                          {inferenceResult.mostSimilarCase.namaKasus}
                        </span>
                      </div>
                      <div>
                        Total Bobot Terpenuhi:{' '}
                        <span className="text-white">
                          {inferenceResult.mostSimilarCase.matchedWeight.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        Skor Kemiripan Kasus:{' '}
                        <span className="text-emerald-400">
                          {inferenceResult.cbrSimilarityPercent}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
