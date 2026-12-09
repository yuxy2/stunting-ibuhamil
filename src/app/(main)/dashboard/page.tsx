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
  Eye,
  Heart,
  HeartHandshake,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import PregnantMotherIllustration from '@/components/PregnantMotherIllustration';
import { useStunting } from '@/context/StuntingContext';
import { PatientRecord } from '@/types/stunting';

export default function DashboardPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    authReady,
    currentUser,
    patientsList,
    caseList,
    dbConnected,
    isLoadingData,
    refreshData,
    deleteMedicalRecord,
    triggerNotification,
  } = useStunting();

  const [searchFilter, setSearchFilter] = useState<string>('');
  const [kategoriFilter, setKategoriFilter] = useState<string>('ALL');
  const [selectedPatient, setSelectedPatient] = useState<PatientRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && !isAuthenticated) {
      triggerNotification('Silakan login terlebih dahulu untuk mengakses Dashboard Rekam Medis.');
      router.replace('/login?next=/dashboard');
    }
  }, [authReady, isAuthenticated, router, triggerNotification]);

  // Tutup modal dengan tombol Escape untuk aksesibilitas keyboard
  useEffect(() => {
    if (!selectedPatient) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPatient(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPatient]);

  const filteredPatients = useMemo(() => {
    return patientsList.filter((p) => {
      const matchSearch =
        p.nama.toLowerCase().includes(searchFilter.toLowerCase()) ||
        p.id.toLowerCase().includes(searchFilter.toLowerCase());
      const matchKat =
        kategoriFilter === 'ALL' ||
        (kategoriFilter === 'Rendah'
          ? p.kategori.includes('Rendah') || p.kategori.includes('Optimal')
          : p.kategori.includes(kategoriFilter));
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

  const resolvePatientSolution = (p: PatientRecord): string => {
    if (p.solusi) return p.solusi;
    const matchedCase = caseList.find((c) => {
      if (p.kategori.includes('Tinggi')) return c.kategori.includes('Tinggi');
      if (p.kategori.includes('Sedang')) return c.kategori.includes('Sedang');
      return c.kategori.includes('Rendah') || c.kategori.includes('Optimal');
    });
    return (
      matchedCase?.solusi ||
      'Lanjutkan pemantauan Antenatal Care (ANC) terpadu secara berkala di Puskesmas atau Posyandu.'
    );
  };

  const handleDelete = async (id: string, nama: string) => {
    setDeletingId(id);
    const ok = await deleteMedicalRecord(id);
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (selectedPatient?.id === id) {
      setSelectedPatient(null);
    }
    if (ok) {
      triggerNotification(`Rekam medis ${id} (${nama}) telah dihapus.`);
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
      {/* Welcome Banner dengan Aksi Utama Jelas */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-800 to-emerald-800 rounded-3xl p-6 sm:p-7 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="z-10 max-w-xl text-center md:text-left">
          <span className="text-[11px] font-bold bg-white/20 text-emerald-100 px-3 py-1 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5 mb-3 border border-white/10">
            <Heart className="w-3.5 h-3.5 text-rose-300 fill-rose-300 animate-pulse" />
            Puskesmas Sleman • Program 1.000 Hari Pertama Kehidupan
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-snug">
            Halo, {currentUser.nama}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-1.5 leading-relaxed">
            Pantau riwayat pemeriksaan kehamilan atau mulai skrining baru dalam 3 langkah mudah.
            Klik salah satu baris pasien di bawah untuk membaca detail rekomendasi gizinya.
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5 justify-center md:justify-start print:hidden">
            <Link
              href="/skrining"
              className="h-11 px-5 bg-white text-emerald-950 font-bold rounded-xl text-xs sm:text-sm shadow-md hover:bg-emerald-50 flex items-center justify-center space-x-2 transition-transform active:scale-95"
            >
              <Stethoscope className="w-4 h-4 text-emerald-700" />
              <span>Mulai Skrining Baru</span>
            </Link>
            <Link
              href="/pengetahuan"
              className="h-11 px-4 bg-emerald-800/80 hover:bg-emerald-700/80 text-white font-semibold rounded-xl text-xs sm:text-sm border border-white/15 flex items-center justify-center space-x-1.5 transition-colors"
            >
              <BookOpen className="w-4 h-4 text-emerald-300" />
              <span>Lihat Basis Pengetahuan</span>
            </Link>
          </div>
        </div>

        <div className="z-10 flex-shrink-0 hidden sm:block">
          <PregnantMotherIllustration className="w-44 h-44 sm:w-52 sm:h-52" />
        </div>

        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-72 h-72 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none"></div>
      </div>

      {/* Kartu Metrik Ringkas (KPI) — Bisa Diklik Langsung untuk Memfilter Tabel! */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => setKategoriFilter('ALL')}
            className={`bg-white p-4 rounded-2xl border text-left shadow-xs flex items-center space-x-3.5 transition-all cursor-pointer ${
              kategoriFilter === 'ALL'
                ? 'border-blue-500 ring-2 ring-blue-500/15'
                : 'border-slate-200/80 hover:border-blue-300'
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                Semua Data
              </span>
              <span className="text-xl font-black text-slate-900">{stats.total} Bumil</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setKategoriFilter(kategoriFilter === 'Tinggi' ? 'ALL' : 'Tinggi')}
            className={`bg-white p-4 rounded-2xl border text-left shadow-xs flex items-center space-x-3.5 transition-all cursor-pointer ${
              kategoriFilter === 'Tinggi'
                ? 'border-rose-500 ring-2 ring-rose-500/15'
                : 'border-slate-200/80 hover:border-rose-300'
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                Risiko Tinggi
              </span>
              <span className="text-xl font-black text-rose-600">{stats.tinggi} Kasus</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setKategoriFilter(kategoriFilter === 'Sedang' ? 'ALL' : 'Sedang')}
            className={`bg-white p-4 rounded-2xl border text-left shadow-xs flex items-center space-x-3.5 transition-all cursor-pointer ${
              kategoriFilter === 'Sedang'
                ? 'border-amber-500 ring-2 ring-amber-500/15'
                : 'border-slate-200/80 hover:border-amber-300'
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                Risiko Sedang
              </span>
              <span className="text-xl font-black text-amber-600">{stats.sedang} Kasus</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setKategoriFilter(kategoriFilter === 'Rendah' ? 'ALL' : 'Rendah')}
            className={`bg-white p-4 rounded-2xl border text-left shadow-xs flex items-center space-x-3.5 transition-all cursor-pointer ${
              kategoriFilter === 'Rendah'
                ? 'border-emerald-500 ring-2 ring-emerald-500/15'
                : 'border-slate-200/80 hover:border-emerald-300'
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                Kondisi Optimal
              </span>
              <span className="text-xl font-black text-emerald-600">{stats.rendah} Bumil</span>
            </div>
          </button>
        </div>

        {/* Bar Distribusi Visual Sekilas */}
        {stats.total > 0 && (
          <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-2.5 text-[11px] text-slate-500">
            <span className="font-semibold text-slate-700 shrink-0">Proporsi Risiko:</span>
            <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
              {stats.tinggi > 0 && (
                <div
                  className="bg-rose-500 h-full transition-all duration-500"
                  style={{ width: `${(stats.tinggi / stats.total) * 100}%` }}
                  title={`Risiko Tinggi: ${stats.tinggi}`}
                />
              )}
              {stats.sedang > 0 && (
                <div
                  className="bg-amber-400 h-full transition-all duration-500"
                  style={{ width: `${(stats.sedang / stats.total) * 100}%` }}
                  title={`Risiko Sedang: ${stats.sedang}`}
                />
              )}
              {stats.rendah > 0 && (
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{ width: `${(stats.rendah / stats.total) * 100}%` }}
                  title={`Optimal: ${stats.rendah}`}
                />
              )}
            </div>
            <span className="shrink-0">
              Klik kartu di atas untuk memfilter cepat
            </span>
          </div>
        )}
      </div>

      {/* Tabel Log Rekam Medis */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <span>Daftar Rekam Medis Skrining</span>
              </h2>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                  dbConnected === true
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : dbConnected === false
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <Database className="w-3 h-3" />
                {dbConnected === true
                  ? 'Tersimpan di MongoDB'
                  : dbConnected === false
                  ? 'Mode Lokal'
                  : 'Memuat...'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik baris pasien untuk membuka rincian hasil pemeriksaan dan anjuran gizi.
            </p>
          </div>

          {/* Filter & Search */}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <div className="relative text-xs flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                aria-label="Cari nama atau nomor rekam medis"
                placeholder="Cari nama ibu / PAS-..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full sm:w-52 h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {kategoriFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setKategoriFilter('ALL')}
                className="h-9 px-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>Filter: {kategoriFilter}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => refreshData()}
              disabled={isLoadingData}
              title="Muat Ulang Data"
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-slate-500 ${isLoadingData ? 'animate-spin' : ''}`}
              />
              <span>Segarkan</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Cetak</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">No. Rekam</th>
                <th className="py-3 px-4">Nama Ibu Hamil</th>
                <th className="py-3 px-4">Kehamilan</th>
                <th className="py-3 px-4">LiLA</th>
                <th className="py-3 px-4">Hb Darah</th>
                <th className="py-3 px-4">Status Risiko</th>
                <th className="py-3 px-4">Keyakinan</th>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4 text-right print:hidden">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredPatients.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-10 space-y-2">
                    <p className="text-slate-500 font-medium">
                      Belum ada data rekam medis yang cocok dengan pencarian Anda.
                    </p>
                    {(searchFilter || kategoriFilter !== 'ALL') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchFilter('');
                          setKategoriFilter('ALL');
                        }}
                        className="text-emerald-600 font-bold hover:underline cursor-pointer"
                      >
                        Tampilkan semua rekam medis
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredPatients.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedPatient(item)}
                    className="hover:bg-emerald-50/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-500">
                      {item.id}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">{item.nama}</td>
                    <td className="py-3.5 px-4">{item.usiaKehamilan} minggu</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={item.lila < 23.5 ? 'text-rose-600 font-bold' : 'text-slate-800'}
                      >
                        {item.lila} cm
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={
                          item.hb < 9.0
                            ? 'text-rose-600 font-bold'
                            : item.hb < 11.0
                            ? 'text-amber-600 font-bold'
                            : 'text-slate-800'
                        }
                      >
                        {item.hb} g/dL
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full font-bold text-[11px] ${
                          item.kategori.includes('Tinggi')
                            ? 'bg-rose-100 text-rose-800'
                            : item.kategori.includes('Sedang')
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {item.kategori}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-700">{item.cf}</td>
                    <td className="py-3.5 px-4 text-slate-500">{item.tanggal}</td>
                    <td
                      className="py-3.5 px-4 text-right print:hidden"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => handleDelete(item.id, item.nama)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] cursor-pointer"
                          >
                            {deletingId === item.id ? '...' : 'Ya, Hapus'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedPatient(item)}
                            title="Lihat Detail & Saran Gizi"
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            title="Hapus Rekam Medis"
                            aria-label={`Hapus rekam medis ${item.nama}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3.5 bg-slate-50/60 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Klik pada baris mana pun untuk membaca rekomendasi gizi lengkap.</span>
          <span>
            Menampilkan <strong>{filteredPatients.length}</strong> dari{' '}
            <strong>{patientsList.length}</strong> data
          </span>
        </div>
      </div>

      {/* Modal Detail Rekam Medis & Saran Gizi Pasien */}
      {selectedPatient && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-detail-title"
          onClick={() => setSelectedPatient(null)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden"
          >
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  {selectedPatient.id} • {selectedPatient.tanggal}
                </span>
                <h3 id="modal-detail-title" className="text-lg font-black text-slate-900 mt-1.5">
                  {selectedPatient.nama}
                </h3>
                <p className="text-xs text-slate-500">
                  Usia {selectedPatient.usia} tahun • Kehamilan {selectedPatient.usiaKehamilan}{' '}
                  minggu
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                aria-label="Tutup detail rekam medis"
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 text-xs sm:text-sm max-h-[75vh] overflow-y-auto">
              {/* Status Risiko */}
              <div
                className={`p-4 rounded-2xl border ${
                  selectedPatient.kategori.includes('Tinggi')
                    ? 'bg-rose-50 border-rose-200 text-rose-950'
                    : selectedPatient.kategori.includes('Sedang')
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                }`}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-75 block">
                  Hasil Klasifikasi Pakar
                </span>
                <div className="text-base font-black mt-0.5">{selectedPatient.kategori}</div>
                <div className="text-xs mt-1 font-semibold">
                  Keyakinan Pakar (CF): {selectedPatient.cf}
                  {selectedPatient.cbrSimilarity
                    ? ` • Kemiripan Kasus (CBR): ${selectedPatient.cbrSimilarity}`
                    : ''}
                </div>
              </div>

              {/* Parameter Fisik */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-500 block">LiLA</span>
                  <span
                    className={`font-bold text-sm ${
                      selectedPatient.lila < 23.5 ? 'text-rose-600' : 'text-slate-900'
                    }`}
                  >
                    {selectedPatient.lila} cm
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-500 block">Hb Darah</span>
                  <span
                    className={`font-bold text-sm ${
                      selectedPatient.hb < 11.0 ? 'text-amber-600' : 'text-slate-900'
                    }`}
                  >
                    {selectedPatient.hb} g/dL
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-500 block">Tinggi Badan</span>
                  <span className="font-bold text-sm text-slate-900">
                    {selectedPatient.tinggiBadan ? `${selectedPatient.tinggiBadan} cm` : '-'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-500 block">Berat Badan</span>
                  <span className="font-bold text-sm text-slate-900">
                    {selectedPatient.beratBadan ? `${selectedPatient.beratBadan} kg` : '-'}
                  </span>
                </div>
              </div>

              {selectedPatient.keluhan && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-bold text-slate-700 block mb-0.5">Keluhan Tercatat:</span>
                  <p className="text-slate-600">{selectedPatient.keluhan}</p>
                </div>
              )}

              {/* Solusi & Intervensi Gizi */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-emerald-950">
                  <HeartHandshake className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Rekomendasi Tindakan &amp; Gizi Maternal</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {resolvePatientSolution(selectedPatient)}
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
