'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FlaskConical,
  GitBranch,
  Heart,
  HeartHandshake,
  Layers,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  CF_USER_OPTIONS,
  getTrimesterFromWeeks,
  MASTER_DIAGNOSIS,
} from '@/data/knowledge-base';
import {
  autoDetectCFMapFromPasien,
  calculateHybridInference,
  calculatePrePregnancyBMI,
} from '@/lib/inference';
import { useStunting } from '@/context/StuntingContext';
import { DiagnosisCode, PasienInput } from '@/types/stunting';

const AUTO_DETECTED_CODES = ['G01', 'G02', 'G03', 'G05', 'G06', 'G09', 'G10'];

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
    handleSelectCF,
    handleResetForm,
    handleFillDemoData,
    saveMedicalRecord,
    retainCaseToCBR,
    triggerNotification,
  } = useStunting();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [autoDetect, setAutoDetect] = useState<boolean>(true);
  const [showAutoIndicators, setShowAutoIndicators] = useState<boolean>(true);
  const [showMathDetails, setShowMathDetails] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // State Retain Kasus Baru oleh Admin/Pakar
  const [isRetaining, setIsRetaining] = useState<boolean>(false);
  const [retainedId, setRetainedId] = useState<string | null>(null);
  const [retainKelasOverride, setRetainKelasOverride] = useState<DiagnosisCode | ''>('');

  useEffect(() => {
    if (authReady && !isAuthenticated) {
      triggerNotification(
        'Silakan masuk atau daftar akun terlebih dahulu untuk mengakses Skrining.'
      );
      router.replace('/login?next=/skrining');
    }
  }, [authReady, isAuthenticated, router, triggerNotification]);

  const updatePasienField = useCallback(
    (patch: Partial<PasienInput>) => {
      setRetainedId(null);
      setPasien((prev) => {
        const updated = { ...prev, ...patch };
        if (autoDetect) {
          setUserCF((prevCF) => autoDetectCFMapFromPasien(updated, prevCF));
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
      setUserCF((prevCF) => autoDetectCFMapFromPasien(pasien, prevCF));
      triggerNotification('Deteksi otomatis indikator antropometri & biokimia diaktifkan.');
    }
  };

  const handleProceedToStep2 = () => {
    if (autoDetect) {
      setUserCF((prevCF) => autoDetectCFMapFromPasien(pasien, prevCF));
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProceedToStep3 = () => {
    setStep(3);
    setShowMathDetails(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeGejalaIds = useMemo(
    () => Object.keys(userCF).filter((k) => (userCF[k] ?? 0) > 0).sort(),
    [userCF]
  );

  const inferenceResult = useMemo(
    () =>
      calculateHybridInference(userCF, gejalaList, caseList, {
        lila: pasien.lila,
        hb: pasien.hb,
        belumUkurLila: pasien.belumUkurLila,
        belumPeriksaHb: pasien.belumPeriksaHb,
      }),
    [
      userCF,
      gejalaList,
      caseList,
      pasien.lila,
      pasien.hb,
      pasien.belumUkurLila,
      pasien.belumPeriksaHb,
    ]
  );

  const trimesterLabel = useMemo(
    () => getTrimesterFromWeeks(pasien.usiaKehamilan || 1),
    [pasien.usiaKehamilan]
  );

  const imtPraHamil = useMemo(
    () => calculatePrePregnancyBMI(pasien.beratBadanPraHamil, pasien.tinggiBadan),
    [pasien.beratBadanPraHamil, pasien.tinggiBadan]
  );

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
    if (isSaving) return;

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

  const handleRetainFromScreening = async () => {
    if (!isStaff || isRetaining || retainedId) return;
    setIsRetaining(true);
    try {
      const targetKelas: DiagnosisCode = retainKelasOverride || inferenceResult.finalKode;
      const diag = MASTER_DIAGNOSIS[targetKelas];
      const newCase = await retainCaseToCBR({
        namaKasus: `${pasien.nama.trim() || 'Ibu Hamil'} (${trimesterLabel} - ${diag.nama})`,
        usiaIbu: pasien.usia,
        trimester: trimesterLabel,
        usiaKehamilan: pasien.usiaKehamilan,
        lila: pasien.lila,
        hb: pasien.hb,
        gejalaIds: activeGejalaIds,
        kelas: targetKelas,
        solusi: diag.protokol,
      });
      setRetainedId(newCase.id);
      triggerNotification(
        `Kasus berhasil di-Retain ke Basis Kasus CBR dengan kode ${newCase.id} (${newCase.kelas})!`
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal melakukan Retain kasus.';
      triggerNotification(msg);
    } finally {
      setIsRetaining(false);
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
            Metode Hybrid RBR-CF &amp; CBR Tervalidasi Pakar
          </span>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
            Skrining Deteksi Dini Risiko Stunting Ibu Hamil
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Berdasarkan 15 indikator klinis (`G01–G15`), 13 aturan produksi (`R01–R13`), dan basis
            kasus tervalidasi (`C01–C15+`).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isStaff && (
            <button
              type="button"
              onClick={() => {
                handleFillDemoData();
                setRetainedId(null);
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
              setRetainedId(null);
              setStep(1);
            }}
            className="h-10 px-3.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center space-x-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reset Form</span>
          </button>
        </div>
      </div>

      {/* Stepper Visual 3 Langkah */}
      <div
        aria-label="Tahapan Skrining"
        className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-xs grid grid-cols-3 gap-2 print:hidden"
      >
        {[
          { num: 1 as const, title: '1. Data Antropometri & Lab', desc: 'LILA, Hb, IMT, Usia, Jarak' },
          { num: 2 as const, title: '2. Indikator Klinis (G01–G15)', desc: 'Ya (1.0) / Tidak Tahu (0.5) / Tidak (0.0)' },
          { num: 3 as const, title: '3. Transparansi & Protokol', desc: 'Rule CF, Top-3 CBR & R13' },
        ].map((item) => {
          const isActive = step === item.num;
          const isDone = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num >= 2 && autoDetect) {
                  setUserCF((prev) => autoDetectCFMapFromPasien(pasien, prev));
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
                {isDone ? <Check className="w-4 h-4" /> : item.num}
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
        {/* Kolom Kiri: Langkah Input & Rincian Transparansi */}
        <div className="lg:col-span-7 space-y-5 print:hidden">
          {/* ========================================================== */}
          {/* LANGKAH 1: DATA ANTROPOMETRI, BIOKIMIA, USIA, IMT, JARAK */}
          {/* ========================================================== */}
          {step === 1 && (
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-emerald-600" />
                    <span>Langkah 1: Parameter Antropometri &amp; Biokimia</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Mendeteksi otomatis `G01` (LILA), `G02/G03` (Hb), `G05` (IMT), `G06` (TB),
                    `G09` (Usia), dan `G10` (Jarak Hamil).
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoDetect}
                    onChange={handleToggleAutoDetect}
                    className="rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Auto-Deteksi Indikator</span>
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

                {/* Usia Ibu -> G09 */}
                <div>
                  <label htmlFor="input-usia" className="block text-slate-700 font-bold mb-1">
                    Usia Ibu (Tahun) <span className="text-slate-400 font-normal">[G09]</span>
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
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {pasien.usia < 20 || pasien.usia > 35
                      ? '⚠ G09 Aktif: Usia berisiko (< 20 atau > 35 th)'
                      : '✓ Usia reproduksi optimal (20–35 th)'}
                  </span>
                </div>

                {/* Usia Kehamilan -> Trimester */}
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
                    Fase Kehamilan: {trimesterLabel}
                  </span>
                </div>

                {/* LILA -> G01 */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="input-lila" className="block text-slate-800 font-bold">
                      LILA (cm) <span className="text-slate-400 font-normal">[G01]</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-amber-800 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(pasien.belumUkurLila)}
                        onChange={(e) => updatePasienField({ belumUkurLila: e.target.checked })}
                        className="rounded border-slate-300 text-amber-600"
                      />
                      <span>Belum Ukur (CF 0.5)</span>
                    </label>
                  </div>
                  <input
                    id="input-lila"
                    type="number"
                    step="0.1"
                    min={10}
                    max={50}
                    disabled={Boolean(pasien.belumUkurLila)}
                    value={pasien.lila}
                    onChange={(e) => updatePasienField({ lila: Number(e.target.value) })}
                    className={`w-full h-11 px-3.5 rounded-xl border font-bold disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                      pasien.belumUkurLila
                        ? 'border-amber-300 bg-amber-50/50 text-amber-900'
                        : pasien.lila < 23.5
                        ? 'border-rose-400 bg-rose-50 text-rose-900'
                        : 'border-emerald-300 bg-white text-slate-900'
                    }`}
                  />
                  <p
                    className={`text-[11px] font-semibold ${
                      pasien.belumUkurLila
                        ? 'text-amber-700'
                        : pasien.lila < 23.5
                        ? 'text-rose-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {pasien.belumUkurLila
                      ? '• G01 = 0.5 (Tidak Tahu / Belum Diukur)'
                      : pasien.lila < 23.5
                      ? '⚠ G01 Aktif (1.0): LILA < 23,5 cm — Indikasi KEK'
                      : '✓ Normal (≥ 23,5 cm)'}
                  </p>
                </div>

                {/* Hb Darah -> G02 (<10.0) & G03 (10.0-10.9) */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="input-hb" className="block text-slate-800 font-bold">
                      Hb Darah (g/dL) <span className="text-slate-400 font-normal">[G02/G03]</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-amber-800 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(pasien.belumPeriksaHb)}
                        onChange={(e) => updatePasienField({ belumPeriksaHb: e.target.checked })}
                        className="rounded border-slate-300 text-amber-600"
                      />
                      <span>Belum Cek Lab (0.5)</span>
                    </label>
                  </div>
                  <input
                    id="input-hb"
                    type="number"
                    step="0.1"
                    min={3}
                    max={20}
                    disabled={Boolean(pasien.belumPeriksaHb)}
                    value={pasien.hb}
                    onChange={(e) => updatePasienField({ hb: Number(e.target.value) })}
                    className={`w-full h-11 px-3.5 rounded-xl border font-bold disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                      pasien.belumPeriksaHb
                        ? 'border-amber-300 bg-amber-50/50 text-amber-900'
                        : pasien.hb < 10.0
                        ? 'border-rose-400 bg-rose-50 text-rose-900'
                        : pasien.hb < 11.0
                        ? 'border-amber-400 bg-amber-50 text-amber-900'
                        : 'border-emerald-300 bg-white text-slate-900'
                    }`}
                  />
                  <p
                    className={`text-[11px] font-semibold ${
                      pasien.belumPeriksaHb
                        ? 'text-amber-700'
                        : pasien.hb < 10.0
                        ? 'text-rose-700'
                        : pasien.hb < 11.0
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {pasien.belumPeriksaHb
                      ? '• G03 = 0.5 (Belum Periksa Lab Hb)'
                      : pasien.hb < 10.0
                      ? '⚠ G02 Aktif (1.0): Hb < 10,0 g/dL (Anemia Sedang–Berat)'
                      : pasien.hb < 11.0
                      ? '⚠ G03 Aktif (1.0): Hb 10,0–10,9 g/dL (Anemia Ringan)'
                      : '✓ Normal (≥ 11,0 g/dL)'}
                  </p>
                </div>

                {/* Tinggi Badan -> G06 */}
                <div>
                  <label htmlFor="input-tb" className="block text-slate-700 font-bold mb-1">
                    Tinggi Badan Ibu (cm) <span className="text-slate-400 font-normal">[G06]</span>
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
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {pasien.tinggiBadan < 145
                      ? '⚠ G06 Aktif (1.0): Perawakan Pendek (< 145 cm)'
                      : '✓ Tinggi badan normal (≥ 145 cm)'}
                  </span>
                </div>

                {/* Berat Badan Pra-Hamil -> IMT Pra-Hamil -> G05 */}
                <div>
                  <label htmlFor="input-bb-pra" className="block text-slate-700 font-bold mb-1">
                    BB Pra-Hamil (kg) <span className="text-slate-400 font-normal">[IMT → G05]</span>
                  </label>
                  <input
                    id="input-bb-pra"
                    type="number"
                    step="0.1"
                    min={25}
                    max={180}
                    value={pasien.beratBadanPraHamil}
                    onChange={(e) =>
                      updatePasienField({ beratBadanPraHamil: Number(e.target.value) })
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {imtPraHamil !== null && (
                    <span
                      className={`mt-1.5 inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                        imtPraHamil < 18.5
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {imtPraHamil < 18.5
                        ? `⚠ G05 Aktif: IMT Pra-Hamil ${imtPraHamil} (< 18,5 Kurus)`
                        : `✓ IMT Pra-Hamil ${imtPraHamil} kg/m² (Normal)`}
                    </span>
                  )}
                </div>

                {/* Berat Badan Saat Ini */}
                <div>
                  <label htmlFor="input-bb" className="block text-slate-700 font-bold mb-1">
                    BB Saat Ini (kg)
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
                  <span className="mt-1.5 inline-block text-[11px] text-slate-500">
                    Selisih BB selama hamil:{' '}
                    <strong>
                      {(pasien.beratBadan - pasien.beratBadanPraHamil >= 0 ? '+' : '') +
                        (pasien.beratBadan - pasien.beratBadanPraHamil).toFixed(1)}{' '}
                      kg
                    </strong>
                  </span>
                </div>

                {/* Jarak Kehamilan -> G10 */}
                <div>
                  <label htmlFor="input-jarak" className="block text-slate-700 font-bold mb-1">
                    Jarak dari Persalinan Terakhir{' '}
                    <span className="text-slate-400 font-normal">[G10]</span>
                  </label>
                  <select
                    id="input-jarak"
                    value={
                      pasien.jarakKehamilan === 0
                        ? '0'
                        : pasien.jarakKehamilan < 2
                        ? '1'
                        : '3'
                    }
                    onChange={(e) => updatePasienField({ jarakKehamilan: Number(e.target.value) })}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="0">Kehamilan Pertama (Primigravida)</option>
                    <option value="3">≥ 2 Tahun dari persalinan terakhir (Aman)</option>
                    <option value="1">&lt; 2 Tahun dari persalinan terakhir (Terlalu Dekat)</option>
                  </select>
                  <span
                    className={`mt-1.5 inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                      pasien.jarakKehamilan > 0 && pasien.jarakKehamilan < 2
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {pasien.jarakKehamilan > 0 && pasien.jarakKehamilan < 2
                      ? '⚠ G10 Aktif (1.0): Jarak kehamilan < 2 tahun'
                      : '✓ Tidak berisiko jarak kehamilan'}
                  </span>
                </div>

                {/* Catatan Keluhan */}
                <div className="sm:col-span-2">
                  <label htmlFor="input-keluhan" className="block text-slate-700 font-bold mb-1">
                    Catatan Klinis / Keluhan Tambahan (Opsional)
                  </label>
                  <input
                    id="input-keluhan"
                    type="text"
                    placeholder="Contoh: Mual pagi hari, pusing, atau riwayat tekanan darah"
                    value={pasien.keluhan}
                    onChange={(e) => updatePasienField({ keluhan: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  {autoDetectedActiveCount} indikator risiko fisik terdeteksi dari angka di atas.
                </span>
                <button
                  type="button"
                  onClick={handleProceedToStep2}
                  className="h-11 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                >
                  <span>Lanjut ke Indikator Klinis (G01–G15)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* LANGKAH 2: 15 INDIKATOR KLINIS (SKALA CF: 1.0 / 0.5 / 0.0) */}
          {/* ========================================================== */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-emerald-950">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">
                      Skala Keyakinan Pengguna (`CF_user`) Tervalidasi:
                    </span>
                    <span className="text-emerald-800">
                      <strong>Ya / Pasti = 1.0</strong> •{' '}
                      <strong>Tidak Tahu / Belum Periksa Lab = 0.5</strong> •{' '}
                      <strong>Tidak = 0.0</strong>
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAutoIndicators(!showAutoIndicators)}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline shrink-0 cursor-pointer self-start sm:self-center"
                >
                  {showAutoIndicators
                    ? 'Sembunyikan 7 Indikator Otomatis'
                    : 'Tampilkan Semua 15 Indikator'}
                </button>
              </div>

              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-emerald-600" />
                      <span>Indikator Klinis, Obstetri &amp; Lingkungan</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Jawab 8 indikator klinis berikut (serta tinjau 7 indikator antropometri/lab di
                      bawahnya).
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
                    {activeGejalaIds.length} / 15 Aktif
                  </span>
                </div>

                {/* 8 Indikator Klinis / Riwayat / Lingkungan */}
                <div className="divide-y divide-slate-100">
                  {manualQuestions.map((g) => {
                    const currentVal = Number(userCF[g.kode] ?? 0);
                    return (
                      <div key={g.kode} className="py-4 first:pt-1 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-[11px] font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                                {g.kode}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                {g.kategori}
                              </span>
                              {isStaff && (
                                <span className="text-[11px] font-mono font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                                  Bobot CBR: {g.bobotCBR}
                                </span>
                              )}
                            </div>
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900 pt-0.5">
                              {g.pertanyaan}
                            </h3>
                            <p className="text-xs text-slate-500">{g.bantuan}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {CF_USER_OPTIONS.map((opt) => {
                            const selected = currentVal === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => {
                                  setRetainedId(null);
                                  handleSelectCF(g.kode, opt.value);
                                }}
                                className={`min-h-10 py-2 px-3 rounded-xl border text-left sm:text-center transition-all cursor-pointer flex sm:flex-col items-center justify-between sm:justify-center gap-1 ${
                                  selected
                                    ? opt.value === 1.0
                                      ? 'border-emerald-600 bg-emerald-600 text-white font-bold shadow-xs'
                                      : opt.value === 0.5
                                      ? 'border-amber-500 bg-amber-500 text-white font-bold shadow-xs'
                                      : 'border-slate-700 bg-slate-800 text-white font-bold shadow-xs'
                                    : 'border-slate-200 bg-slate-50/80 text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <span className="text-xs leading-tight">{opt.shortLabel}</span>
                                <span
                                  className={`text-[10px] font-mono ${
                                    selected ? 'text-white/85' : 'text-slate-400'
                                  }`}
                                >
                                  CF = {opt.value.toFixed(1)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 7 Indikator Otomatis dari Langkah 1 (Dapat Diubah Manual) */}
                {showAutoIndicators && (
                  <div className="pt-4 border-t-2 border-dashed border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        Indikator Antropometri, Biokimia &amp; Demografis (Terhubung Langkah 1)
                      </span>
                      <span className="text-[11px] text-emerald-700 font-semibold">
                        Dapat disesuaikan manual
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {autoQuestions.map((g) => {
                        const currentVal = Number(userCF[g.kode] ?? 0);
                        return (
                          <div key={g.kode} className="py-3.5 space-y-2.5">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-200 px-2 py-0.5 rounded-md">
                                  {g.kode}
                                </span>
                                <span className="text-xs sm:text-sm font-bold text-slate-800">
                                  {g.nama}
                                </span>
                                {isStaff && (
                                  <span className="text-[11px] font-mono text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                                    Bobot: {g.bobotCBR}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {CF_USER_OPTIONS.map((opt) => {
                                const selected = currentVal === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                      setRetainedId(null);
                                      handleSelectCF(g.kode, opt.value);
                                    }}
                                    className={`min-h-10 py-1.5 px-3 rounded-xl border text-left sm:text-center transition-all cursor-pointer flex sm:flex-col items-center justify-between sm:justify-center ${
                                      selected
                                        ? opt.value === 1.0
                                          ? 'border-emerald-600 bg-emerald-600 text-white font-bold'
                                          : opt.value === 0.5
                                          ? 'border-amber-500 bg-amber-500 text-white font-bold'
                                          : 'border-slate-700 bg-slate-800 text-white font-bold'
                                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                    }`}
                                  >
                                    <span className="text-xs">{opt.shortLabel}</span>
                                    <span
                                      className={`text-[10px] font-mono ${
                                        selected ? 'text-white/85' : 'text-slate-400'
                                      }`}
                                    >
                                      CF = {opt.value.toFixed(1)}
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
                    <span>Lihat Rincian Perhitungan &amp; Protokol</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* LANGKAH 3: TRANSPARANSI PENUH RBR-CF, TOP-3 CBR & R13 */}
          {/* ========================================================== */}
          {step === 3 && (
            <div className="space-y-5">
              {/* 1. Rincian Aturan Produksi (RBR) & CF_combine */}
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                      <GitBranch className="w-5 h-5 text-indigo-600" />
                      <span>1. Transparansi Rule-Based Reasoning (RBR &amp; CF)</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Evaluasi aturan produksi hierarkis (`R01–R12`) dengan operator `AND = min` dan
                      `OR = max`.
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200">
                    RBR: {inferenceResult.rbrKode} ({inferenceResult.rbrCFPercent}%)
                  </span>
                </div>

                <div className="space-y-2.5">
                  {inferenceResult.targetRulesFired.map((r) => (
                    <div
                      key={r.kode}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded">
                          {r.kode} → {r.target}
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          CF_rule = {r.cfPremis} × {r.cfPakar} ={' '}
                          <span className="text-indigo-700">{r.cfRule}</span>
                        </span>
                      </div>
                      <div className="font-semibold text-slate-800">{r.kondisi}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        Premis: {r.detailPremis}
                      </div>
                    </div>
                  ))}
                </div>

                {inferenceResult.combinationSteps.length > 1 && (
                  <div className="p-3.5 rounded-xl bg-slate-900 text-slate-200 font-mono text-xs space-y-1.5">
                    <div className="text-emerald-400 font-bold">
                      Kombinasi CF Paralel — CF_combine(CF1, CF2) = CF1 + CF2 × (1 - CF1):
                    </div>
                    {inferenceResult.combinationSteps.map((st) => (
                      <div key={st.step} className="text-[11px] text-slate-300">
                        Langkah {st.step} ({st.ruleKode}): {st.expr} ={' '}
                        <span className="text-emerald-400 font-bold">{st.res}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Top-3 Kasus Paling Mirip dari CBR (Weighted Nearest Neighbor) */}
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                      <Layers className="w-5 h-5 text-emerald-600" />
                      <span>2. Top-3 Kasus Paling Mirip dari Basis Kasus (CBR)</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Weighted Nearest Neighbor pada 15 indikator (Total Bobot ∑w ={' '}
                      {inferenceResult.totalBobotCBR}).
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {inferenceResult.top3Cases.map((c, idx) => (
                    <div
                      key={c.id}
                      className={`p-4 rounded-xl border text-xs space-y-2 ${
                        idx === 0
                          ? 'bg-emerald-50/50 border-emerald-300'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                            #{idx + 1}
                          </span>
                          <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                            {c.id}
                          </span>
                          <span
                            className={`font-bold px-2.5 py-0.5 rounded-full text-[11px] ${
                              c.kelas === 'P01'
                                ? 'bg-rose-100 text-rose-800'
                                : c.kelas === 'P02'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {c.kategori}
                          </span>
                        </div>
                        <span className="font-mono text-sm font-black text-emerald-700">
                          Similarity: {c.similarityPercent}%
                        </span>
                      </div>

                      <div className="font-bold text-slate-900">{c.namaKasus}</div>
                      <div className="text-slate-600">
                        Profil: Usia {c.usiaIbu} th • {c.trimester} • LILA {c.lila} cm • Hb {c.hb}{' '}
                        g/dL • Bobot cocok: {c.matchedWeight} / {c.totalWeight}
                      </div>

                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full"
                          style={{ width: `${Math.min(100, c.similarityPercent)}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {c.gejalaIds.length === 0 ? (
                          <span className="text-[11px] text-emerald-700 font-medium">
                            Tidak ada gejala abnormal (Normal)
                          </span>
                        ) : (
                          c.gejalaIds.map((gid) => (
                            <span
                              key={gid}
                              className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                                activeGejalaIds.includes(gid)
                                  ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                                  : 'bg-white text-slate-600 border-slate-200'
                              }`}
                            >
                              {gid}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Fitur Retain Kasus Baru (Khusus Admin / Petugas KIA / Pakar) */}
              {isStaff && (
                <div className="bg-white p-5 rounded-2xl border border-indigo-200 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        Siklus CBR: Tahap Retain (Admin / Pakar)
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 mt-1">
                        Simpan Kasus Terverifikasi Ini ke Basis Kasus CBR
                      </h3>
                      <p className="text-xs text-slate-500">
                        Menambahkan kasus pasien saat ini sebagai rujukan baru (`C16+`) di database
                        MongoDB untuk memperkaya perhitungan CBR berikutnya.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                    <select
                      aria-label="Verifikasi kelas diagnosis sebelum Retain"
                      value={retainKelasOverride || inferenceResult.finalKode}
                      onChange={(e) => setRetainKelasOverride(e.target.value as DiagnosisCode)}
                      className="h-10 px-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="P01">Verifikasi Kelas: P01 — Risiko Tinggi</option>
                      <option value="P02">Verifikasi Kelas: P02 — Risiko Sedang</option>
                      <option value="P03">Verifikasi Kelas: P03 — Risiko Rendah / Normal</option>
                    </select>

                    <button
                      type="button"
                      disabled={isRetaining || Boolean(retainedId)}
                      onClick={handleRetainFromScreening}
                      className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      {isRetaining ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : retainedId ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <BookmarkPlus className="w-4 h-4" />
                      )}
                      <span>
                        {isRetaining
                          ? 'Menyimpan Kasus...'
                          : retainedId
                          ? `Tersimpan di Basis Kasus (${retainedId})`
                          : '+ Retain ke Basis Kasus CBR'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Kembali ke Indikator</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  <span>Cetak Laporan Diagnosis</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================== */}
        {/* KOLOM KANAN: RINGKASAN DIAGNOSIS, R13, TOP-3 & PROTOKOL */}
        {/* ========================================================== */}
        <div className="lg:col-span-5 print:col-span-12 space-y-5">
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm lg:sticky lg:top-20 print:border-0 print:shadow-none space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <span>Kesimpulan Diagnosis Hybrid</span>
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                RBR-CF + CBR
              </span>
            </div>

            {/* Peringatan / Status Eskalasi Hybrid (R13) */}
            {inferenceResult.escalation.triggered ? (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-950 text-rose-100 border border-rose-700 text-xs space-y-1"
              >
                <div className="flex items-center gap-1.5 font-black text-rose-300 uppercase tracking-wider text-[11px]">
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Peringatan Eskalasi Hybrid (Aturan R13 Aktif)</span>
                </div>
                <p className="leading-relaxed text-rose-100/95">
                  {inferenceResult.escalation.reason}
                </p>
              </div>
            ) : (
              <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-600">Status Eskalasi Hybrid (R13):</span>
                <span className="font-bold text-emerald-700">Tidak Aktif (RBR Konsisten)</span>
              </div>
            )}

            {/* Banner Kategori Risiko Akhir (P01 / P02 / P03) */}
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
                  {inferenceResult.finalDiagnosis.tingkatUrgensi}
                </span>
                <h3 className="text-base sm:text-lg font-black leading-tight">
                  {inferenceResult.finalKategori}
                </h3>
                <p className="text-xs opacity-85 mt-1">
                  Pasien: <strong>{pasien.nama || 'Ibu Hamil'}</strong> ({trimesterLabel} • LILA{' '}
                  {pasien.belumUkurLila ? 'Belum Ukur' : `${pasien.lila} cm`} • Hb{' '}
                  {pasien.belumPeriksaHb ? 'Belum Lab' : `${pasien.hb} g/dL`})
                </p>
              </div>
            </div>

            {/* Skor Keyakinan CF & Kemiripan CBR */}
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-slate-50 border border-slate-200/70 p-3.5 rounded-xl">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Keyakinan Akhir (CF)
                </span>
                <span className="text-2xl font-black text-indigo-700 block mt-0.5">
                  {inferenceResult.finalCFPercent}%
                </span>
                <div className="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-full rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${Math.min(100, inferenceResult.finalCFPercent)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Aturan: {inferenceResult.targetRulesFired.map((r) => r.kode).join(', ')}
                  {inferenceResult.escalation.triggered ? ' + R13' : ''}
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-200/70 p-3.5 rounded-xl">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Kemiripan CBR Top-1
                </span>
                <span className="text-2xl font-black text-emerald-700 block mt-0.5">
                  {inferenceResult.cbrSimilarityPercent}%
                </span>
                <div className="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${Math.min(100, inferenceResult.cbrSimilarityPercent)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Kasus {inferenceResult.mostSimilarCase.id} ({inferenceResult.mostSimilarCase.kelas})
                </span>
              </div>
            </div>

            {/* Protokol Tindak Lanjut Klinis Tervalidasi */}
            <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200 space-y-2">
              <div className="flex items-center space-x-2 text-emerald-950 font-bold text-xs sm:text-sm">
                <HeartHandshake className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Protokol Tindak Lanjut Klinis:</span>
              </div>
              <p className="text-slate-700 leading-relaxed text-xs sm:text-sm">
                {inferenceResult.protokolTindakLanjut}
              </p>
              <p className="text-[11px] text-slate-500 pt-1 border-t border-emerald-200/60">
                <strong>Kriteria {inferenceResult.finalKode}:</strong>{' '}
                {inferenceResult.finalDiagnosis.kriteria}
              </p>
            </div>

            {/* Ringkasan Top-3 CBR di Sidebar */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="font-bold text-slate-800 flex items-center justify-between">
                <span>Top-3 Kasus Terdekat (CBR):</span>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="text-[11px] text-emerald-700 hover:underline cursor-pointer print:hidden"
                >
                  Lihat Detail →
                </button>
              </div>
              {inferenceResult.top3Cases.map((c, i) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between py-1 border-b last:border-b-0 border-slate-200/70"
                >
                  <div className="truncate pr-2">
                    <span className="font-mono font-bold text-slate-800">
                      #{i + 1} {c.id}
                    </span>{' '}
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        c.kelas === 'P01'
                          ? 'bg-rose-100 text-rose-800'
                          : c.kelas === 'P02'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {c.kelas}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-emerald-700 shrink-0">
                    {c.similarityPercent}%
                  </span>
                </div>
              ))}
            </div>

            {/* Tombol Simpan Rekam Medis */}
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

            {/* Accordion Rumus Cepat */}
            <button
              type="button"
              onClick={() => setShowMathDetails(!showMathDetails)}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center justify-center space-x-1 py-1 cursor-pointer print:hidden"
            >
              <span>
                {showMathDetails ? 'Sembunyikan' : 'Tampilkan'} Log Perhitungan RBR-CF &amp; CBR
              </span>
              {showMathDetails ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showMathDetails && (
              <div className="bg-slate-900 text-slate-200 p-4 rounded-xl text-[11px] font-mono space-y-2.5 overflow-x-auto">
                <div className="text-emerald-400 font-bold border-b border-slate-800 pb-1 flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5" />
                  <span>1. Rule-Based Reasoning (CF)</span>
                </div>
                {inferenceResult.targetRulesFired.map((r) => (
                  <div key={r.kode} className="text-[10px] text-slate-300">
                    <div>
                      <span className="text-indigo-300 font-bold">{r.kode}</span>: {r.detailPremis}
                    </div>
                    <div>
                      CF_rule = {r.cfPremis} × {r.cfPakar} ={' '}
                      <span className="text-white font-bold">{r.cfRule}</span>
                    </div>
                  </div>
                ))}
                {inferenceResult.combinationSteps.length > 1 && (
                  <div className="pt-1 border-t border-slate-800 text-[10px] text-slate-400">
                    {inferenceResult.combinationSteps.map((st) => (
                      <div key={st.step}>
                        Combine {st.step}: {st.expr} ={' '}
                        <span className="text-emerald-400">{st.res}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="text-emerald-400 font-bold border-b border-slate-800 pb-1 pt-1.5 flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5" />
                  <span>2. Similarity CBR &amp; Eskalasi R13</span>
                </div>
                <div className="text-[10px] text-slate-300 space-y-0.5">
                  <div>
                    Top-1 ({inferenceResult.mostSimilarCase.id}):{' '}
                    {inferenceResult.mostSimilarCase.matchedWeight} /{' '}
                    {inferenceResult.totalBobotCBR} ={' '}
                    <span className="text-emerald-400 font-bold">
                      {inferenceResult.cbrSimilarityPercent}%
                    </span>
                  </div>
                  <div>
                    R13 Eskalasi:{' '}
                    <span
                      className={
                        inferenceResult.escalation.triggered ? 'text-rose-400 font-bold' : 'text-slate-400'
                      }
                    >
                      {inferenceResult.escalation.triggered
                        ? `AKTIF (${inferenceResult.rbrKode} -> P01, CF 80%)`
                        : 'TIDAK AKTIF'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
