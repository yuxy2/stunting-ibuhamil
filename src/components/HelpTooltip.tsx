'use client';

import React, { useState } from 'react';
import { BookHeart, HelpCircle, X } from 'lucide-react';

interface HelpTooltipProps {
  info: string;
  title?: string;
}

export default function HelpTooltip({
  info,
  title = 'Panduan Buku KIA (Buku Pink)',
}: HelpTooltipProps) {
  const [open, setOpen] = useState<boolean>(false);

  return (
    <span className="inline-block align-middle">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Bantuan: ${title}`}
        title="Klik untuk petunjuk membaca Buku Pink (Buku KIA)"
        className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ml-1 ${
          open
            ? 'bg-rose-600 text-white shadow-xs'
            : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
        }`}
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <span className="block mt-2 p-3 rounded-xl bg-rose-50/90 border border-rose-200 text-xs text-slate-700 font-normal leading-relaxed shadow-xs animate-fade-in">
          <span className="flex items-center justify-between gap-2 font-bold text-rose-900 mb-1">
            <span className="inline-flex items-center gap-1.5">
              <BookHeart className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>{title}</span>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup petunjuk"
              className="text-rose-400 hover:text-rose-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
          <span className="block">{info}</span>
        </span>
      )}
    </span>
  );
}
