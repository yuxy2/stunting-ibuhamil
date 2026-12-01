'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { useStunting } from '@/context/StuntingContext';

export default function Toast() {
  const { toastMessage } = useStunting();

  if (!toastMessage) return null;

  return (
    <div className="fixed top-4 right-4 z-50 bg-emerald-900 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center space-x-2 text-xs border border-emerald-700 animate-fade-in">
      <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
      <span>{toastMessage}</span>
    </div>
  );
}
