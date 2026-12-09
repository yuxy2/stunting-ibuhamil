'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FlaskConical,
  Heart,
  HeartHandshake,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { CF_USER_OPTIONS } from '@/data/knowledge-base';
import { calculateHybridInference } from '@/lib/inference';
import { useStunting } from '@/context/StuntingContext';

export default function SkriningPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    authReady,
    pasien,
    setPasien,
    userCF,
    gejalaList,
    caseList,
    handleSelectCF,
    handleResetForm,
    handleFillDemoData,
    saveMedicalRecord,
    triggerNotification,
  } = useStunting();

  const [showMathDetails, setShowMathDetails] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (authReady && !isAuthenticated) {
      triggerNotification('Silakan masuk atau daftar akun terlebih dahulu untuk mengakses Skrining.');
      router.replace('/login?next=/skrining');
    }
  }, [authReady, isAuthenticated, router, triggerNotification]);

  const activeGejalaIds = useMemo(() => Object.keys(userCF), [userCF]);
  const inferenceResult = useMemo(
    () => calculateHybridInference(userCF, gejalaList, caseList),
    [userCF, gejalaList, caseList]
  );

  const handleSaveToMedicalRecord = async () => {
    if (!inferenceResult || isSaving) return;

    if (!isAuthenticated) {
      triggerNotification(
        'Silakan masuk atau daftar akun terlebih dahulu untuk menyimpan hasil skrining ke Rekam Medis.'
      );
      router.push('/login');
      return;
    }

    setIsSaving(true);
    try {
      const newRecord = await saveMedicalRecord(inferenceResult);
      triggerNotification(
        `Rekam medis ${newRecord.id} (${newRecord.nama}) berhasil disimpan ke MongoDB Atlas.`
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
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">
            Konsultasi &amp; Skrining Klinis
          </span>
          <h2 className="text-lg font-black text-slate-900 mt-1">
            Formulir Deteksi Dini Risiko Stunting Ibu Hamil
          </h2>
          <p className="text-xs text-slate-500">
            Lengkapi identitas maternal dan tentukan tingkat keyakinan setiap indikator klinis
            berikut.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleFillDemoData}
            className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold flex items-center space-x-1.5 cursor-pointer"
          >
            <FlaskConical className="w-3.5 h-3.5 text-emerald-600" />
            <span>Isi Contoh Kasus Uji</span>
          </button>
          <button
            type="button"
            onClick={handleResetForm}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center space-x-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Form</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Input Data Pasien & Kuesioner CF */}
        <div className="lg:col-span-7 space-y-5">
          {/* Card 1: Data Antropometri Maternal */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center space-x-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>Identitas &amp; Parameter Antropometri Ibu Hamil</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-slate-600 font-medium mb-1">Nama Pasien</label>
                <input
                  type="text"
                  placeholder="Masukkan nama ibu hamil"
                  value={pasien.nama}
                  onChange={(e) => setPasien({ ...pasien, nama: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Usia Ibu (Th)</label>
                <input
                  type="number"
                  value={pasien.usia}
                  onChange={(e) => setPasien({ ...pasien, usia: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Gestasi (Minggu)</label>
                <input
                  type="number"
                  value={pasien.usiaKehamilan}
                  onChange={(e) => setPasien({ ...pasien, usiaKehamilan: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">LiLA (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={pasien.lila}
                  onChange={(e) => setPasien({ ...pasien, lila: Number(e.target.value) })}
                  className={`w-full px-3 py-2 rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    pasien.lila < 23.5
                      ? 'border-rose-400 bg-rose-50/50 text-rose-900'
                      : 'border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Hb Darah (g/dL)</label>
                <input
                  type="number"
                  step="0.1"
                  value={pasien.hb}
                  onChange={(e) => setPasien({ ...pasien, hb: Number(e.target.value) })}
                  className={`w-full px-3 py-2 rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    pasien.hb < 11.0
                      ? 'border-amber-400 bg-amber-50/50 text-amber-900'
                      : 'border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Tinggi Badan (cm)</label>
                <input
                  type="number"
                  value={pasien.tinggiBadan}
                  onChange={(e) => setPasien({ ...pasien, tinggiBadan: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Kuesioner Gejala & Nilai CF User */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Sliders className="w-4 h-4 text-emerald-600" />
                  <span>Kuesioner Indikator Klinis &amp; Tingkat Keyakinan</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Pilih derajat keyakinan pada setiap gejala yang teramati
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                {activeGejalaIds.length} Gejala Dipilih
              </span>
            </div>

            <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto pr-1">
              {gejalaList.map((g) => {
                const currentVal = userCF[g.kode] || 0;
                return (
                  <div key={g.kode} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-100/70 px-1.5 py-0.5 rounded">
                            {g.kode}
                          </span>
                          <span className="text-xs font-bold text-slate-800">{g.nama}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{g.deskripsi}</p>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded shrink-0">
                        Pakar: {g.cfPakar}
                      </span>
                    </div>

                    {/* Pilihan Bobot Keyakinan User */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                      {CF_USER_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSelectCF(g.kode, opt.value)}
                          className={`py-1.5 px-2 rounded-lg border text-left transition-all cursor-pointer ${
                            currentVal === opt.value
                              ? 'border-emerald-600 bg-emerald-600 text-white font-bold shadow-xs'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {opt.label.split(' (')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Hasil Inferensi & Rekomendasi Medis */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm sticky top-20">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <span>Hasil Deteksi Dual Algoritma</span>
              </h3>
              {inferenceResult && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  CBR &amp; Certainty Factor
                </span>
              )}
            </div>

            {!inferenceResult ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Stethoscope className="w-7 h-7" />
                </div>
                <h4 className="text-xs font-bold text-slate-800">Menunggu Input Gejala</h4>
                <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                  Pilih minimal satu kondisi atau gejala pada formulir di sebelah kiri untuk
                  menjalankan mesin inferensi hybrid.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Banner Hasil Risiko */}
                <div
                  className={`p-4 rounded-xl border flex items-start space-x-3.5 relative overflow-hidden ${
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
                      <div className="relative">
                        <AlertTriangle className="w-7 h-7 text-amber-600" />
                      </div>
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
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full inline-block mb-1 ${
                        inferenceResult.statusColor === 'rose'
                          ? 'bg-rose-200/80 text-rose-800'
                          : inferenceResult.statusColor === 'amber'
                          ? 'bg-amber-200/80 text-amber-900'
                          : 'bg-emerald-200/80 text-emerald-800'
                      }`}
                    >
                      Klasifikasi: {inferenceResult.mostSimilarCase?.kategori || 'P03'}
                    </span>
                    <h3 className="text-base font-bold leading-tight">
                      {inferenceResult.finalKategori}
                    </h3>
                    <p className="text-xs opacity-80 mt-1">
                      Pasien: <strong>{pasien.nama || 'Ibu Hamil'}</strong> ({pasien.usiaKehamilan}{' '}
                      minggu gestasi)
                    </p>
                  </div>
                </div>

                {/* Skor Dual Algoritma */}
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                      Keyakinan Pakar (CF)
                    </span>
                    <span className="text-xl font-black text-indigo-700 block mt-0.5">
                      {inferenceResult.finalCFPercent}%
                    </span>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full transition-all duration-700 ease-out"
                        style={{ width: `${Math.min(100, inferenceResult.finalCFPercent)}%` }}
                      ></div>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Certainty Factor Gabungan
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                      Kemiripan Kasus (CBR)
                    </span>
                    <span className="text-xl font-black text-emerald-700 block mt-0.5">
                      {inferenceResult.cbrSimilarityPercent}%
                    </span>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: `${Math.min(100, Number(inferenceResult.cbrSimilarityPercent))}%`,
                        }}
                      ></div>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Nearest Neighbor Match
                    </span>
                  </div>
                </div>

                {/* Kasus Rujukan CBR */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">
                      Kasus Rujukan Terdekat (CBR):
                    </span>
                    <span className="font-mono text-[11px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                      {inferenceResult.mostSimilarCase.id}
                    </span>
                  </div>
                  <p className="font-medium text-slate-800">
                    {inferenceResult.mostSimilarCase.namaKasus}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Urgensi:{' '}
                    <span className="font-semibold text-slate-700">
                      {inferenceResult.mostSimilarCase.tingkatUrgensi}
                    </span>
                  </p>
                </div>

                {/* Rekomendasi Solusi & Intervensi Gizi */}
                <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 text-xs space-y-2">
                  <div className="flex items-center space-x-1.5 text-emerald-900 font-bold">
                    <HeartHandshake className="w-4 h-4 text-emerald-700" />
                    <span>Rencana Intervensi Medis &amp; Gizi Maternal:</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed text-[11px]">
                    {inferenceResult.mostSimilarCase.solusi}
                  </p>
                </div>

                {/* Tombol Simpan Rekam Medis */}
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveToMedicalRecord}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold rounded-xl text-xs shadow-md flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  <span>
                    {isSaving
                      ? 'Menyimpan ke MongoDB...'
                      : 'Simpan ke Rekam Medis Pasien'}
                  </span>
                </button>

                {/* Toggle Accordion Perhitungan Matematis */}
                <button
                  type="button"
                  onClick={() => setShowMathDetails(!showMathDetails)}
                  className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center justify-center space-x-1 py-1 cursor-pointer"
                >
                  <span>
                    {showMathDetails ? 'Sembunyikan' : 'Buka'} Rincian Perhitungan Matematis
                  </span>
                  {showMathDetails ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {/* Konten Perhitungan Matematis */}
                {showMathDetails && (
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
