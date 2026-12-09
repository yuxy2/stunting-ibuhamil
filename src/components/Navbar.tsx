'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Baby,
  BookOpen,
  ClipboardList,
  Compass,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Shield,
  ShieldAlert,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import { useStunting } from '@/context/StuntingContext';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isStaff, logoutUser, currentUser, triggerNotification } = useStunting();

  const handleLogout = async () => {
    await logoutUser();
    router.push('/');
    triggerNotification('Anda telah keluar dari sesi.');
  };

  return (
    <>
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 shadow-xs print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo & Judul */}
            <Link
              href={isAuthenticated ? '/dashboard' : '/'}
              className="flex items-center space-x-3 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shrink-0">
                <Baby className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-600 block">
                  Universitas Janabadra • KIA
                </span>
                <span className="text-sm sm:text-base font-black text-slate-900 leading-tight block">
                  Sistem Pakar Stunting Bumil
                </span>
              </div>
            </Link>

            {/* Menu Navigasi Desktop Berdasarkan Hak Akses Role */}
            {isAuthenticated ? (
              <nav
                aria-label="Navigasi Utama Aplikasi"
                className="hidden md:flex space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold"
              >
                <Link
                  href="/dashboard"
                  aria-current={pathname === '/dashboard' ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-lg flex items-center space-x-1.5 transition-all ${
                    pathname === '/dashboard'
                      ? 'bg-white text-emerald-700 shadow-sm font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isStaff ? (
                    <>
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Dashboard KIA</span>
                    </>
                  ) : (
                    <>
                      <ClipboardList className="w-4 h-4" />
                      <span>Riwayat Saya</span>
                    </>
                  )}
                </Link>

                <Link
                  href="/skrining"
                  aria-current={pathname === '/skrining' ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-lg flex items-center space-x-1.5 transition-all ${
                    pathname === '/skrining'
                      ? 'bg-white text-emerald-700 shadow-sm font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Stethoscope className="w-4 h-4" />
                  <span>{isStaff ? 'Skrining Pasien' : 'Cek Kehamilan'}</span>
                </Link>

                {isStaff && (
                  <Link
                    href="/pengetahuan"
                    aria-current={pathname === '/pengetahuan' ? 'page' : undefined}
                    className={`px-3.5 py-2 rounded-lg flex items-center space-x-1.5 transition-all ${
                      pathname === '/pengetahuan'
                        ? 'bg-white text-emerald-700 shadow-sm font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Basis Pengetahuan</span>
                  </Link>
                )}

                <Link
                  href="/tentang"
                  aria-current={pathname === '/tentang' ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-lg flex items-center space-x-1.5 transition-all ${
                    pathname === '/tentang'
                      ? 'bg-white text-emerald-700 shadow-sm font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Tim &amp; Laporan</span>
                </Link>
              </nav>
            ) : (
              <nav
                aria-label="Navigasi Publik"
                className="hidden md:flex space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold"
              >
                <Link
                  href="/"
                  aria-current={pathname === '/' ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-lg flex items-center space-x-1.5 transition-all ${
                    pathname === '/'
                      ? 'bg-white text-emerald-700 shadow-sm font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Home className="w-4 h-4" />
                  <span>Beranda</span>
                </Link>

                <Link
                  href="/#cara-kerja"
                  className="px-3.5 py-2 rounded-lg flex items-center space-x-1.5 text-slate-600 hover:text-slate-900 transition-all"
                >
                  <Compass className="w-4 h-4" />
                  <span>Cara Kerja</span>
                </Link>

                <Link
                  href="/#kategori-risiko"
                  className="px-3.5 py-2 rounded-lg flex items-center space-x-1.5 text-slate-600 hover:text-slate-900 transition-all"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Kategori Risiko</span>
                </Link>

                <Link
                  href="/tentang"
                  aria-current={pathname === '/tentang' ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-lg flex items-center space-x-1.5 transition-all ${
                    pathname === '/tentang'
                      ? 'bg-white text-emerald-700 shadow-sm font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Tentang Kami</span>
                </Link>
              </nav>
            )}

            {/* Profil Pengguna + Badge Role */}
            <div className="flex items-center space-x-2.5">
              {isAuthenticated ? (
                <>
                  <Link
                    href="/skrining"
                    className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-all active:scale-95"
                  >
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>{isStaff ? '+ Skrining Pasien' : '+ Cek Kehamilan'}</span>
                  </Link>
                  <div className="text-right hidden sm:block pl-1">
                    <span className="text-xs font-bold text-slate-800 block leading-tight">
                      {currentUser.nama}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full mt-0.5 ${
                        isStaff
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {isStaff && <Shield className="w-2.5 h-2.5" />}
                      {currentUser.role}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Keluar Akun"
                    aria-label="Keluar dari akun"
                    className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 flex items-center gap-1.5 border border-slate-200 transition-colors cursor-pointer text-xs font-semibold"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Keluar</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="h-10 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Masuk</span>
                  </Link>
                  <Link
                    href="/login?mode=register"
                    className="h-10 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-sm hidden sm:flex items-center space-x-1.5 transition-all active:scale-95"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Daftar Akun</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Bottom Tab Navigation Mobile */}
      <nav
        aria-label="Navigasi Bawah Seluler"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] print:hidden"
      >
        {isAuthenticated ? (
          <div className={`grid ${isStaff ? 'grid-cols-4' : 'grid-cols-3'} gap-1`}>
            <Link
              href="/dashboard"
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                pathname === '/dashboard'
                  ? 'text-emerald-700 bg-emerald-50 font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {isStaff ? (
                <>
                  <LayoutDashboard className="w-4 h-4 mb-0.5" />
                  <span>Dashboard</span>
                </>
              ) : (
                <>
                  <ClipboardList className="w-4 h-4 mb-0.5" />
                  <span>Riwayat Saya</span>
                </>
              )}
            </Link>
            <Link
              href="/skrining"
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                pathname === '/skrining'
                  ? 'text-emerald-700 bg-emerald-50 font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Stethoscope className="w-4 h-4 mb-0.5" />
              <span>{isStaff ? 'Skrining' : 'Cek Bumil'}</span>
            </Link>
            {isStaff && (
              <Link
                href="/pengetahuan"
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  pathname === '/pengetahuan'
                    ? 'text-emerald-700 bg-emerald-50 font-bold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <BookOpen className="w-4 h-4 mb-0.5" />
                <span>Aturan</span>
              </Link>
            )}
            <Link
              href="/tentang"
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                pathname === '/tentang'
                  ? 'text-emerald-700 bg-emerald-50 font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-4 h-4 mb-0.5" />
              <span>Info Tim</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-1">
            <Link
              href="/"
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                pathname === '/'
                  ? 'text-emerald-700 bg-emerald-50 font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Home className="w-4 h-4 mb-0.5" />
              <span>Beranda</span>
            </Link>
            <Link
              href="/#cara-kerja"
              className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold text-slate-500 hover:text-slate-800"
            >
              <Compass className="w-4 h-4 mb-0.5" />
              <span>Panduan</span>
            </Link>
            <Link
              href="/tentang"
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                pathname === '/tentang'
                  ? 'text-emerald-700 bg-emerald-50 font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-4 h-4 mb-0.5" />
              <span>Tentang</span>
            </Link>
            <Link
              href="/login?mode=register"
              className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold text-white bg-emerald-600 shadow-xs"
            >
              <UserPlus className="w-4 h-4 mb-0.5" />
              <span>Daftar</span>
            </Link>
          </div>
        )}
      </nav>
    </>
  );
}
