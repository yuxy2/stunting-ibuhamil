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
  CheckSquare,
  ClipboardCheck,
  FileText,
  FlaskConical,
  HeartHandshake,
  Layers,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Square,
  Stethoscope,
  UserCheck,
  Utensils,
} from 'lucide-react';
import DecisionTreeDiagram from '@/components/DecisionTreeDiagram';
import HelpTooltip from '@/components/HelpTooltip';
import ViewModeToggle from '@/components/ViewModeToggle';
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
import { DiagnosisCode, Gejala, PasienInput } from '@/types/stunting';

type WizardStep = 1 | 2 | 3 | 4 | 5;

const WIZARD_STEPS: { num: WizardStep; shortTitle: string; fullTitle: string }[] = [
  { num: 1, shortTitle: 'Data & Tubuh', fullTitle: '1. Data Dasar & Ukuran Tubuh' },
  { num: 2, shortTitle: 'Buku Pink & Hb', fullTitle: '2. Catatan Buku Pink & Cek Darah' },
  { num: 3, shortTitle: 'Riwayat & Fisik', fullTitle: '3. Riwayat Kehamilan & Fisik' },
  { num: 4, shortTitle: 'Makan & Lingkungan', fullTitle: '4. Kebiasaan Makan & Lingkungan' },
  { num: 5, shortTitle: 'Hasil & Saran', fullTitle: 'Hasil Pemeriksaan & Checklist' },
];

