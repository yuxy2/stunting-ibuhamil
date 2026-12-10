'use client';

import React from 'react';
import { Heart, Stethoscope } from 'lucide-react';
import { useStunting } from '@/context/StuntingContext';

interface ViewModeToggleProps {
  theme?: 'light' | 'dark';
  className?: string;
}

export default function ViewModeToggle({
  theme = 'light',
  className = '',
}: ViewModeToggleProps) {
  const { viewMode, setViewMode } = useStunting();

  const isDark = theme === 'dark';

  return (
    <div
      role="group"
      aria-label="Pilih Mode Tampilan Bahasa"
      className={`inline-flex flex-wrap sm:flex-nowrap p-1 rounded-2xl border text-xs font-semibold gap-1 ${
        isDark
          ? 'bg-slate-900/90 border-slate-700/80 text-slate-300'
          : 'bg-slate-100 border-slate-200/90 text-slate-600'
      } ${className}`}
    >
      <button
        type="button"
        aria-pressed={viewMode === 'awam'}
        onClick={() => setViewMode('awam')}
        className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
          viewMode === 'awam'
            ? 'bg-emerald-600 text-white font-bold shadow-sm'
            : isDark
            ? 'text-slate-300 hover:text-white hover:bg-slate-800'
            : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
        }`}
      >
        <Heart
          className={`w-3.5 h-3.5 shrink-0 ${
            viewMode === 'awam' ? 'text-rose-200 fill-rose-200' : 'text-emerald-500'
          }`}
        />
        <span>Mode Ibu Hamil (Bahasa Mudah)</span>
      </button>

      <button
        type="button"
        aria-pressed={viewMode === 'nakes'}
        onClick={() => setViewMode('nakes')}
        className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
          viewMode === 'nakes'
            ? 'bg-indigo-600 text-white font-bold shadow-sm'
            : isDark
            ? 'text-slate-300 hover:text-white hover:bg-slate-800'
            : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
        }`}
      >
        <Stethoscope
          className={`w-3.5 h-3.5 shrink-0 ${
            viewMode === 'nakes' ? 'text-indigo-200' : 'text-indigo-500'
          }`}
        />
        <span>Mode Bidan / Nakes (Detail Teknis &amp; Algoritma)</span>
      </button>
    </div>
  );
}
