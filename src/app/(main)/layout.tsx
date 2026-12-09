import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans pb-16 md:pb-0">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-emerald-700 focus:text-white focus:rounded-xl focus:text-sm focus:font-bold focus:shadow-lg"
      >
        Langsung ke konten utama
      </a>
      <Navbar />
      <div id="konten-utama" className="flex-1 flex flex-col">
        {children}
      </div>
      <Footer />
    </div>
  );
}
