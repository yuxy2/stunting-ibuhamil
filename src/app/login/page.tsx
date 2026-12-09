'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Baby,
  Calendar,
  Eye,
  EyeOff,
  Home,
  Info,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Stethoscope,
  User,
  UserPlus,
} from 'lucide-react';
import PregnantMotherIllustration from '@/components/PregnantMotherIllustration';
import { useStunting } from '@/context/StuntingContext';

function getSafeNextPath(rawNext: string | null, fallback: string): string {
  if (rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//')) {
    return rawNext;
  }
  return fallback;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setPasien, loginUser, registerUser, triggerNotification } = useStunting();

  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const nextParam = searchParams.get('next');

  const [authMode, setAuthMode] = useState<'login' | 'register'>(initialMode);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const [authForm, setAuthForm] = useState({
    role: 'Ibu Hamil (Pasien)' as 'Ibu Hamil (Pasien)' | 'Petugas KIA Puskesmas',
    namaIbu: '',
    umur: '',
    anakKe: '1',
    email: '',
    password: '',
    rememberMe: true,
  });

  const isMotherRole = authForm.role === 'Ibu Hamil (Pasien)';

  const handleAuthSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      if (authMode === 'login') {
        const result = await loginUser(authForm.email, authForm.password);
        if (!result.ok) {
          setErrorMsg(result.message || 'Gagal masuk ke sistem.');
          return;
        }
        triggerNotification(`Selamat datang kembali, ${result.user?.nama || 'Pengguna'}!`);
        router.push(getSafeNextPath(nextParam, '/dashboard'));
      } else {
        const result = await registerUser({
          namaIbu: authForm.namaIbu,
          umur: isMotherRole ? authForm.umur : 28,
          anakKe: isMotherRole ? authForm.anakKe : 1,
          role: authForm.role,
          email: authForm.email,
          password: authForm.password,
        });

        if (!result.ok || !result.user) {
          setErrorMsg(result.message || 'Gagal mendaftarkan akun.');
          return;
        }

        if (isMotherRole) {
          setPasien((prev) => ({
            ...prev,
            nama: result.user!.nama,
            usia: result.user!.umur,
          }));
        }

        triggerNotification(
          `Akun berhasil dibuat! Selamat datang ${result.user.nama}.`
        );
        router.push(
          getSafeNextPath(nextParam, isMotherRole ? '/skrining' : '/dashboard')
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 flex flex-col justify-center items-center px-4 py-8 text-slate-100 font-sans">
      <div className="max-w-4xl w-full bg-slate-900/90 backdrop-blur-xl border border-slate-700/60 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="absolute -top-16 -right-16 w-56 h-56 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-teal-500/20 rounded-full blur-3xl pointer-events-none"></div>

        {/* Kolom Kiri: Ilustrasi Karakter & Branding */}
        <div className="md:col-span-5 flex flex-col items-center text-center border-b md:border-b-0 md:border-r border-slate-800 pb-6 md:pb-0 md:pr-6">
          <div className="relative mb-3">
            <PregnantMotherIllustration className="w-44 h-44 sm:w-52 sm:h-52" />
          </div>
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold tracking-widest uppercase bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-400/30">
              Pencegahan Prenatal 1.000 HPK
            </span>
            <h2 className="text-lg font-bold text-white pt-2">Kawal Generasi Bebas Stunting</h2>
            <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
              Cukup siapkan catatan Buku KIA Anda. Sistem otomatis mendeteksi risiko gizi kehamilan
              dalam hitungan detik.
            </p>
          </div>
        </div>

        {/* Kolom Kanan: Form */}
        <div className="md:col-span-7">
          <div className="flex justify-between items-center mb-4">
            <div>
              <span className="text-[11px] font-semibold tracking-wider uppercase text-emerald-400 block mb-0.5">
                Universitas Janabadra • Informatika
              </span>
              <h1 className="text-xl font-black text-white tracking-tight">
                Sistem Pakar Stunting Bumil
              </h1>
            </div>
            <Link
              href="/"
              className="h-9 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-800 px-3 rounded-xl border border-slate-700 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </Link>
          </div>

          {nextParam && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Silakan masuk atau buat akun singkat terlebih dahulu untuk membuka{' '}
                <strong>
                  {nextParam.includes('skrining')
                    ? 'Formulir Skrining Ibu Hamil'
                    : nextParam.includes('pengetahuan')
                    ? 'Basis Pengetahuan'
                    : 'Dashboard Rekam Medis'}
                </strong>
                .
              </span>
            </div>
          )}

          <div
            role="tablist"
            aria-label="Pilih masuk atau daftar akun"
            className="flex bg-slate-800/80 p-1 rounded-xl mb-5 border border-slate-700/50 text-xs font-semibold"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'login'}
              onClick={() => {
                setAuthMode('login');
                setErrorMsg('');
              }}
              className={`flex-1 py-2.5 rounded-lg transition-all cursor-pointer ${
                authMode === 'login'
                  ? 'bg-emerald-600 text-white shadow-md font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Masuk (Login)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'register'}
              onClick={() => {
                setAuthMode('register');
                setErrorMsg('');
              }}
              className={`flex-1 py-2.5 rounded-lg transition-all cursor-pointer ${
                authMode === 'register'
                  ? 'bg-emerald-600 text-white shadow-md font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Daftar Akun Baru
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-3.5 text-xs">
            {authMode === 'register' && (
              <>
                {/* Pilihan Peran Pengguna yang Jelas tanpa Membingungkan */}
                <div>
                  <span className="block text-slate-300 font-medium mb-1.5">
                    Daftar Sebagai:
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAuthForm({ ...authForm, role: 'Ibu Hamil (Pasien)' })}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                        isMotherRole
                          ? 'bg-emerald-600/20 border-emerald-400 text-white font-bold'
                          : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Baby className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div>
                        <span className="block leading-tight">Ibu Hamil</span>
                        <span className="text-[10px] font-normal text-slate-400">
                          Cek mandiri
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAuthForm({ ...authForm, role: 'Petugas KIA Puskesmas' })}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                        !isMotherRole
                          ? 'bg-emerald-600/20 border-emerald-400 text-white font-bold'
                          : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Stethoscope className="w-4 h-4 text-teal-400 shrink-0" />
                      <div>
                        <span className="block leading-tight">Petugas KIA</span>
                        <span className="text-[10px] font-normal text-slate-400">
                          Bidan / Nakes
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-nama" className="block text-slate-300 font-medium mb-1">
                    {isMotherRole ? 'Nama Lengkap Ibu Hamil' : 'Nama Lengkap Petugas / Bidan'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      id="auth-nama"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder={
                        isMotherRole
                          ? 'contoh: Ny. Siti Rahmawati'
                          : 'contoh: Bidan Dewi, A.Md.Keb'
                      }
                      value={authForm.namaIbu}
                      onChange={(e) => setAuthForm({ ...authForm, namaIbu: e.target.value })}
                      className="w-full h-10 bg-slate-800/70 border border-slate-700 rounded-xl pl-9 pr-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {isMotherRole && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="auth-umur" className="block text-slate-300 font-medium mb-1">
                        Umur Ibu (Tahun)
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          id="auth-umur"
                          type="number"
                          required
                          min="14"
                          max="55"
                          placeholder="contoh: 25"
                          value={authForm.umur}
                          onChange={(e) => setAuthForm({ ...authForm, umur: e.target.value })}
                          className="w-full h-10 bg-slate-800/70 border border-slate-700 rounded-xl pl-9 pr-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-gravida"
                        className="block text-slate-300 font-medium mb-1"
                      >
                        Kehamilan Ke-
                      </label>
                      <div className="relative">
                        <Baby className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <select
                          id="auth-gravida"
                          value={authForm.anakKe}
                          onChange={(e) => setAuthForm({ ...authForm, anakKe: e.target.value })}
                          className="w-full h-10 bg-slate-800/70 border border-slate-700 rounded-xl pl-9 pr-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          <option value="1">Anak ke-1 (Pertama)</option>
                          <option value="2">Anak ke-2</option>
                          <option value="3">Anak ke-3</option>
                          <option value="4">Anak ke-4</option>
                          <option value="5">Anak ke-5 atau lebih</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-slate-300 font-medium mb-1">
                Email atau Nomor WhatsApp
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  id="auth-email"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="contoh: ibu@email.com atau 08123456789"
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  className="w-full h-10 bg-slate-800/70 border border-slate-700 rounded-xl pl-9 pr-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-slate-300 font-medium mb-1">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={authMode === 'register' ? 6 : undefined}
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  placeholder={
                    authMode === 'register'
                      ? 'Buat kata sandi (minimal 6 karakter)'
                      : 'Masukkan kata sandi Anda'
                  }
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  className="w-full h-10 bg-slate-800/70 border border-slate-700 rounded-xl pl-9 pr-10 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={authForm.rememberMe}
                  onChange={(e) => setAuthForm({ ...authForm, rememberMe: e.target.checked })}
                  className="rounded border-slate-700 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Tetap masuk selama 7 hari</span>
              </label>
              <button
                type="button"
                className="text-emerald-400 cursor-pointer hover:underline"
                onClick={() =>
                  triggerNotification('Silakan hubungi Bidan/Petugas Posyandu untuk bantuan akun.')
                }
              >
                Lupa kata sandi?
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 mt-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60 text-white font-bold rounded-xl shadow-lg flex items-center justify-center space-x-2 transition-all active:scale-[0.98] cursor-pointer text-xs sm:text-sm"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : authMode === 'login' ? (
                <LogIn className="w-4 h-4" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              <span>
                {isSubmitting
                  ? 'Memproses...'
                  : authMode === 'login'
                  ? 'Masuk Sekarang'
                  : 'Daftar & Lanjutkan'}
              </span>
            </button>
          </form>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              {authMode === 'login' ? (
                <>
                  Belum punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setErrorMsg('');
                    }}
                    className="text-emerald-400 font-bold hover:underline cursor-pointer"
                  >
                    Daftar gratis di sini
                  </button>
                </>
              ) : (
                <>
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setErrorMsg('');
                    }}
                    className="text-emerald-400 font-bold hover:underline cursor-pointer"
                  >
                    Masuk di sini
                  </button>
                </>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 flex items-center justify-center text-emerald-300">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
