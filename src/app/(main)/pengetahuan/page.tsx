'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookmarkPlus,
  BookOpen,
  ClipboardList,
  Database,
  GitBranch,
  Loader2,
  Lock,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { MASTER_DIAGNOSIS } from '@/data/knowledge-base';
import { useStunting } from '@/context/StuntingContext';
import { DiagnosisCode, TrimesterType } from '@/types/stunting';

export default function PengetahuanPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    isStaff,
    authReady,
    gejalaList,
    caseList,
    rulesList,
    dbConnected,
    retainCaseToCBR,
    deleteRetainedCase,
    triggerNotification,
  } = useStunting();

  const [activeTab, setActiveTab] = useState<'gejala' | 'rules' | 'cases'>('gejala');
  const [query, setQuery] = useState<string>('');
  const [showRetainModal, setShowRetainModal] = useState<boolean>(false);
  const [isSubmittingRetain, setIsSubmittingRetain] = useState<boolean>(false);
  const [deletingCaseId, setDeletingCaseId] = useState<string | null>(null);

  const [newCaseForm, setNewCaseForm] = useState<{
    namaKasus: string;
    usiaIbu: number;
    trimester: TrimesterType;
    usiaKehamilan: number;
    lila: number;
    hb: number;
    gejalaIds: string[];
    kelas: DiagnosisCode;
  }>({
    namaKasus: '',
    usiaIbu: 25,
    trimester: 'Trimester II',
    usiaKehamilan: 20,
    lila: 22.5,
    hb: 10.4,
    gejalaIds: ['G01', 'G03'],
    kelas: 'P01',
  });

  useEffect(() => {
    if (!authReady) return;
    if (!isAuthenticated) {
      triggerNotification('Silakan login terlebih dahulu untuk mengakses Basis Pengetahuan.');
      router.replace('/login?next=/pengetahuan');
    } else if (!isStaff) {
      triggerNotification('Halaman Basis Pengetahuan hanya dapat diakses oleh Petugas KIA.');
      router.replace('/dashboard');
    }
  }, [authReady, isAuthenticated, isStaff, router, triggerNotification]);

  const filteredGejala = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return gejalaList;
    return gejalaList.filter(
      (g) =>
        g.kode.toLowerCase().includes(q) ||
        g.nama.toLowerCase().includes(q) ||
        g.kategori.toLowerCase().includes(q) ||
        g.deskripsi.toLowerCase().includes(q)
    );
  }, [gejalaList, query]);

  const filteredRules = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rulesList;
    return rulesList.filter(
      (r) =>
        r.kode.toLowerCase().includes(q) ||
        r.kondisi.toLowerCase().includes(q) ||
        r.target.toLowerCase().includes(q) ||
        r.deskripsi.toLowerCase().includes(q)
    );
  }, [rulesList, query]);

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return caseList;
    return caseList.filter(
      (c) =>
        c.id.toLowerCase().includes(q) ||
        c.namaKasus.toLowerCase().includes(q) ||
        c.kategori.toLowerCase().includes(q) ||
        c.gejalaIds.some((gid) => gid.toLowerCase().includes(q))
    );
  }, [caseList, query]);

  const totalBobot = useMemo(
    () => gejalaList.reduce((acc, g) => acc + g.bobotCBR, 0).toFixed(1),
    [gejalaList]
  );

  const toggleGejalaInForm = (kode: string) => {
    setNewCaseForm((prev) => {
      const exists = prev.gejalaIds.includes(kode);
      const updated = exists
        ? prev.gejalaIds.filter((k) => k !== kode)
        : [...prev.gejalaIds, kode].sort();
      return { ...prev, gejalaIds: updated };
    });
  };

  const handleRetainSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmittingRetain(true);
    try {
      const created = await retainCaseToCBR({
        namaKasus: newCaseForm.namaKasus,
        usiaIbu: newCaseForm.usiaIbu,
        trimester: newCaseForm.trimester,
        usiaKehamilan: newCaseForm.usiaKehamilan,
        lila: newCaseForm.lila,
        hb: newCaseForm.hb,
        gejalaIds: newCaseForm.gejalaIds,
        kelas: newCaseForm.kelas,
      });
      setShowRetainModal(false);
      setNewCaseForm({
        namaKasus: '',
        usiaIbu: 25,
        trimester: 'Trimester II',
        usiaKehamilan: 20,
        lila: 24.0,
        hb: 11.5,
        gejalaIds: [],
        kelas: 'P03',
      });
      setActiveTab('cases');
      triggerNotification(`Kasus baru ${created.id} (${created.kelas}) berhasil di-Retain ke CBR!`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal menyimpan kasus baru.';
      triggerNotification(msg);
    } finally {
      setIsSubmittingRetain(false);
    }
  };

  const handleDeleteCase = async (id: string) => {
    setDeletingCaseId(id);
    const res = await deleteRetainedCase(id);
    setDeletingCaseId(null);
    if (res.ok) {
      triggerNotification(`Kasus Retain ${id} berhasil dihapus dari basis kasus.`);
    } else {
      triggerNotification(res.message || `Gagal menghapus kasus ${id}.`);
    }
  };

  if (!authReady || !isAuthenticated || !isStaff) {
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
            {!authReady ? 'Memverifikasi Sesi Keamanan...' : 'Akses Terbatas'}
          </h2>
          <p className="text-xs text-slate-500">
            Basis aturan dan manajemen basis kasus CBR hanya dapat diakses oleh Petugas KIA / Pakar.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-5">
      {/* Header & Tombol Retain Kasus Baru */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="text-[11px] uppercase font-bold tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              Knowledge Base &amp; Case Base Tervalidasi Pakar
            </span>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
              Basis Pengetahuan, Aturan Produksi &amp; Basis Kasus CBR
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              15 Indikator Klinis (`G01–G15`, ∑w = {totalBobot}), 13 Aturan Forward Chaining
              (`R01–R13`), dan {caseList.length} Kasus Rujukan CBR (`C01–C15+`).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border ${
                dbConnected === true
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>{dbConnected === true ? 'MongoDB Atlas Aktif' : 'Memuat...'}</span>
            </span>

            <button
              type="button"
              onClick={() => setShowRetainModal(true)}
              className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <BookmarkPlus className="w-4 h-4" />
              <span>+ Retain (Simpan Kasus Baru)</span>
            </button>
          </div>
        </div>

        {/* Tab Navigasi & Pencarian */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl overflow-x-auto text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('gejala')}
              className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer transition-all ${
                activeTab === 'gejala'
                  ? 'bg-white text-emerald-700 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>15 Indikator &amp; Bobot ({gejalaList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rules')}
              className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer transition-all ${
                activeTab === 'rules'
                  ? 'bg-white text-indigo-700 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>13 Aturan CF &amp; Protokol ({rulesList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cases')}
              className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer transition-all ${
                activeTab === 'cases'
                  ? 'bg-white text-emerald-700 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Basis Kasus CBR ({caseList.length})</span>
            </button>
          </div>

          <div className="relative w-full sm:w-72 text-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              placeholder="Cari kode / gejala / aturan / kasus..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-8 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================== */}
      {/* TAB 1: 15 INDIKATOR KLINIS & BOBOT CBR (G01–G15) */}
      {/* ========================================================== */}
      {activeTab === 'gejala' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Kode</th>
                  <th className="py-3 px-4">Indikator Klinis &amp; Deskripsi</th>
                  <th className="py-3 px-4">Kelompok</th>
                  <th className="py-3 px-4 text-center">Bobot CBR (w_i)</th>
                  <th className="py-3 px-4">Catatan Validasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredGejala.map((g) => (
                  <tr key={g.kode} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-700 align-top">
                      {g.kode}
                    </td>
                    <td className="py-3.5 px-4 space-y-0.5">
                      <div className="font-bold text-slate-900">{g.nama}</div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">{g.deskripsi}</p>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <span className="inline-block text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-md">
                        {g.kategori}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-black text-indigo-700 text-center align-top text-sm">
                      {g.bobotCBR.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      {g.catatanPakar ? (
                        <span className="inline-block text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                          {g.catatanPakar}
                        </span>
                      ) : (
                        <span className="text-[11px] text-emerald-700 font-medium">
                          Tervalidasi Pakar
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* TAB 2: 13 ATURAN PRODUKSI (R01–R13) & PROTOKOL (P01–P03) */}
      {/* ========================================================== */}
      {activeTab === 'rules' && (
        <div className="space-y-6">
          {/* 3 Protokol Diagnosis */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['P01', 'P02', 'P03'] as DiagnosisCode[]).map((kode) => {
              const d = MASTER_DIAGNOSIS[kode];
              return (
                <div
                  key={kode}
                  className={`p-5 rounded-2xl border space-y-2 text-xs ${
                    kode === 'P01'
                      ? 'bg-rose-50/50 border-rose-200'
                      : kode === 'P02'
                      ? 'bg-amber-50/50 border-amber-200'
                      : 'bg-emerald-50/50 border-emerald-200'
                  }`}
                >
                  <span className="font-mono font-black text-sm text-slate-900 block">
                    {d.labelLengkap}
                  </span>
                  <p className="text-slate-600 leading-relaxed">
                    <strong>Kriteria:</strong> {d.kriteria}
                  </p>
                  <p className="text-slate-800 leading-relaxed pt-1 border-t border-slate-200/70">
                    <strong>Protokol:</strong> {d.protokol}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Tabel 13 Aturan Produksi */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Rule</th>
                    <th className="py-3 px-4">Premis Aturan Produksi (Forward Chaining)</th>
                    <th className="py-3 px-4">Penjelasan Klinis</th>
                    <th className="py-3 px-4 text-center">Target</th>
                    <th className="py-3 px-4 text-center">CF Pakar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredRules.map((r) => (
                    <tr key={r.kode} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono font-bold text-indigo-700">{r.kode}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {r.kondisi}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{r.deskripsi}</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block font-bold px-2.5 py-0.5 rounded-full text-[11px] ${
                            r.target === 'P01'
                              ? 'bg-rose-100 text-rose-800'
                              : r.target === 'P02'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {r.target}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-black text-indigo-700 text-center">
                        {r.cfPakar.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* TAB 3: BASIS KASUS CBR (C01–C15 + KASUS BARU RETAIN) */}
      {/* ========================================================== */}
      {activeTab === 'cases' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCases.map((c) => {
            const numMatch = c.id.match(/^C(\d+)$/i);
            const isProtectedBaseline = c.isBaseline || (numMatch && parseInt(numMatch[1], 10) <= 15);
            return (
              <div
                key={c.id}
                className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs text-xs flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-black text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-md">
                        {c.id}
                      </span>
                      {!isProtectedBaseline && (
                        <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-md">
                          Hasil Retain
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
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

                  <h3 className="font-bold text-slate-900 text-sm leading-snug">{c.namaKasus}</h3>

                  <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-600">
                    <div>
                      Usia: <strong className="text-slate-900">{c.usiaIbu} th</strong>
                    </div>
                    <div>
                      Fase: <strong className="text-slate-900">{c.trimester}</strong>
                    </div>
                    <div>
                      LILA: <strong className="text-slate-900">{c.lila} cm</strong>
                    </div>
                    <div>
                      Hb: <strong className="text-slate-900">{c.hb} g/dL</strong>
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                      Indikator Aktif:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {c.gejalaIds.length === 0 ? (
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                          Tidak ada (Normal)
                        </span>
                      ) : (
                        c.gejalaIds.map((gid) => (
                          <span
                            key={gid}
                            title={gejalaList.find((x) => x.kode === gid)?.nama}
                            className="font-mono text-[11px] font-bold bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md text-slate-800"
                          >
                            {gid}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    {c.sumber || 'Validasi Pakar Klinis'}
                  </span>

                  {!isProtectedBaseline && (
                    <button
                      type="button"
                      disabled={deletingCaseId === c.id}
                      onClick={() => handleDeleteCase(c.id)}
                      className="text-rose-600 hover:text-rose-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{deletingCaseId === c.id ? '...' : 'Hapus'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================== */}
      {/* MODAL RETAIN (TAMBAH KASUS TERVERIFIKASI BARU KE CBR) */}
      {/* ========================================================== */}
      {showRetainModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-retain-title"
          onClick={() => setShowRetainModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-200">
                  Siklus CBR — Tahap Retain
                </span>
                <h2 id="modal-retain-title" className="text-base sm:text-lg font-black text-slate-900 mt-1">
                  Simpan Kasus Baru Terverifikasi ke Basis Kasus CBR
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowRetainModal(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleRetainSubmit}
              className="p-5 space-y-4 text-xs max-h-[78vh] overflow-y-auto"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama / Deskripsi Kasus Rujukan
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ibu Hamil Trimester II KEK dengan Hipertensi Gestasional"
                    value={newCaseForm.namaKasus}
                    onChange={(e) =>
                      setNewCaseForm({ ...newCaseForm, namaKasus: e.target.value })
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Usia Ibu (Tahun)</label>
                  <input
                    type="number"
                    min={14}
                    max={55}
                    required
                    value={newCaseForm.usiaIbu}
                    onChange={(e) =>
                      setNewCaseForm({ ...newCaseForm, usiaIbu: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Trimester</label>
                  <select
                    value={newCaseForm.trimester}
                    onChange={(e) => {
                      const tri = e.target.value as TrimesterType;
                      const defaultWeeks =
                        tri === 'Trimester I' ? 10 : tri === 'Trimester II' ? 20 : 30;
                      setNewCaseForm({
                        ...newCaseForm,
                        trimester: tri,
                        usiaKehamilan: defaultWeeks,
                      });
                    }}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-slate-900"
                  >
                    <option value="Trimester I">Trimester I (1–13 minggu)</option>
                    <option value="Trimester II">Trimester II (14–27 minggu)</option>
                    <option value="Trimester III">Trimester III (≥ 28 minggu)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">LILA (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newCaseForm.lila}
                    onChange={(e) =>
                      setNewCaseForm({ ...newCaseForm, lila: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kadar Hb (g/dL)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newCaseForm.hb}
                    onChange={(e) =>
                      setNewCaseForm({ ...newCaseForm, hb: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Kelas Diagnosis Hasil Verifikasi Pakar
                  </label>
                  <select
                    value={newCaseForm.kelas}
                    onChange={(e) =>
                      setNewCaseForm({ ...newCaseForm, kelas: e.target.value as DiagnosisCode })
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-300 font-bold text-slate-900"
                  >
                    <option value="P01">P01 — Risiko Tinggi</option>
                    <option value="P02">P02 — Risiko Sedang</option>
                    <option value="P03">P03 — Risiko Rendah / Normal</option>
                  </select>
                </div>
              </div>

              {/* Checklist Gejala Aktif G01-G15 */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 block">
                  Pilih Indikator Gejala yang Aktif pada Kasus Ini ({newCaseForm.gejalaIds.length}{' '}
                  dipilih):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  {gejalaList.map((g) => {
                    const checked = newCaseForm.gejalaIds.includes(g.kode);
                    return (
                      <label
                        key={g.kode}
                        className={`p-2 rounded-lg border flex items-start gap-2 cursor-pointer transition-colors ${
                          checked
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-950 font-semibold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleGejalaInForm(g.kode)}
                          className="mt-0.5 rounded border-slate-300 text-indigo-600"
                        />
                        <span className="leading-snug">
                          <strong className="font-mono">{g.kode}:</strong> {g.nama}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRetainModal(false)}
                  className="h-10 px-4 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRetain}
                  className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {isSubmittingRetain ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <BookmarkPlus className="w-4 h-4" />
                  )}
                  <span>Simpan ke Basis Kasus (Retain)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
