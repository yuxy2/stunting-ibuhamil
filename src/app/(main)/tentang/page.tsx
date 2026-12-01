import React from 'react';
import { GraduationCap } from 'lucide-react';

export default function TentangPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-8">
      <div className="text-center space-y-2 max-w-2xl mx-auto">
        <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          Laporan Projek Sistem Pakar
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Penerapan Algoritma Certainty Factor pada Metode Case-Based Reasoning untuk Sistem Pakar
          Deteksi Stunting Ibu Hamil
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Program Studi Informatika • Fakultas Teknik • Universitas Janabadra Yogyakarta • 2026
        </p>
      </div>

      {/* Dosen Pengampu Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4 max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
          <GraduationCap className="w-7 h-7" />
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Dosen Pengampu Mata Kuliah:
          </span>
          <h3 className="text-sm font-bold text-slate-900">YUMARLIN MZ, S.Kom., M.Pd., M.Kom</h3>
          <p className="text-xs text-slate-500">Sistem Pakar &amp; Kecerdasan Buatan</p>
        </div>
      </div>

      {/* Anggota Kelompok */}
      <div>
        <h3 className="text-center text-xs font-bold uppercase tracking-widest text-slate-500 mb-4">
          Susunan Tim Pengembang Projek
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center mx-auto text-sm">
              YM
            </div>
            <h4 className="text-xs font-bold text-slate-900">Yusuf Mustofa</h4>
            <p className="text-[11px] text-slate-500">Informatika - Janabadra</p>
            <span className="inline-block px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-semibold rounded-full border border-emerald-200">
              Mesin Inferensi &amp; CBR
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center mx-auto text-sm">
              SS
            </div>
            <h4 className="text-xs font-bold text-slate-900">Sulthon Syahril Oku</h4>
            <p className="text-[11px] text-slate-500">Informatika - Janabadra</p>
            <span className="inline-block px-2.5 py-1 bg-teal-50 text-teal-700 text-[10px] font-semibold rounded-full border border-teal-200">
              Knowledge Base &amp; Rule CF
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center mx-auto text-sm">
              KK
            </div>
            <h4 className="text-xs font-bold text-slate-900">Kadang Katon</h4>
            <p className="text-[11px] text-slate-500">Informatika - Janabadra</p>
            <span className="inline-block px-2.5 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-semibold rounded-full border border-indigo-200">
              UI/UX &amp; Testing Black Box
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
