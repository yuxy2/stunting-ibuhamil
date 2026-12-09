import React from 'react';

export default function MainLoading() {
  return (
    <main
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Memuat halaman"
    >
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 space-y-3">
        <div className="h-4 w-36 bg-emerald-100 rounded-full"></div>
        <div className="h-7 w-2/3 max-w-md bg-slate-200 rounded-xl"></div>
        <div className="h-4 w-1/2 max-w-sm bg-slate-100 rounded-lg"></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="h-32 bg-white rounded-2xl border border-slate-200/80"></div>
        <div className="h-32 bg-white rounded-2xl border border-slate-200/80"></div>
        <div className="h-32 bg-white rounded-2xl border border-slate-200/80"></div>
      </div>

      <div className="h-80 bg-white rounded-2xl border border-slate-200/80"></div>
    </main>
  );
}
