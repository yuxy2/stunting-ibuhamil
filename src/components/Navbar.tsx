'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Baby,
  BookOpen,
  Compass,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  ShieldAlert,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import { useStunting } from '@/context/StuntingContext';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, logoutUser, currentUser, triggerNotification } = useStunting();

  const handleLogout = async () => {
    await logoutUser();
    router.push('/');
    triggerNotification('Anda telah keluar dari sesi.');
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo & Judul */}
          <Link
            href={isAuthenticated ? '/dashboard' : '/'}
            className="flex items-center space-x-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md">
              <Baby className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-600 block">
                Universitas Janabadra • 2026
              </span>
              <h1 className="text-sm sm:text-base font-black text-slate-900 leading-tight">
                Sistem Pakar Stunting Bumil
              </h1>
            </div>
          </Link>

          {/* Menu Navigasi Desktop: Dipisahkan antara Pengunjung Publik vs Pengguna Login */}
          {isAuthenticated ? (
            <nav className="hidden md:flex space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <Link
                href="/dashboard"
                className={`px-3.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all ${
                  pathname === '/dashboard'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>

              <Link
                href="/skrining"
                className={`px-3.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all ${
                  pathname === '/skrining'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Skrining Ibu Hamil</span>
              </Link>

              <Link
                href="/pengetahuan"
                className={`px-3.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all ${
                  pathname === '/pengetahuan'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Basis Pengetahuan</span>
              </Link>

              <Link
                href="/tentang"
                className={`px-3.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all ${
                  pathname === '/tentang'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Tim &amp; Laporan</span>
              </Link>

              <Link
                href="/"
                className={`px-3.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all ${
                  pathname === '/'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>Beranda</span>
              </Link>
            </nav>
          ) : (
            <nav className="hidden md:flex space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <Link
                href="/"
                className={`px-3.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all ${
                  pathname === '/'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>Beranda</span>
              </Link>

              <Link
                href="/#cara-kerja"
                className="px-3.5 py-1.5 rounded-lg flex items-center space-x-1.5 text-slate-600 hover:text-slate-900 transition-all"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Cara Kerja</span>
              </Link>

              <Link
                href="/#kategori-risiko"
                className="px-3.5 py-1.5 rounded-lg flex items-center space-x-1.5 text-slate-600 hover:text-slate-900 transition-all"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Kategori Risiko</span>
              </Link>

              <Link
                href="/tentang"
                className={`px-3.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all ${
                  pathname === '/tentang'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Tentang Kami</span>
              </Link>
            </nav>
          )}

          {/* Profil Pengguna / Tombol Masuk & Daftar */}
          <div className="flex items-center space-x-2.5">
            {isAuthenticated ? (
              <>
                <div className="text-right hidden sm:block">
                  <span className="text-xs font-bold text-slate-800 block leading-tight">
                    {currentUser.nama}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-medium">
                    {currentUser.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Keluar Akun"
                  className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 flex items-center justify-center border border-slate-200 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Masuk</span>
                </Link>
                <Link
                  href="/login?mode=register"
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-sm hidden sm:flex items-center space-x-1.5 transition-all active:scale-95"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Daftar Akun</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Menu Navigasi Mobile */}
      <div className="flex md:hidden px-4 py-2 border-t border-slate-100 bg-white overflow-x-auto space-x-2 text-xs">
        {isAuthenticated ? (
          <>
            <Link
              href="/dashboard"
              className={`px-3 py-1 rounded-lg shrink-0 font-medium ${
                pathname === '/dashboard'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/skrining"
              className={`px-3 py-1 rounded-lg shrink-0 font-medium ${
                pathname === '/skrining'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              Skrining
            </Link>
            <Link
              href="/pengetahuan"
              className={`px-3 py-1 rounded-lg shrink-0 font-medium ${
                pathname === '/pengetahuan'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              Basis Aturan
            </Link>
            <Link
              href="/tentang"
              className={`px-3 py-1 rounded-lg shrink-0 font-medium ${
                pathname === '/tentang'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              Tim Projek
            </Link>
            <Link
              href="/"
              className={`px-3 py-1 rounded-lg shrink-0 font-medium ${
                pathname === '/' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Beranda
            </Link>
          </>
        ) : (
          <>
            <Link
              href="/"
              className={`px-3 py-1 rounded-lg shrink-0 font-medium ${
                pathname === '/' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Beranda
            </Link>
            <Link
              href="/#cara-kerja"
              className="px-3 py-1 rounded-lg shrink-0 font-medium bg-slate-100 text-slate-700"
            >
              Cara Kerja
            </Link>
            <Link
              href="/#kategori-risiko"
              className="px-3 py-1 rounded-lg shrink-0 font-medium bg-slate-100 text-slate-700"
            >
              Kategori Risiko
            </Link>
            <Link
              href="/tentang"
              className={`px-3 py-1 rounded-lg shrink-0 font-medium ${
                pathname === '/tentang'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              Tentang Kami
            </Link>
            <Link
              href="/login?mode=register"
              className="px-3 py-1 rounded-lg shrink-0 font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
            >
              Daftar Akun
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
