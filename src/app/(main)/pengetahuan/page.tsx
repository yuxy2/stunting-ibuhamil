'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, ClipboardList, Database, Loader2, Lock } from 'lucide-react';
import { useStunting } from '@/context/StuntingContext';

export default function PengetahuanPage() {
  const router = useRouter();
  const { isAuthenticated, authReady, gejalaList, caseList, dbConnected, triggerNotification } =
    useStunting();

  useEffect(() => {
    if (authReady && !isAuthenticated) {
      triggerNotification('Silakan login terlebih dahulu untuk mengakses Basis Pengetahuan.');
      router.replace('/login?next=/pengetahuan');
    }
  }, [authReady, isAuthenticated, router, triggerNotification]);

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
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">
            Knowledge Base &amp; Case Base
          </span>
          <h2 className="text-lg font-black text-slate-900 mt-1">
            Basis Pengetahuan Sistem Pakar
          </h2>
          <p className="text-xs text-slate-500">
            Data master gejala klinis, bobot kepastian pakar (CF), dan arsip kasus masa lalu (CBR)
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl border ${
            dbConnected === true
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-50 text-slate-600 border-slate-200'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>
            {dbConnected === true
              ? 'Tersinkronisasi MongoDB Atlas'
              : 'Memuat Basis Pengetahuan...'}
          </span>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tabel Gejala & Bobot */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/60">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              <span>Daftar Gejala &amp; Derajat Keyakinan Pakar</span>
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Kode</th>
                  <th className="py-2.5 px-3">Indikator Gejala</th>
                  <th className="py-2.5 px-3">Bobot CBR</th>
                  <th className="py-2.5 px-3">CF Pakar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {gejalaList.map((g) => (
                  <tr key={g.kode} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-bold text-emerald-700">{g.kode}</td>
                    <td className="py-2 px-3">
                      <div className="font-semibold text-slate-900">{g.nama}</div>
                      <div className="text-[10px] text-slate-400">{g.kategori}</div>
                    </td>
                    <td className="py-2 px-3 font-mono">{g.bobotCBR}</td>
                    <td className="py-2 px-3 font-mono font-bold text-indigo-600">{g.cfPakar}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Basis Kasus Masa Lalu (Case Base) */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/60">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-emerald-600" />
              <span>Basis Kasus Rujukan (Case-Based Reasoning)</span>
            </h3>
          </div>
          <div className="p-4 space-y-3.5 max-h-[620px] overflow-y-auto">
            {caseList.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded text-[11px]">
                    {c.id}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      c.kategori.includes('Tinggi')
                        ? 'bg-rose-100 text-rose-700'
                        : c.kategori.includes('Sedang')
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {c.kategori.split(' (')[0]}
                  </span>
                </div>
                <div className="font-bold text-slate-900 text-sm">{c.namaKasus}</div>
                <div className="flex flex-wrap gap-1">
                  {c.gejalaIds.map((gid) => (
                    <span
                      key={gid}
                      className="font-mono text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-600"
                    >
                      {gid}
                    </span>
                  ))}
                </div>
                <div className="pt-1 text-[11px] text-slate-600 border-t border-slate-200/60 leading-relaxed">
                  <strong>Intervensi:</strong> {c.solusi}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
