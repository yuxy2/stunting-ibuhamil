'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookmarkPlus,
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
  Shield,
  ShieldAlert,
  Stethoscope,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import PregnantMotherIllustration from '@/components/PregnantMotherIllustration';
import ViewModeToggle from '@/components/ViewModeToggle';
import { getTrimesterFromWeeks, MASTER_DIAGNOSIS } from '@/data/knowledge-base';
import { useStunting } from '@/context/StuntingContext';
import { DiagnosisCode, PatientRecord } from '@/types/stunting';

export default function DashboardPage() {
  const router = useRouter();
  const {
    viewMode,
    isAuthenticated,
    isStaff,
    authReady,
    currentUser,
    patientsList,
    caseList,
    dbConnected,
    isLoadingData,
    refreshData,
    deleteMedicalRecord,
    retainCaseToCBR,
    triggerNotification,
  } = useStunting();

  const [searchFilter, setSearchFilter] = useState<string>('');
  const [kategoriFilter, setKategoriFilter] = useState<string>('ALL');
  const [selectedPatient, setSelectedPatient] = useState<PatientRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [retainingPatientId, setRetainingPatientId] = useState<string | null>(null);

  // Modal Tambah Akun Petugas KIA (khusus Petugas KIA)
  const [showAddStaffModal, setShowAddStaffModal] = useState<boolean>(false);
  const [staffForm, setStaffForm] = useState({ nama: '', email: '', password: '' });
  const [staffSubmitting, setStaffSubmitting] = useState<boolean>(false);
  const [staffError, setStaffError] = useState<string>('');

  useEffect(() => {
    if (authReady && !isAuthenticated) {
      triggerNotification('Silakan login terlebih dahulu untuk mengakses halaman ini.');
      router.replace('/login?next=/dashboard');
    }
  }, [authReady, isAuthenticated, router, triggerNotification]);

  useEffect(() => {
    if (!selectedPatient && !showAddStaffModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPatient(null);
        setShowAddStaffModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPatient, showAddStaffModal]);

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
    if (!isStaff) return;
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

  const handleCreateStaff = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStaffError('');
    setStaffSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namaIbu: staffForm.nama,
          email: staffForm.email,
          password: staffForm.password,
          createAsStaff: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStaffError(data.message || 'Gagal menambahkan akun petugas.');
        return;
      }
      setShowAddStaffModal(false);
      setStaffForm({ nama: '', email: '', password: '' });
      triggerNotification(`Akun Petugas KIA untuk ${data.user.nama} berhasil ditambahkan!`);
    } catch {
      setStaffError('Gagal menghubungi server.');
    } finally {
      setStaffSubmitting(false);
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
            Halaman ini hanya dapat diakses oleh pengguna yang telah masuk ke sistem.
          </p>
        </div>
      </main>
    );
  }

  const isAwam = viewMode === 'awam';
  const latestOwnRecord = !isStaff && patientsList.length > 0 ? patientsList[0] : null;
  const latestDiagCode: DiagnosisCode = latestOwnRecord
    ? latestOwnRecord.kodeDiagnosis ||
      (latestOwnRecord.kategori.includes('Tinggi')
        ? 'P01'
        : latestOwnRecord.kategori.includes('Sedang')
        ? 'P02'
        : 'P03')
    : 'P03';
  const latestDiagInfo = MASTER_DIAGNOSIS[latestDiagCode];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-6">
      {/* Banner Sesuai Role Pengguna */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-800 to-emerald-800 rounded-3xl p-6 sm:p-7 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="z-10 max-w-xl text-center md:text-left">
          <span className="text-[11px] font-bold bg-white/20 text-emerald-100 px-3 py-1 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5 mb-3 border border-white/10">
            {isStaff ? (
              <>
                <Shield className="w-3.5 h-3.5 text-emerald-300" />
                <span>Portal Resmi Petugas KIA • Puskesmas Sleman</span>
              </>
            ) : (
              <>
                <Heart className="w-3.5 h-3.5 text-rose-300 fill-rose-300 animate-pulse" />
                <span>Portal Kesehatan Kehamilan Pribadi • 1.000 HPK</span>
              </>
            )}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-snug">
            Halo, {currentUser.nama}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-1.5 leading-relaxed">
            {isStaff
              ? 'Anda memiliki akses penuh Petugas KIA untuk memantau seluruh rekam medis pasien, mengelola arsip Puskesmas, serta meninjau basis aturan pakar.'
              : 'Pantau riwayat pemeriksaan kehamilan pribadi Ibu secara aman. Data pemeriksaan Ibu bersifat rahasia dan tidak dapat dilihat oleh pasien lain.'}
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5 justify-center md:justify-start print:hidden">
            <Link
              href="/skrining"
              className="h-11 px-5 bg-white text-emerald-950 font-bold rounded-xl text-xs sm:text-sm shadow-md hover:bg-emerald-50 flex items-center justify-center space-x-2 transition-transform active:scale-95"
            >
              <Stethoscope className="w-4 h-4 text-emerald-700" />
              <span>{isStaff ? 'Skrining Pasien Baru' : 'Cek Kehamilan Sekarang'}</span>
            </Link>

            {isStaff && (
              <>
                <Link
                  href="/pengetahuan"
                  className="h-11 px-4 bg-emerald-800/80 hover:bg-emerald-700/80 text-white font-semibold rounded-xl text-xs sm:text-sm border border-white/15 flex items-center justify-center space-x-1.5 transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-emerald-300" />
                  <span>Basis Pengetahuan</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setStaffError('');
                    setShowAddStaffModal(true);
                  }}
                  className="h-11 px-4 bg-teal-950/60 hover:bg-teal-950/90 text-emerald-200 font-semibold rounded-xl text-xs sm:text-sm border border-emerald-400/30 flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-emerald-300" />
                  <span>+ Tambah Petugas KIA</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="z-10 flex-shrink-0 hidden sm:block">
          <PregnantMotherIllustration className="w-44 h-44 sm:w-52 sm:h-52" />
        </div>

        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-72 h-72 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none"></div>
      </div>

      {/* ========================================================= */}
      {/* TAMPILAN KHUSUS IBU HAMIL (PASIEN): KARTU RINGKASAN PRIBADI */}
      {/* ========================================================= */}
      {!isStaff && patientsList.length === 0 && !isLoadingData && (
        <div className="bg-white rounded-3xl border border-emerald-200 p-8 sm:p-10 text-center max-w-2xl mx-auto shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <Stethoscope className="w-8 h-8" />
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900">
            Belum Ada Riwayat Pemeriksaan Kehamilan
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            Siapkan catatan Buku KIA Ibu (ukuran LiLA, kadar Hb, dan berat badan), lalu mulai cek
            kondisi gizi kehamilan pertama Ibu dalam 3 langkah mudah.
          </p>
          <div className="pt-2">
            <Link
              href="/skrining"
              className="inline-flex h-11 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md items-center gap-2 transition-transform active:scale-95"
            >
              <span>Mulai Cek Kehamilan Pertama</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {latestOwnRecord && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Hasil Pemeriksaan Terakhir Ibu ({latestOwnRecord.tanggal})
              </span>
              <h2 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                {isAwam ? latestDiagInfo.judulAwam : latestOwnRecord.kategori}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
              <ViewModeToggle />
            </div>
          </div>

          {isAwam && (
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {latestDiagInfo.pesanEmpatik}
            </p>
          )}

          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <div className="flex items-center gap-2 font-bold text-emerald-950 text-xs sm:text-sm">
              <HeartHandshake className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                {isAwam
                  ? 'Checklist Praktis untuk Ibu:'
                  : `Anjuran Klinis (${latestDiagInfo.labelLengkap} • CF ${latestOwnRecord.cf}):`}
              </span>
            </div>
            {isAwam ? (
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc pl-5">
                {latestDiagInfo.checklistPraktis.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {resolvePatientSolution(latestOwnRecord)}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAMPILAN KHUSUS PETUGAS KIA: KPI ANALITIK SELURUH PASIEN */}
      {/* ========================================================= */}
      {isStaff && (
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
                  Total Pasien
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

          {stats.total > 0 && (
            <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-2.5 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700 shrink-0">Proporsi Risiko:</span>
              <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                {stats.tinggi > 0 && (
                  <div
                    className="bg-rose-500 h-full transition-all duration-500"
                    style={{ width: `${(stats.tinggi / stats.total) * 100}%` }}
                  />
                )}
                {stats.sedang > 0 && (
                  <div
                    className="bg-amber-400 h-full transition-all duration-500"
                    style={{ width: `${(stats.sedang / stats.total) * 100}%` }}
                  />
                )}
                {stats.rendah > 0 && (
                  <div
                    className="bg-emerald-500 h-full transition-all duration-500"
                    style={{ width: `${(stats.rendah / stats.total) * 100}%` }}
                  />
                )}
              </div>
              <span className="shrink-0">Klik kartu di atas untuk memfilter cepat</span>
            </div>
          )}
        </div>
      )}

      {/* Tabel Rekam Medis (Tampil untuk Petugas KIA, atau untuk Ibu Hamil jika sudah punya >= 1 riwayat) */}
      {(isStaff || patientsList.length > 0) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  <span>
                    {isStaff
                      ? 'Daftar Seluruh Rekam Medis Pasien Puskesmas'
                      : 'Riwayat Pemeriksaan Kehamilan Saya'}
                  </span>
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
                    ? 'Tersimpan Aman'
                    : dbConnected === false
                    ? 'Mode Lokal'
                    : 'Memuat...'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik salah satu baris pemeriksaan untuk membuka detail lengkap dan saran gizi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              {isStaff && (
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
              )}

              {isStaff && kategoriFilter !== 'ALL' && (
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
                        Tidak ditemukan data yang sesuai dengan filter.
                      </p>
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
                          className={
                            item.lila < 23.5 ? 'text-rose-600 font-bold' : 'text-slate-800'
                          }
                        >
                          {item.lila} cm
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={
                            item.hb < 10.0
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
                        {isStaff && confirmDeleteId === item.id ? (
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
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Detail</span>
                            </button>
                            {isStaff && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                title="Hapus Rekam Medis (Khusus Petugas KIA)"
                                aria-label={`Hapus rekam medis ${item.nama}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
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
              Total <strong>{filteredPatients.length}</strong> catatan pemeriksaan
            </span>
          </div>
        </div>
      )}

      {/* Modal Detail Rekam Medis */}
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

              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-emerald-950">
                  <HeartHandshake className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Protokol Tindak Lanjut Klinis</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {resolvePatientSolution(selectedPatient)}
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5 print:hidden">
              <div>
                {isStaff && (
                  <button
                    type="button"
                    disabled={
                      Boolean(selectedPatient.retainedCaseId) ||
                      retainingPatientId === selectedPatient.id
                    }
                    onClick={async () => {
                      const kelas: DiagnosisCode =
                        selectedPatient.kodeDiagnosis ||
                        (selectedPatient.kategori.includes('Tinggi')
                          ? 'P01'
                          : selectedPatient.kategori.includes('Sedang')
                          ? 'P02'
                          : 'P03');
                      setRetainingPatientId(selectedPatient.id);
                      try {
                        const created = await retainCaseToCBR({
                          namaKasus: `${selectedPatient.nama} (${
                            selectedPatient.trimester ||
                            getTrimesterFromWeeks(selectedPatient.usiaKehamilan)
                          } - ${MASTER_DIAGNOSIS[kelas].nama})`,
                          usiaIbu: selectedPatient.usia,
                          trimester:
                            selectedPatient.trimester ||
                            getTrimesterFromWeeks(selectedPatient.usiaKehamilan),
                          usiaKehamilan: selectedPatient.usiaKehamilan,
                          lila: selectedPatient.lila,
                          hb: selectedPatient.hb,
                          gejalaIds: selectedPatient.gejalaAktif || [],
                          kelas,
                          patientRecordId: selectedPatient.id,
                        });
                        setSelectedPatient((prev) =>
                          prev ? { ...prev, retainedCaseId: created.id } : null
                        );
                        triggerNotification(
                          `Pasien berhasil di-Retain ke Basis Kasus CBR sebagai ${created.id}!`
                        );
                      } catch (err) {
                        triggerNotification(
                          err instanceof Error ? err.message : 'Gagal Retain kasus.'
                        );
                      } finally {
                        setRetainingPatientId(null);
                      }
                    }}
                    className="h-10 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {retainingPatientId === selectedPatient.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <BookmarkPlus className="w-4 h-4" />
                    )}
                    <span>
                      {selectedPatient.retainedCaseId
                        ? `Sudah Di-Retain (${selectedPatient.retainedCaseId})`
                        : '+ Retain ke Basis Kasus CBR'}
                    </span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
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
        </div>
      )}

      {/* Modal Tambah Akun Petugas KIA Baru (Hanya untuk Petugas KIA) */}
      {isStaff && showAddStaffModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-staff-title"
          onClick={() => setShowAddStaffModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  Manajemen Hak Akses
                </span>
                <h3 id="modal-staff-title" className="text-base font-black text-slate-900 mt-1">
                  Tambah Akun Petugas KIA / Bidan
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddStaffModal(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="p-5 space-y-3.5 text-xs">
              {staffError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{staffError}</span>
                </div>
              )}

              <div>
                <label htmlFor="staff-nama" className="block font-bold text-slate-700 mb-1">
                  Nama Lengkap Petugas / Bidan
                </label>
                <input
                  id="staff-nama"
                  type="text"
                  required
                  placeholder="Contoh: Bidan Rina, A.Md.Keb"
                  value={staffForm.nama}
                  onChange={(e) => setStaffForm({ ...staffForm, nama: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="staff-email" className="block font-bold text-slate-700 mb-1">
                  Email Login Petugas
                </label>
                <input
                  id="staff-email"
                  type="text"
                  required
                  placeholder="Contoh: bidan.rina@puskesmas-kia.id"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="staff-pass" className="block font-bold text-slate-700 mb-1">
                  Kata Sandi Awal (Minimal 6 karakter)
                </label>
                <input
                  id="staff-pass"
                  type="password"
                  required
                  minLength={6}
                  placeholder="Buat kata sandi petugas"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(false)}
                  className="h-10 px-4 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={staffSubmitting}
                  className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {staffSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <UserPlus className="w-4 h-4" />
                  )}
                  <span>Simpan Akun Petugas</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
