'use client';

import React, { useState, useCallback } from 'react';
import { Baby, Heart } from 'lucide-react';

const PRIMARY_IMG = 'https://img.inews.id/media/1050/files/inews_new/2026/08/24/Ibu_Hamil.jpg';
const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1544126592-807ade215a0b?auto=format&fit=crop&w=800&q=80';

interface PregnantMotherIllustrationProps {
  className?: string;
}

export default function PregnantMotherIllustration({
  className = 'w-48 h-48',
}: PregnantMotherIllustrationProps) {
  const [imgSrc, setImgSrc] = useState<string>(PRIMARY_IMG);

  const handleImgRef = useCallback((img: HTMLImageElement | null) => {
    if (img && img.complete && img.naturalWidth === 0) {
      setImgSrc((prev) => (prev !== FALLBACK_IMG ? FALLBACK_IMG : prev));
    }
  }, []);

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* Background glowing aura */}
      <div className="absolute inset-0 bg-gradient-to-tr from-amber-200/40 via-emerald-200/30 to-teal-200/40 rounded-3xl blur-xl animate-pulse"></div>

      {/* Frame Foto Realistis Ibu Hamil Indonesia */}
      <div className="relative w-full h-full rounded-3xl overflow-hidden border-2 border-emerald-300/60 shadow-2xl z-10 group bg-slate-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={handleImgRef}
          src={imgSrc}
          alt="Foto Asli Ibu Hamil"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
          onError={() => {
            if (imgSrc !== FALLBACK_IMG) {
              setImgSrc(FALLBACK_IMG);
            }
          }}
          loading="lazy"
        />

        {/* Gradasi overlay lembut agar teks atau elemen di sekitarnya tetap kontras dan elegan */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/10"></div>

        {/* Label Tag Foto */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-white text-[11px] font-medium z-20">
          <span className="bg-emerald-600/90 backdrop-blur-md px-2.5 py-1 rounded-xl font-bold flex items-center gap-1.5 shadow-sm">
            <Heart className="w-3 h-3 text-rose-300 fill-rose-300 animate-pulse" />
            Bumil Sehat 1.000 HPK
          </span>
          <span className="bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-lg text-[10px] text-slate-200 border border-white/10">
            Trimester Gestasi
          </span>
        </div>
      </div>

      {/* Floating Badge Interaktif di Sudut Luar */}
      <div
        className="absolute -bottom-2 -right-2 bg-white/95 backdrop-blur-md border border-emerald-200 rounded-2xl px-3 py-1.5 shadow-lg flex items-center space-x-1.5 z-20 animate-bounce"
        style={{ animationDuration: '3s' }}
      >
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
        <span className="text-[11px] font-bold text-emerald-950 tracking-tight flex items-center gap-1">
          <Baby className="w-3.5 h-3.5 text-emerald-600" />
          Kawal Janin Bebas Stunting
        </span>
      </div>
    </div>
  );
}
