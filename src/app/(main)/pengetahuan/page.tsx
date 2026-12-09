'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, ClipboardList, Database, Loader2, Lock, Search, X } from 'lucide-react';
import { useStunting } from '@/context/StuntingContext';

export default function PengetahuanPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    isStaff,
    authReady,
    gejalaList,
    caseList,
    dbConnected,
    triggerNotification,
  } = useStunting();

  const [query, setQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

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

  const categories = useMemo(() => {
    const unique = Array.from(new Set(gejalaList.map((g) => g.kategori)));
    return ['ALL', ...unique];
  }, [gejalaList]);

  const filteredGejala = useMemo(() => {
    return gejalaList.filter((g) => {
      const matchCat = selectedCategory === 'ALL' || g.kategori === selectedCategory;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        g.kode.toLowerCase().includes(q) ||
        g.nama.toLowerCase().includes(q) ||
        g.deskripsi.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [gejalaList, query, selectedCategory]);

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return caseList;
    return caseList.filter(
      (c) =>
        c.id.toLowerCase().includes(q) ||
        c.namaKasus.toLowerCase().includes(q) ||
        c.solusi.toLowerCase().includes(q) ||
        c.gejalaIds.some((gid) => gid.toLowerCase().includes(q))
    );
  }, [caseList, query]);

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
            Basis aturan dan arsip kasus pakar hanya dapat diakses setelah Anda masuk ke sistem.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-5">
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="text-[11px] uppercase font-bold tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              Referensi Medis &amp; Pakar
            </span>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
              Basis Pengetahuan &amp; Kasus Rujukan
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Cari arti setiap kode gejala klinis (`G01`–`G13`), bobot pakar, serta contoh kasus
              penanganan gizi.
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border shrink-0 ${
              dbConnected === true
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>
              {dbConnected === true ? 'Tersinkronisasi MongoDB Atlas' : 'Memuat Database...'}
            </span>
          </span>
        </div>

        {/* Pencarian Instan & Filter Kategori */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <div className="relative flex-1 max-w-md text-xs sm:text-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="search"
              aria-label="Cari gejala atau kasus rujukan"
              placeholder="Ketik kata kunci (misal: LiLA, anemia, G01, PMT)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Bersihkan pencarian"
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`h-9 px-3 rounded-xl text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-emerald-600 text-white font-bold shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'ALL' ? 'Semua Kategori' : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tabel Gejala & Bobot */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              <span>Indikator Gejala ({filteredGejala.length})</span>
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3.5">Kode</th>
                  <th className="py-3 px-3.5">Gejala &amp; Penjelasan Singkat</th>
                  <th className="py-3 px-3 text-center">Bobot</th>
                  <th className="py-3 px-3 text-center">CF Pakar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredGejala.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      Tidak ada gejala yang cocok dengan kata kunci tersebut.
                    </td>
                  </tr>
                ) : (
                  filteredGejala.map((g) => (
                    <tr key={g.kode} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3.5 font-mono font-bold text-emerald-700 align-top">
                        {g.kode}
                      </td>
                      <td className="py-3 px-3.5 space-y-0.5">
                        <div className="font-bold text-slate-900">{g.nama}</div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">{g.deskripsi}</p>
                        <span className="inline-block text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md mt-1">
                          {g.kategori}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-center align-top">{g.bobotCBR}</td>
                      <td className="py-3 px-3 font-mono font-bold text-indigo-700 text-center align-top">
                        {g.cfPakar}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Basis Kasus Masa Lalu (Case Base) */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-emerald-600" />
              <span>Kasus Rujukan CBR ({filteredCases.length})</span>
            </h2>
          </div>
          <div className="p-4 space-y-3.5 max-h-[680px] overflow-y-auto">
            {filteredCases.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Tidak ada kasus rujukan yang sesuai pencarian.
              </div>
            ) : (
              filteredCases.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-md">
                      {c.id}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        c.kategori.includes('Tinggi')
                          ? 'bg-rose-100 text-rose-800'
                          : c.kategori.includes('Sedang')
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {c.kategori}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 text-sm">{c.namaKasus}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.gejalaIds.map((gid) => {
                      const gName = gejalaList.find((x) => x.kode === gid)?.nama;
                      return (
                        <span
                          key={gid}
                          title={gName}
                          className="font-mono text-[11px] bg-white border border-slate-200 px-2 py-0.5 rounded-md text-slate-700"
                        >
                          {gid}
                        </span>
                      );
                    })}
                  </div>
                  <div className="pt-2 text-xs text-slate-600 border-t border-slate-200/70 leading-relaxed">
                    <strong className="text-slate-800">Rekomendasi Penanganan:</strong> {c.solusi}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
