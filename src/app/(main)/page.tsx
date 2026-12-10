'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  HeartHandshake,
  HelpCircle,
  Info,
  LayoutDashboard,
  LogIn,
  ShieldAlert,
  Sliders,
  Sparkles,
  Stethoscope,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import PregnantMotherIllustration from '@/components/PregnantMotherIllustration';
import ViewModeToggle from '@/components/ViewModeToggle';
import { useStunting } from '@/context/StuntingContext';

export default function LandingPage() {
  const { isAuthenticated, viewMode } = useStunting();
  const isAwam = viewMode === 'awam';

  const skriningHref = isAuthenticated ? '/skrining' : '/login?next=/skrining';
  const registerHref = isAuthenticated ? '/skrining' : '/login?mode=register&next=/skrining';

  return (
    <main className="flex-1 w-full flex flex-col">
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-emerald-950 via-slate-900 to-slate-900 text-white py-16 lg:py-24 relative overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-10 w-80 h-80 bg-teal-500/15 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-bold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sistem Pakar Kecerdasan Buatan Terpadu</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              {isAwam
                ? 'Kawal Si Kecil Tumbuh Sehat Bebas Stunting Sejak Dalam Kandungan'
                : 'Sistem Pakar Deteksi Dini Risiko Stunting Ibu Hamil'}
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              {isAwam
                ? 'Cek kondisi gizi kehamilan dengan mudah menggunakan catatan Buku Pink (Buku KIA) dalam 4 langkah singkat. Dapatkan panduan makan sehat dan checklist kontrol untuk dibawa ke Bidan.'
                : 'Deteksi dini Kurang Energi Kronis (KEK), anemia gestasional, dan faktor risiko intrauterin menggunakan kombinasi tervalidasi Rule-Based Certainty Factor (R01–R13) dan Weighted Nearest Neighbor CBR (C01–C15).'}
            </p>

            {/* Pilihan Mode Tampilan Ganda langsung di Halaman Awal */}
            <div className="pt-1 flex flex-col items-center lg:items-start gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Pilih Mode Tampilan Sesuai Kebutuhan Anda:
              </span>
              <ViewModeToggle theme="dark" />
            </div>

            <div className="pt-2 flex flex-wrap gap-3.5 justify-center lg:justify-start">
              {isAuthenticated ? (
                <>
                  <Link
                    href="/skrining"
                    className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-xl text-xs sm:text-sm shadow-xl flex items-center space-x-2 transition-transform active:scale-95"
                  >
                    <Stethoscope className="w-4 h-4 text-slate-950" />
                    <span>Lanjutkan Skrining Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    href="/dashboard"
                    className="px-5 py-3 bg-slate-800/90 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs sm:text-sm border border-slate-700 shadow-md flex items-center space-x-2 transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4 text-emerald-400" />
                    <span>Buka Dashboard</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href={registerHref}
                    className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-xl text-xs sm:text-sm shadow-xl flex items-center space-x-2 transition-transform active:scale-95"
                  >
                    <UserPlus className="w-4 h-4 text-slate-950" />
                    <span>Daftar &amp; Mulai Deteksi</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    href="/login"
                    className="px-5 py-3 bg-slate-800/90 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs sm:text-sm border border-slate-700 shadow-md flex items-center space-x-2 transition-colors"
                  >
                    <LogIn className="w-4 h-4 text-emerald-400" />
                    <span>Masuk Akun</span>
                  </Link>
                </>
              )}
            </div>

            {/* Ringkasan Nilai Keunggulan */}
            <div className="pt-4 grid grid-cols-3 gap-3 max-w-lg mx-auto lg:mx-0 border-t border-slate-800 text-center lg:text-left">
              <div>
                <div className="text-xl sm:text-2xl font-black text-emerald-400">1.000 HPK</div>
                <div className="text-[11px] text-slate-400">Fokus Masa Emas</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-teal-400">Hybrid AI</div>
                <div className="text-[11px] text-slate-400">CBR &amp; Certainty Factor</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-rose-400">95%+</div>
                <div className="text-[11px] text-slate-400">Validitas Pakar Medis</div>
              </div>
            </div>
          </div>

          {/* Karakter Ilustrasi Ibu Hamil di Hero */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative">
              <div className="w-64 h-64 sm:w-80 sm:h-80 bg-gradient-to-tr from-emerald-500/20 to-teal-400/20 rounded-full blur-2xl absolute -inset-4"></div>
              <PregnantMotherIllustration className="w-64 h-64 sm:w-80 sm:h-80" />
            </div>
          </div>
        </div>
      </section>

      {/* Mitra Faskes & Objek Penelitian */}
      <section className="bg-white border-y border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 block">
                Objek Penelitian &amp; Mitra Validasi
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">
                Unit Pelayanan KIA Puskesmas Wilayah Kabupaten Sleman
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xl">
                Basis pengetahuan dan data kasus riwayat masa lalu diselaraskan langsung dengan
                pedoman Antenatal Care (ANC) terpadu Dinas Kesehatan dan standar Buku KIA Kementerian
                Kesehatan RI.
              </p>
            </div>

            <div className="flex items-center space-x-3 bg-slate-50 border border-slate-200 p-3.5 rounded-2xl shrink-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-slate-900 block">Unit KIA &amp; Posyandu Sleman</span>
                <span className="text-[11px] text-slate-500">D.I. Yogyakarta 55581</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tutorial / Cara Penggunaan Aplikasi (4 Langkah Praktis) */}
      <section id="cara-kerja" className="py-14 bg-slate-50 border-b border-slate-200 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 bg-emerald-100/60 px-3 py-1 rounded-full border border-emerald-200">
              Panduan Praktis
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Cara Penggunaan Aplikasi Ini
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Panduan langkah demi langkah cara mengoperasikan sistem pakar untuk mendeteksi risiko
              stunting janin secara terstruktur dan aman.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Langkah 1 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative space-y-3 hover:border-emerald-300 hover:shadow-md transition-all group">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                  Step 1
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                  Buat Akun / Login
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Masuk Akun &amp; Isi Antropometri</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Daftar akun baru atau masuk ke dalam sistem, lalu buka menu{' '}
                <strong>Skrining Ibu Hamil</strong> untuk mengisi usia kehamilan, LiLA, dan kadar
                Hb.
              </p>
              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1">
                <Info className="w-3 h-3 text-emerald-500 shrink-0" />
                <span>Data disesuaikan dengan Buku KIA</span>
              </div>
            </div>

            {/* Langkah 2 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative space-y-3 hover:border-teal-300 hover:shadow-md transition-all group">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-teal-600 text-white font-black text-xs flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                  Step 2
                </div>
                <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">
                  Pilih Gejala
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-teal-600 shrink-0" />
                <span>Pilih Kondisi yang Dialami</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pada daftar 15 indikator tervalidasi (`G01`–`G15`), pilih tingkat keyakinan (
                <em>Ya / Pasti, Tidak Tahu / Belum Lab,</em> atau <em>Tidak</em>) sesuai kondisi
                kehamilan yang dirasakan.
              </p>
              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1">
                <Sliders className="w-3 h-3 text-teal-500 shrink-0" />
                <span>Pilih beberapa gejala untuk akurasi tinggi</span>
              </div>
            </div>

            {/* Langkah 3 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative space-y-3 hover:border-indigo-300 hover:shadow-md transition-all group">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-black text-xs flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                  Step 3
                </div>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                  Hasil Otomatis
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Lihat Hasil Deteksi &amp; Skor Keyakinan</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sistem memproses data secara real-time untuk menyajikan kategori risiko
                (P01/P02/P03), persentase kepastian Certainty Factor, dan kemiripan kasus rujukan
                (CBR).
              </p>
              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1">
                <Activity className="w-3 h-3 text-indigo-500 shrink-0" />
                <span>Dilengkapi rincian langkah rumus matematis</span>
              </div>
            </div>

            {/* Langkah 4 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative space-y-3 hover:border-rose-300 hover:shadow-md transition-all group">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-rose-600 text-white font-black text-xs flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                  Step 4
                </div>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md">
                  Tindakan
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <HeartHandshake className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Ikuti Saran Gizi &amp; Simpan Rekam Medis</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Baca anjuran asupan gizi serta rujukan medis yang direkomendasikan, lalu simpan hasil
                pemeriksaan ke dalam rekam medis database terpadu.
              </p>
              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-rose-500 shrink-0" />
                <span>Tersimpan aman di database terproteksi</span>
              </div>
            </div>
          </div>

          {/* Baris Bantuan Ringkas di Bawah Tutorial */}
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3 text-xs text-emerald-950">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold block">Privasi &amp; Keamanan Rekam Medis Terjaga</span>
                <span className="text-emerald-700">
                  Layanan skrining klinis dan dashboard rekam medis hanya dapat diakses setelah Anda
                  masuk ke akun resmi.
                </span>
              </div>
            </div>
            <Link
              href={skriningHref}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shrink-0 transition-transform active:scale-95 flex items-center space-x-1.5 shadow-sm"
            >
              {isAuthenticated ? (
                <>
                  <Stethoscope className="w-3.5 h-3.5" />
                  <span>Buka Form Skrining</span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Masuk untuk Skrining</span>
                </>
              )}
            </Link>
          </div>
        </div>
      </section>

      {/* Fitur Utama & Kategori Risiko */}
      <section id="kategori-risiko" className="py-14 bg-white scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
              Klasifikasi Tingkat Risiko
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Kategori Deteksi Dini Stunting Intrauterin
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-3">
              <div className="flex items-center space-x-2 text-rose-700 font-bold text-xs uppercase tracking-wider">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <span>P01 • Risiko Tinggi</span>
              </div>
              <h3 className="text-base font-bold text-rose-950">
                Komplikasi Gizi Ganda, Hb &lt; 10,0 g/dL, atau Infeksi
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Komplikasi gizi ganda (KEK + anemia / kenaikan BB lambat / riwayat BBLR), anemia
                sedang–berat (Hb &lt; 10,0 g/dL), atau infeksi/komorbid maternal. Wajib rujuk segera
                ke Dokter/RS &amp; PMT pangan lokal minimal 120 hari bila KEK.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-amber-200 bg-amber-50/40 space-y-3">
              <div className="flex items-center space-x-2 text-amber-800 font-bold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <span>P02 • Risiko Sedang</span>
              </div>
              <h3 className="text-base font-bold text-amber-950">
                Indikator Abnormal Tunggal atau ≥ 2 Faktor Minor
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                KEK murni tanpa komplikasi, anemia ringan (Hb 10,0–10,9 g/dL), kenaikan BB lambat
                tunggal, IMT kurus, atau ≥ 2 faktor minor. Terapi TTD 2×1/hari (evaluasi Hb 4
                minggu) &amp; PMT lokal 120 hari bila KEK.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-3">
              <div className="flex items-center space-x-2 text-emerald-800 font-bold text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>P03 • Risiko Rendah / Normal</span>
              </div>
              <h3 className="text-base font-bold text-emerald-950">Fisiologis Normal Maternal</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Seluruh parameter antropometri (LILA ≥ 23,5 cm, pertambahan BB sesuai kurva Buku
                KIA) dan biokimia darah (Hb ≥ 11,0 g/dL) normal. Lanjutkan pelayanan ANC terpadu
                rutin, TTD/MMS, dan gizi kaya protein hewani.
              </p>
            </div>
          </div>

          {/* Call to action bawah */}
          <div className="bg-gradient-to-r from-emerald-900 to-teal-900 rounded-3xl p-8 text-white text-center sm:text-left flex flex-col sm:flex-row justify-between items-center gap-6 shadow-xl">
            <div>
              <h3 className="text-lg sm:text-xl font-bold">
                Siap Melakukan Skrining Kesehatan Ibu Hamil?
              </h3>
              <p className="text-xs sm:text-sm text-emerald-200 mt-1">
                Masuk atau daftarkan akun Anda terlebih dahulu untuk memulai pemeriksaan pakar dan
                menyimpan riwayat rekam medis.
              </p>
            </div>
            <Link
              href={skriningHref}
              className="px-6 py-3 bg-white text-emerald-950 font-bold rounded-xl text-xs sm:text-sm shadow-md hover:bg-emerald-50 shrink-0 transition-transform active:scale-95 flex items-center space-x-2"
            >
              {isAuthenticated ? (
                <>
                  <Stethoscope className="w-4 h-4 text-emerald-700" />
                  <span>Buka Menu Skrining</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 text-emerald-700" />
                  <span>Masuk &amp; Mulai Skrining</span>
                </>
              )}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
