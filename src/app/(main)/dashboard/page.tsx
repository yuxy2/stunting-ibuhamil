'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Database,
  Heart,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import PregnantMotherIllustration from '@/components/PregnantMotherIllustration';
import { useStunting } from '@/context/StuntingContext';

export default function DashboardPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    authReady,
    currentUser,
    patientsList,
    dbConnected,
    isLoadingData,
    refreshData,
    deleteMedicalRecord,
    triggerNotification,
  } = useStunting();

  const [searchFilter, setSearchFilter] = useState<string>('');
  const [kategoriFilter, setKategoriFilter] = useState<string>('ALL');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && !isAuthenticated) {
      triggerNotification('Silakan login terlebih dahulu untuk mengakses Dashboard Rekam Medis.');
      router.replace('/login');
    }
  }, [authReady, isAuthenticated, router, triggerNotification]);

  const filteredPatients = useMemo(() => {
    return patientsList.filter((p) => {
      const matchSearch =
        p.nama.toLowerCase().includes(searchFilter.toLowerCase()) ||
        p.id.toLowerCase().includes(searchFilter.toLowerCase());
      const matchKat = kategoriFilter === 'ALL' || p.kategori.includes(kategoriFilter);
      return matchSearch && matchKat;
    });
  }, [patientsList, searchFilter, kategoriFilter]);

  const stats = useMemo(() => {
    const total = patientsList.length;
    const tinggi = patientsList.filter((p) => p.kategori.includes('Tinggi')).length;
    const sedang = patientsList.filter((p) => p.kategori.includes('Sedang')).length;
    const rendah = patientsList.filter(
      (p) => p.kategori.includes('Rendah') || p.kategori.includes('Optimal')
    ).length;
    return { total, tinggi, sedang, rendah };
  }, [patientsList]);

  const handleDelete = async (id: string, nama: string) => {
    setDeletingId(id);
    const ok = await deleteMedicalRecord(id);
    setDeletingId(null);
    if (ok) {
      triggerNotification(`Rekam medis ${id} (${nama}) telah dihapus dari MongoDB.`);
    } else {
      triggerNotification(`Gagal menghapus rekam medis ${id}.`);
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
            {!authReady ? 'Memverifikasi Sesi Keamanan...' : 'Akses Terbatas'}
          </h2>
          <p className="text-xs text-slate-500">
            Halaman rekam medis hanya dapat diakses oleh pengguna yang telah masuk ke sistem.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-6">
      {/* Welcome Banner dengan Karakter Ibu Hamil */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-800 to-emerald-800 rounded-3xl p-6 sm:p-7 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="z-10 max-w-xl text-center md:text-left">
          <span className="text-[11px] font-bold bg-white/20 text-emerald-100 px-3 py-1 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5 mb-3 border border-white/10">
            <Heart className="w-3.5 h-3.5 text-rose-300 fill-rose-300 animate-pulse" />
            Puskesmas Sleman • Program 1.000 Hari Pertama Kehidupan
          </span>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-snug">
            Selamat Datang, {currentUser.nama}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-1.5 leading-relaxed">
            Skrining faktor risiko intrauterin secara presisi. Gabungan algoritma{' '}
            <strong>Certainty Factor</strong> dan <strong>Case-Based Reasoning</strong> siap
            mendeteksi indikasi KEK, anemia maternal, dan potensi perlambatan tumbuh kembang janin
            sejak trimester pertama.
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5 justify-center md:justify-start print:hidden">
            <Link
              href="/skrining"
              className="px-5 py-2.5 bg-white text-emerald-950 font-bold rounded-xl text-xs shadow-md hover:bg-emerald-50 flex items-center justify-center space-x-2 transition-transform active:scale-95"
            >
              <Stethoscope className="w-4 h-4 text-emerald-700" />
              <span>Mulai Skrining Pasien</span>
            </Link>
            <Link
              href="/pengetahuan"
              className="px-4 py-2.5 bg-emerald-800/80 hover:bg-emerald-700/80 text-white font-semibold rounded-xl text-xs border border-white/10 flex items-center justify-center space-x-1.5"
            >
              <BookOpen className="w-4 h-4 text-emerald-300" />
              <span>Eksplorasi Basis Aturan</span>
            </Link>
          </div>
        </div>

        {/* Ilustrasi Karakter Ibu Hamil di Banner */}
        <div className="z-10 flex-shrink-0">
          <PregnantMotherIllustration className="w-44 h-44 sm:w-56 sm:h-56" />
        </div>

        {/* Glowing Accent */}
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-72 h-72 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none"></div>
      </div>

      {/* Kartu Metrik Ringkas (KPI) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Total Skrining
            </span>
            <span className="text-xl font-black text-slate-900">{stats.total} Bumil</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Risiko Tinggi (P01)
            </span>
            <span className="text-xl font-black text-rose-600">{stats.tinggi} Kasus</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Risiko Sedang (P02)
            </span>
            <span className="text-xl font-black text-amber-600">{stats.sedang} Kasus</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Pertumbuhan Optimal
            </span>
            <span className="text-xl font-black text-emerald-600">{stats.rendah} Bumil</span>
          </div>
        </div>
      </div>

      {/* Tabel Log Rekam Medis Terbaru */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <span>Daftar Rekam Medis Skrining Bumil</span>
              </h3>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  dbConnected === true
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : dbConnected === false
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <Database className="w-3 h-3" />
                {dbConnected === true
                  ? 'MongoDB Atlas Terhubung'
                  : dbConnected === false
                  ? 'Mode Fallback Lokal'
                  : 'Menghubungkan MongoDB...'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Data hasil inferensi pakar tersimpan di database untuk pemantauan terpadu di Puskesmas
            </p>
          </div>

          {/* Filter & Search */}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <div className="relative text-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Cari nama / kode..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <select
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value)}
              className="text-xs py-1.5 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none"
            >
              <option value="ALL">Semua Risiko</option>
              <option value="Tinggi">Risiko Tinggi</option>
              <option value="Sedang">Risiko Sedang</option>
              <option value="Rendah">Risiko Rendah</option>
            </select>
            <button
              type="button"
              onClick={() => refreshData()}
              disabled={isLoadingData}
              title="Muat Ulang dari MongoDB"
              className="text-xs py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isLoadingData ? 'animate-spin' : ''}`} />
              <span>Segarkan</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="text-xs py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Cetak</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">No. Rekam</th>
                <th className="py-3 px-4">Nama Ibu Hamil</th>
                <th className="py-3 px-4">Gestasi</th>
                <th className="py-3 px-4">LiLA (cm)</th>
                <th className="py-3 px-4">Hb (g/dL)</th>
                <th className="py-3 px-4">Kategori Risiko</th>
                <th className="py-3 px-4">Keyakinan (CF)</th>
                <th className="py-3 px-4">Tgl Periksa</th>
                <th className="py-3 px-4 text-right print:hidden">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredPatients.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-slate-400">
                    Tidak ada catatan rekam medis yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredPatients.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-slate-500">{item.id}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{item.nama}</td>
                    <td className="py-3 px-4">{item.usiaKehamilan} mg</td>
                    <td className="py-3 px-4">
                      <span
                        className={item.lila < 23.5 ? 'text-rose-600 font-bold' : 'text-slate-800'}
                      >
                        {item.lila} cm
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={item.hb < 11.0 ? 'text-amber-600 font-bold' : 'text-slate-800'}
                      >
                        {item.hb}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full font-bold text-[10px] ${
                          item.kategori.includes('Tinggi')
                            ? 'bg-rose-100 text-rose-700'
                            : item.kategori.includes('Sedang')
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {item.kategori}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600">{item.cf}</td>
                    <td className="py-3 px-4 text-slate-500">{item.tanggal}</td>
                    <td className="py-3 px-4 text-right print:hidden">
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item.id, item.nama)}
                        title="Hapus Rekam Medis"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 bg-slate-50/60 border-t border-slate-200 text-right">
          <span className="text-[11px] text-slate-500">
            Menampilkan {filteredPatients.length} dari {patientsList.length} total rekaman ibu hamil.
          </span>
        </div>
      </div>
    </main>
  );
}