export default function SkriningPage() {
  const router = useRouter();
  const {
    viewMode,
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

  const [step, setStep] = useState<WizardStep>(1);
  const [checkedActions, setCheckedActions] = useState<Record<number, boolean>>({});
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // State Retain (khusus Mode Bidan / Nakes / Admin)
  const [isRetaining, setIsRetaining] = useState<boolean>(false);
  const [retainedId, setRetainedId] = useState<string | null>(null);
  const [retainKelasOverride, setRetainKelasOverride] = useState<DiagnosisCode | ''>('');

  useEffect(() => {
    if (authReady && !isAuthenticated) {
      triggerNotification(
        'Silakan masuk atau daftar akun terlebih dahulu untuk mengakses Pemeriksaan.'
      );
      router.replace('/login?next=/skrining');
    }
  }, [authReady, isAuthenticated, router, triggerNotification]);

  const isAwam = viewMode === 'awam';

  const gejalaMap = useMemo(() => {
    const map: Record<string, Gejala> = {};
    gejalaList.forEach((g) => {
      map[g.kode] = g;
    });
    return map;
  }, [gejalaList]);

  const updatePasienField = useCallback(
    (patch: Partial<PasienInput>) => {
      setRetainedId(null);
      setPasien((prev) => {
        const updated = { ...prev, ...patch };
        setUserCF((prevCF) => autoDetectCFMapFromPasien(updated, prevCF));
        return updated;
      });
    },
    [setPasien, setUserCF]
  );

  const goToStep = (target: WizardStep) => {
    setUserCF((prevCF) => autoDetectCFMapFromPasien(pasien, prevCF));
    setStep(target);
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

  const progressPercent = useMemo(() => {
    if (step === 5) return 100;
    return step * 25;
  }, [step]);

  const handleToggleChecklist = (idx: number) => {
    setCheckedActions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleSaveToMedicalRecord = async () => {
    if (isSaving) return;
    if (!isAuthenticated) {
      triggerNotification('Silakan login terlebih dahulu untuk menyimpan hasil pemeriksaan.');
      router.push('/login?next=/skrining');
      return;
    }

    setIsSaving(true);
    try {
      const newRecord = await saveMedicalRecord(inferenceResult);
      triggerNotification(`Ringkasan pemeriksaan ${newRecord.id} berhasil disimpan!`);
      router.push('/dashboard');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal menyimpan hasil pemeriksaan.';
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

  const renderCFQuestionCard = (kode: string, customNote?: string) => {
    const g = gejalaMap[kode];
    if (!g) return null;
    const currentVal = Number(userCF[kode] ?? 0);

    return (
      <div
        key={kode}
        className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-3"
      >
        <div className="space-y-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
              {!isAwam && (
                <span className="font-mono text-[11px] font-bold text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded-md mr-2">
                  {g.kode}
                </span>
              )}
              <span>{isAwam ? g.pertanyaan_awam : g.nama}</span>
              <HelpTooltip info={g.bantuan_info} />
            </h3>
            {!isAwam && (
              <span className="font-mono text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded shrink-0">
                w = {g.bobotCBR}
              </span>
            )}
          </div>
          {customNote && <p className="text-xs text-slate-500">{customNote}</p>}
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
                  handleSelectCF(kode, opt.value);
                }}
                className={`min-h-11 py-2 px-3 rounded-xl border text-left sm:text-center transition-all cursor-pointer flex sm:flex-col items-center justify-between sm:justify-center gap-1 ${
                  selected
                    ? opt.value === 1.0
                      ? 'border-emerald-600 bg-emerald-600 text-white font-bold shadow-xs'
                      : opt.value === 0.5
                      ? 'border-amber-500 bg-amber-500 text-white font-bold shadow-xs'
                      : 'border-slate-700 bg-slate-800 text-white font-bold shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="text-xs leading-tight">{opt.shortLabel}</span>
                {!isAwam && (
                  <span
                    className={`text-[10px] font-mono ${
                      selected ? 'text-white/85' : 'text-slate-400'
                    }`}
                  >
                    CF = {opt.value.toFixed(1)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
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
            Formulir pemeriksaan kehamilan hanya dapat diakses setelah Anda masuk ke akun resmi.
          </p>
        </div>
      </main>
    );
  }

  const finalStatusColor = inferenceResult.statusColor;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-5">
      {/* Header + Toggle Mode Tampilan Ganda */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase font-bold tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              {isAwam
                ? 'Pemeriksaan Gizi Kehamilan Ramah Ibu'
                : 'Mode Bidan / Nakes • Mesin Hybrid RBR-CF & CBR'}
            </span>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
              {isAwam
                ? 'Cek Kesehatan Kehamilan & Cegah Stunting Sejak Dini'
                : 'Formulir Deteksi Risiko Stunting Ibu Hamil (G01–G15)'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {isAwam
                ? 'Cukup jawab 4 langkah singkat sesuai catatan Buku Pink (Buku KIA) Ibu. Hasilnya langsung disertai panduan praktis untuk kontrol ke bidan.'
                : 'Deteksi otomatis antropometri & biokimia, evaluasi R01–R13, Weighted Nearest Neighbor CBR, serta transparansi nilai CF.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isStaff && (
              <button
                type="button"
                onClick={() => {
                  handleFillDemoData();
                  setRetainedId(null);
                  setStep(5);
                }}
                className="h-10 px-3.5 rounded-xl border border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100 text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 text-emerald-600" />
                <span>Contoh Kasus</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                handleResetForm();
                setRetainedId(null);
                setCheckedActions({});
                setStep(1);
              }}
              className="h-10 px-3.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center space-x-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Mulai Ulang</span>
            </button>
          </div>
        </div>

        {/* Pemilih Mode Tampilan Ganda */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-xs font-semibold text-slate-600">
            Pilih Tampilan Bahasa &amp; Detail:
          </span>
          <ViewModeToggle />
        </div>
      </div>

      {/* Progress Bar & 4-Step Wizard Navigation */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 print:hidden">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800">
            {step <= 4
              ? `Langkah ${step} dari 4: ${WIZARD_STEPS[step - 1].fullTitle.replace(/^\d+\.\s*/, '')}`
              : 'Selesai — Ringkasan Hasil Pemeriksaan'}
          </span>
          <span className="font-bold text-emerald-700">{progressPercent}%</span>
        </div>

        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-5 gap-1.5 pt-1">
          {WIZARD_STEPS.map((item) => {
            const isActive = step === item.num;
            const isDone = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => goToStep(item.num)}
                className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                  isActive
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                    : isDone
                    ? 'border-emerald-200 bg-emerald-50/40 text-emerald-800 hover:bg-emerald-50'
                    : 'border-slate-200 bg-slate-50/60 text-slate-500 hover:bg-slate-100'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black ${
                    isActive
                      ? 'bg-emerald-600 text-white'
                      : isDone
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : item.num === 5 ? '★' : item.num}
                </span>
                <span className="text-[11px] leading-tight hidden sm:block">
                  {item.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* LANGKAH 1: DATA DASAR & UKURAN TUBUH (Usia, TB, BB Pra-Hamil, LILA) */}
      {/* =================================================================== */}
      {step === 1 && (
        <section className="bg-white p-5 sm:p-7 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-600" />
              <span>Langkah 1: Data Dasar &amp; Ukuran Tubuh Ibu</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Sistem otomatis menghitung Indeks Massa Tubuh (IMT) serta mendeteksi risiko usia,
              tinggi badan, dan lingkar lengan tanpa Ibu perlu menghitung sendiri.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div>
              <label htmlFor="w-nama" className="block font-bold text-slate-800 mb-1">
                Nama Lengkap Ibu Hamil
              </label>
              <input
                id="w-nama"
                type="text"
                placeholder="Contoh: Ny. Siti Rahmawati"
                value={pasien.nama}
                onChange={(e) => updatePasienField({ nama: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label htmlFor="w-usia" className="block font-bold text-slate-800 mb-1">
                Usia Ibu Saat Ini (Tahun)
                <HelpTooltip info={gejalaMap.G09?.bantuan_info || ''} />
              </label>
              <input
                id="w-usia"
                type="number"
                min={12}
                max={60}
                value={pasien.usia}
                onChange={(e) => updatePasienField({ usia: Number(e.target.value) })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span
                className={`mt-1.5 inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                  pasien.usia < 20 || pasien.usia > 35
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {pasien.usia < 20 || pasien.usia > 35
                  ? isAwam
                    ? 'Terdeteksi otomatis: Usia perlu pemantauan nutrisi ekstra'
                    : 'G09 Terdeteksi (1.0): Usia < 20 atau > 35 tahun'
                  : 'Usia kehamilan optimal (20–35 tahun)'}
              </span>
            </div>

            <div>
              <label htmlFor="w-tb" className="block font-bold text-slate-800 mb-1">
                Tinggi Badan Ibu (cm)
                <HelpTooltip info={gejalaMap.G06?.bantuan_info || ''} />
              </label>
              <input
                id="w-tb"
                type="number"
                min={100}
                max={210}
                value={pasien.tinggiBadan}
                onChange={(e) => updatePasienField({ tinggiBadan: Number(e.target.value) })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span
                className={`mt-1.5 inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                  pasien.tinggiBadan < 145
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {pasien.tinggiBadan < 145
                  ? isAwam
                    ? 'Terdeteksi otomatis: Tinggi di bawah 145 cm, perlu perhatian gizi rutin'
                    : 'G06 Terdeteksi (1.0): Tinggi Badan < 145 cm'
                  : 'Tinggi badan baik (≥ 145 cm)'}
              </span>
            </div>

            <div>
              <label htmlFor="w-bb-pra" className="block font-bold text-slate-800 mb-1">
                Berat Badan Sebelum Hamil (kg)
                <HelpTooltip info={gejalaMap.G05?.bantuan_info || ''} />
              </label>
              <input
                id="w-bb-pra"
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
                  className={`mt-1.5 inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                    imtPraHamil < 18.5
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {imtPraHamil < 18.5
                    ? isAwam
                      ? `IMT ${imtPraHamil} (tergolong kurus sebelum hamil, butuh tambahan gizi)`
                      : `G05 Terdeteksi (1.0): IMT Pra-Hamil ${imtPraHamil} kg/m² (< 18,5)`
                    : `IMT sebelum hamil ${imtPraHamil} kg/m² (Normal)`}
                </span>
              )}
            </div>

            {/* LILA */}
            <div className="sm:col-span-2 p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label htmlFor="w-lila" className="font-bold text-slate-900">
                  Ukuran Lingkar Lengan Kiri Atas / LILA (cm)
                  <HelpTooltip info={gejalaMap.G01?.bantuan_info || ''} />
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(pasien.belumUkurLila)}
                    onChange={(e) => updatePasienField({ belumUkurLila: e.target.checked })}
                    className="rounded border-amber-400 text-amber-600"
                  />
                  <span>Belum Diukur / Tidak Tahu</span>
                </label>
              </div>
              <input
                id="w-lila"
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
                className={`text-xs font-semibold ${
                  pasien.belumUkurLila
                    ? 'text-amber-700'
                    : pasien.lila < 23.5
                    ? 'text-rose-700'
                    : 'text-emerald-700'
                }`}
              >
                {pasien.belumUkurLila
                  ? isAwam
                    ? 'Tidak masalah, nanti bidan akan membantu mengukur LILA saat kontrol.'
                    : 'G01 = 0.5 (Belum Diukur / Tidak Tahu)'
                  : pasien.lila < 23.5
                  ? isAwam
                    ? 'LILA di bawah 23,5 cm — cadangan energi Ibu masih kurang dan perlu tambahan pangan bergizi.'
                    : 'G01 Terdeteksi (1.0): LILA < 23,5 cm (Indikasi KEK)'
                  : 'Bagus! Ukuran LILA normal (≥ 23,5 cm).'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="h-11 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <span>Lanjut ke Catatan Buku Pink</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* LANGKAH 2: CATATAN BUKU PINK & CEK DARAH (Hb, Kenaikan BB, Tensi) */}
      {/* =================================================================== */}
      {step === 2 && (
        <section className="bg-white p-5 sm:p-7 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-600" />
              <span>Langkah 2: Catatan Buku Pink &amp; Hasil Cek Darah</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Jika Ibu belum sempat cek darah (Hb) di Puskesmas, cukup centang{' '}
              <strong>&quot;Belum Cek Lab&quot;</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div>
              <label htmlFor="w-gestasi" className="block font-bold text-slate-800 mb-1">
                Usia Kehamilan Sekarang (Minggu)
              </label>
              <input
                id="w-gestasi"
                type="number"
                min={1}
                max={44}
                value={pasien.usiaKehamilan}
                onChange={(e) => updatePasienField({ usiaKehamilan: Number(e.target.value) })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="mt-1.5 inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800">
                Usia kandungan: {trimesterLabel}
              </span>
            </div>

            <div>
              <label htmlFor="w-bb-now" className="block font-bold text-slate-800 mb-1">
                Berat Badan Saat Ini (kg)
              </label>
              <input
                id="w-bb-now"
                type="number"
                step="0.1"
                min={25}
                max={180}
                value={pasien.beratBadan}
                onChange={(e) => updatePasienField({ beratBadan: Number(e.target.value) })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="mt-1.5 inline-block text-[11px] text-slate-500">
                Perubahan BB sejak sebelum hamil:{' '}
                <strong>
                  {(pasien.beratBadan - pasien.beratBadanPraHamil >= 0 ? '+' : '') +
                    (pasien.beratBadan - pasien.beratBadanPraHamil).toFixed(1)}{' '}
                  kg
                </strong>
              </span>
            </div>

            {/* Kadar Hb */}
            <div className="sm:col-span-2 p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label htmlFor="w-hb" className="font-bold text-slate-900">
                  Angka Kadar Darah / Hemoglobin (Hb) dalam g/dL
                  <HelpTooltip info={gejalaMap.G02?.bantuan_info || ''} />
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(pasien.belumPeriksaHb)}
                    onChange={(e) => updatePasienField({ belumPeriksaHb: e.target.checked })}
                    className="rounded border-amber-400 text-amber-600"
                  />
                  <span>Belum Cek Lab / Tidak Tahu</span>
                </label>
              </div>
              <input
                id="w-hb"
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
                className={`text-xs font-semibold ${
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
                  ? isAwam
                    ? 'Dicatat sebagai "Belum Cek Lab". Disarankan cek Hb saat kunjungan ke Puskesmas.'
                    : 'G03 = 0.5 (Belum Periksa Lab Hb)'
                  : pasien.hb < 10.0
                  ? isAwam
                    ? 'Kadar Hb di bawah 10,0 g/dL — Ibu mengalami kurang darah yang perlu segera dikonsultasikan ke Dokter/Bidan.'
                    : 'G02 Terdeteksi (1.0): Hb < 10,0 g/dL (Anemia Sedang–Berat)'
                  : pasien.hb < 11.0
                  ? isAwam
                    ? 'Kadar Hb sedikit rendah (10,0–10,9 g/dL) — perlu rutin minum tablet penambah darah & makan lauk tinggi zat besi.'
                    : 'G03 Terdeteksi (1.0): Hb 10,0–10,9 g/dL (Anemia Ringan)'
                  : 'Bagus! Kadar darah Hb normal (≥ 11,0 g/dL).'}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {renderCFQuestionCard('G04')}
            {renderCFQuestionCard('G15')}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="h-11 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
            <button
              type="button"
              onClick={() => goToStep(3)}
              className="h-11 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <span>Lanjut ke Riwayat &amp; Fisik</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* LANGKAH 3: RIWAYAT KEHAMILAN & KONDISI FISIK */}
      {/* =================================================================== */}
      {step === 3 && (
        <section className="bg-white p-5 sm:p-7 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-emerald-600" />
              <span>Langkah 3: Riwayat Kehamilan &amp; Kondisi Fisik Ibu</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Jawab sesuai riwayat kehamilan sebelumnya dan keluhan fisik yang dirasakan saat ini.
            </p>
          </div>

          {/* Jarak Kehamilan (Otomatis deteksi G10) */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2 text-xs sm:text-sm">
            <label htmlFor="w-jarak" className="block font-bold text-slate-900">
              {isAwam
                ? 'Apakah jarak kehamilan ini berdekatan dengan kelahiran anak sebelumnya?'
                : 'Jarak Kehamilan dari Persalinan Terakhir [G10]'}
              <HelpTooltip info={gejalaMap.G10?.bantuan_info || ''} />
            </label>
            <select
              id="w-jarak"
              value={
                pasien.jarakKehamilan === 0 ? '0' : pasien.jarakKehamilan < 2 ? '1' : '3'
              }
              onChange={(e) => updatePasienField({ jarakKehamilan: Number(e.target.value) })}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="0">Ini kehamilan pertama Ibu (Tidak)</option>
              <option value="3">Jarak sudah 2 tahun atau lebih (Tidak berisiko)</option>
              <option value="1">Ya, jaraknya kurang dari 2 tahun dari persalinan terakhir</option>
            </select>
            <p
              className={`text-xs font-semibold ${
                pasien.jarakKehamilan > 0 && pasien.jarakKehamilan < 2
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {pasien.jarakKehamilan > 0 && pasien.jarakKehamilan < 2
                ? isAwam
                  ? 'Jarak kehamilan < 2 tahun terdeteksi otomatis; tubuh Ibu butuh pemulihan cadangan gizi lebih banyak.'
                  : 'G10 Terdeteksi (1.0): Jarak kehamilan < 2 tahun'
                : 'Jarak kehamilan aman.'}
            </p>
          </div>

          <div className="space-y-4">
            {renderCFQuestionCard('G07')}
            {renderCFQuestionCard('G08')}
            {renderCFQuestionCard('G12')}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="h-11 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
            <button
              type="button"
              onClick={() => goToStep(4)}
              className="h-11 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <span>Lanjut ke Kebiasaan Makan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* LANGKAH 4: KEBIASAAN MAKAN & LINGKUNGAN */}
      {/* =================================================================== */}
      {step === 4 && (
        <section className="bg-white p-5 sm:p-7 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Utensils className="w-5 h-5 text-emerald-600" />
              <span>Langkah 4: Kebiasaan Makan, Vitamin &amp; Lingkungan Rumah</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Langkah terakhir sebelum melihat hasil pemeriksaan lengkap dan panduan tindakan.
            </p>
          </div>

          <div className="space-y-4">
            {renderCFQuestionCard('G14')}
            {renderCFQuestionCard('G11')}
            {renderCFQuestionCard('G13')}

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-1.5 text-xs sm:text-sm">
              <label htmlFor="w-keluhan" className="block font-bold text-slate-800">
                Ada keluhan lain yang ingin dicatat untuk Bidan/Dokter? (Opsional)
              </label>
              <input
                id="w-keluhan"
                type="text"
                placeholder="Contoh: Sering pusing di siang hari atau nafsu makan menurun"
                value={pasien.keluhan}
                onChange={(e) => updatePasienField({ keluhan: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => goToStep(3)}
              className="h-11 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
            <button
              type="button"
              onClick={() => goToStep(5)}
              className="h-11 px-6 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs sm:text-sm shadow-lg flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Lihat Hasil Pemeriksaan Ibu</span>
            </button>
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* LANGKAH 5: HASIL DIAGNOSIS (MODE IBU HAMIL vs MODE BIDAN / NAKES) */}
      {/* =================================================================== */}
      {step === 5 && (
        <div className="space-y-6">
          {/* KARTU UTAMA HASIL YANG RAMAH, EMPATIK & SIAP CETAK PDF */}
          <section className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 print:border-0 print:shadow-none print:p-0">
            {/* Kop Ringkasan untuk Cetak */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Ringkasan Pemeriksaan Kesehatan Ibu Hamil • 1.000 HPK
                </span>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">
                  {pasien.nama || 'Ibu Hamil'} ({pasien.usia} tahun • {trimesterLabel})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  LILA: <strong>{pasien.belumUkurLila ? 'Belum Diukur' : `${pasien.lila} cm`}</strong>{' '}
                  • Kadar Hb:{' '}
                  <strong>{pasien.belumPeriksaHb ? 'Belum Cek Lab' : `${pasien.hb} g/dL`}</strong> •
                  IMT Pra-Hamil: <strong>{imtPraHamil ?? '-'} kg/m²</strong>
                </p>
              </div>
              <div className="text-left sm:text-right text-xs text-slate-500">
                <span className="block font-semibold text-slate-700">Tanggal Pemeriksaan</span>
                <span>{new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</span>
              </div>
            </div>

            {/* Banner Status Ramah dengan Kode Warna Merah / Kuning / Hijau */}
            <div
              className={`p-5 sm:p-6 rounded-2xl border-2 flex flex-col sm:flex-row items-start gap-4 ${
                finalStatusColor === 'rose'
                  ? 'bg-rose-50/90 border-rose-300 text-rose-950'
                  : finalStatusColor === 'amber'
                  ? 'bg-amber-50/90 border-amber-300 text-amber-950'
                  : 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  finalStatusColor === 'rose'
                    ? 'bg-rose-600 text-white'
                    : finalStatusColor === 'amber'
                    ? 'bg-amber-500 text-white'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {finalStatusColor === 'rose' ? (
                  <ShieldAlert className="w-7 h-7" />
                ) : finalStatusColor === 'amber' ? (
                  <AlertTriangle className="w-7 h-7" />
                ) : (
                  <CheckCircle2 className="w-7 h-7" />
                )}
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[11px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full ${
                      finalStatusColor === 'rose'
                        ? 'bg-rose-200 text-rose-900'
                        : finalStatusColor === 'amber'
                        ? 'bg-amber-200 text-amber-900'
                        : 'bg-emerald-200 text-emerald-900'
                    }`}
                  >
                    {isAwam
                      ? finalStatusColor === 'rose'
                        ? 'Status Merah • Perhatian Segera'
                        : finalStatusColor === 'amber'
                        ? 'Status Kuning • Perlu Perbaikan Gizi'
                        : 'Status Hijau • Kondisi Sehat'
                      : `${inferenceResult.finalDiagnosis.labelLengkap} (Keyakinan ${inferenceResult.finalCFPercent}%)`}
                  </span>
                </div>

                <h3 className="text-lg sm:text-2xl font-black leading-snug">
                  {isAwam
                    ? inferenceResult.finalDiagnosis.judulAwam
                    : inferenceResult.finalDiagnosis.labelLengkap}
                </h3>

                <p className="text-xs sm:text-sm leading-relaxed opacity-90">
                  {inferenceResult.finalDiagnosis.pesanEmpatik}
                </p>
              </div>
            </div>

            {/* Peringatan Eskalasi Ramah (Bila R13 Aktif) */}
            {inferenceResult.escalation.triggered && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-950 flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">
                    {isAwam
                      ? 'Catatan Penting Kehati-hatian:'
                      : 'Peringatan Eskalasi Hybrid (Aturan R13 Aktif):'}
                  </span>
                  <p className="text-slate-700 mt-0.5 leading-relaxed">
                    {isAwam
                      ? 'Pola kondisi Ibu sangat mirip dengan riwayat ibu hamil yang membutuhkan pengawasan medis lebih ketat. Demi keamanan Ibu dan janin, kami sangat menyarankan untuk segera berkonsultasi ke Dokter atau Puskesmas.'
                      : inferenceResult.escalation.reason}
                  </p>
                </div>
              </div>
            )}

            {/* CHECKLIST TINDAKAN PRAKTIS YANG BISA DICENTANG IBU HAMIL */}
            <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-emerald-600" />
                  <span>Checklist Tindakan Praktis untuk Dibawa ke Bidan / Posyandu</span>
                </h4>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 self-start sm:self-center">
                  Klik poin untuk menandai sudah dilakukan
                </span>
              </div>

              <div className="space-y-2">
                {inferenceResult.finalDiagnosis.checklistPraktis.map((item, idx) => {
                  const checked = Boolean(checkedActions[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggleChecklist(idx)}
                      className={`w-full p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                        checked
                          ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-300'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span
                        className={`text-xs sm:text-sm leading-relaxed ${
                          checked ? 'line-through opacity-75' : 'font-medium'
                        }`}
                      >
                        {item}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Protokol Klinis Ringkas (Selalu Ditampilkan untuk Rujukan Bidan Saat Dicetak) */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-emerald-950 text-xs sm:text-sm">
                <HeartHandshake className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Catatan Tindak Lanjut untuk Tenaga Kesehatan / Bidan:</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {inferenceResult.protokolTindakLanjut}
              </p>
            </div>

            {/* Tombol Aksi Utama (Simpan & Cetak PDF) */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 print:hidden">
              <button
                type="button"
                onClick={() => goToStep(4)}
                className="h-11 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Ubah Jawaban</span>
              </button>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-11 px-5 rounded-xl border-2 border-emerald-600 text-emerald-800 bg-white hover:bg-emerald-50 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak / Simpan Ringkasan (PDF)</span>
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveToMedicalRecord}
                  className="h-11 px-6 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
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
                      ? 'Simpan ke Rekam Medis'
                      : 'Simpan ke Riwayat Saya'}
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* =============================================================== */}
          {/* MODE BIDAN / NAKES: DETAIL TEKNIS, ALGORITMA & DECISION TREE */}
          {/* =============================================================== */}
          {!isAwam && (
            <div className="space-y-5 print:hidden">
              {/* Kartu Skor Dual Algoritma */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                    Rule-Based Reasoning (Certainty Factor)
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-black text-indigo-700">
                      {inferenceResult.rbrKode} ({inferenceResult.rbrCFPercent}%)
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      CF_akhir = {inferenceResult.finalCF}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full"
                      style={{ width: `${Math.min(100, inferenceResult.finalCFPercent)}%` }}
                    />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Case-Based Reasoning (Weighted Nearest Neighbor)
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-black text-emerald-700">
                      {inferenceResult.mostSimilarCase.id} ({inferenceResult.cbrSimilarityPercent}%)
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      ∑w = {inferenceResult.totalBobotCBR}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${Math.min(100, inferenceResult.cbrSimilarityPercent)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Diagram Decision Tree Interaktif */}
              <DecisionTreeDiagram result={inferenceResult} />

              {/* Rincian Perhitungan Aturan Aktif & CF_combine */}
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-indigo-600" />
                  <span>Rincian Perhitungan Aturan Aktif (R01–R13) &amp; CF_combine</span>
                </h3>

                <div className="space-y-2.5">
                  {inferenceResult.targetRulesFired.map((r) => (
                    <div
                      key={r.kode}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-mono font-bold text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded">
                          {r.kode} → {r.target} (CF_pakar = {r.cfPakar})
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          CF_rule = {r.cfPremis} × {r.cfPakar} ={' '}
                          <span className="text-indigo-700">{r.cfRule}</span>
                        </span>
                      </div>
                      <div className="font-semibold text-slate-800">{r.kondisi}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        Evaluasi Premis (CF_user): {r.detailPremis}
                      </div>
                    </div>
                  ))}
                </div>

                {inferenceResult.combinationSteps.length > 0 && (
                  <div className="p-4 rounded-xl bg-slate-900 text-slate-200 font-mono text-xs space-y-1.5">
                    <div className="text-emerald-400 font-bold">
                      Kombinasi Paralel: CF_combine(CF1, CF2) = CF1 + CF2 × (1 - CF1)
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

              {/* Top-3 Kasus Paling Mirip dari CBR */}
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-emerald-600" />
                  <span>Top-3 Kasus Paling Mirip (Weighted Nearest Neighbor CBR)</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {inferenceResult.top3Cases.map((c, idx) => (
                    <div
                      key={c.id}
                      className={`p-4 rounded-xl border text-xs space-y-2 ${
                        idx === 0
                          ? 'bg-emerald-50/60 border-emerald-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                          #{idx + 1} {c.id}
                        </span>
                        <span className="font-mono font-black text-emerald-700">
                          {c.similarityPercent}%
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 leading-snug">{c.namaKasus}</div>
                      <div className="text-[11px] text-slate-600">
                        Kelas: <strong>{c.kelas}</strong> • LILA {c.lila} • Hb {c.hb}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Bobot cocok: {c.matchedWeight} / {c.totalWeight}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Retain Kasus Baru ke Basis Kasus CBR (Khusus Staff) */}
              {isStaff && (
                <div className="bg-white p-5 rounded-2xl border border-indigo-200 shadow-xs space-y-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                      Siklus CBR: Tahap Retain (Admin / Pakar)
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">
                      Simpan Kasus Terverifikasi ke Basis Kasus CBR
                    </h3>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <select
                      aria-label="Verifikasi kelas diagnosis sebelum Retain"
                      value={retainKelasOverride || inferenceResult.finalKode}
                      onChange={(e) => setRetainKelasOverride(e.target.value as DiagnosisCode)}
                      className="h-10 px-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800"
                    >
                      <option value="P01">Verifikasi Kelas: P01 — Risiko Tinggi</option>
                      <option value="P02">Verifikasi Kelas: P02 — Risiko Sedang</option>
                      <option value="P03">Verifikasi Kelas: P03 — Risiko Rendah / Normal</option>
                    </select>

                    <button
                      type="button"
                      disabled={isRetaining || Boolean(retainedId)}
                      onClick={handleRetainFromScreening}
                      className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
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
            </div>
          )}
        </div>
      )}
    </main>
  );
}
