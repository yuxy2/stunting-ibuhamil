'use client';

import React from 'react';
import { ArrowDown, CheckCircle2, GitBranch, ShieldAlert } from 'lucide-react';
import { InferenceResult } from '@/types/stunting';

interface DecisionTreeDiagramProps {
  result: InferenceResult;
}

export default function DecisionTreeDiagram({ result }: DecisionTreeDiagramProps) {
  const firedCodes = result.targetRulesFired.map((r) => r.kode);

  const tier1Active = firedCodes.some((k) => ['R01', 'R02', 'R03', 'R04', 'R05'].includes(k));
  const tier2Active = firedCodes.some((k) => ['R06', 'R07', 'R08', 'R09'].includes(k));
  const tier3Active = firedCodes.includes('R10');
  const tier4Active = firedCodes.some((k) => ['R11', 'R12'].includes(k));
  const r13Active = result.escalation.triggered;

  const tiers = [
    {
      id: 'T1',
      level: 'Level 1 • Komplikasi Mayor (R01–R05)',
      question:
        'Apakah Hb < 10 / Infeksi (R01), KEK + Penyerta (R02–R03), atau BB Lambat + Penyerta (R04–R05)?',
      branchYes: 'P01 — Risiko Tinggi (CF Pakar 0.88–0.95)',
      active: tier1Active,
      passedThrough: !tier1Active,
      matchedRules: firedCodes.filter((k) => ['R01', 'R02', 'R03', 'R04', 'R05'].includes(k)),
      activeColor: 'border-rose-400 bg-rose-50/80 text-rose-950',
      badgeColor: 'bg-rose-600 text-white',
    },
    {
      id: 'T2',
      level: 'Level 2 • Indikator Abnormal Tunggal (R06–R09)',
      question:
        'Tanpa R01–R05, apakah ada KEK murni (R06), Anemia Ringan (R07), BB Lambat (R08), atau IMT/BBLR/Hiperemesis (R09)?',
      branchYes: 'P02 — Risiko Sedang (CF Pakar 0.80–0.85)',
      active: tier2Active,
      passedThrough: !tier1Active && !tier2Active,
      matchedRules: firedCodes.filter((k) => ['R06', 'R07', 'R08', 'R09'].includes(k)),
      activeColor: 'border-amber-400 bg-amber-50/80 text-amber-950',
      badgeColor: 'bg-amber-600 text-white',
    },
    {
      id: 'T3',
      level: 'Level 3 • Akumulasi Faktor Risiko Minor (R10)',
      question:
        'Tanpa R01–R09, apakah terdapat ≥ 2 faktor risiko minor (G06, G09, G10, G11, G13, G14, G15)?',
      branchYes: 'P02 — Risiko Sedang (CF Pakar 0.75)',
      active: tier3Active,
      passedThrough: !tier1Active && !tier2Active && !tier3Active,
      matchedRules: firedCodes.filter((k) => k === 'R10'),
      activeColor: 'border-amber-400 bg-amber-50/80 text-amber-950',
      badgeColor: 'bg-amber-600 text-white',
    },
    {
      id: 'T4',
      level: 'Level 4 • Kondisi Fisiologis Normal / 1 Faktor Minor (R11–R12)',
      question:
        'Hanya 1 faktor minor tunggal (R11, CF 0.70) atau 0 indikator berisiko / semua normal (R12, CF 0.95)?',
      branchYes: 'P03 — Risiko Rendah / Normal',
      active: tier4Active,
      passedThrough: false,
      matchedRules: firedCodes.filter((k) => ['R11', 'R12'].includes(k)),
      activeColor: 'border-emerald-400 bg-emerald-50/80 text-emerald-950',
      badgeColor: 'bg-emerald-600 text-white',
    },
  ];

  return (
    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-indigo-600" />
            <span>Diagram Decision Tree (Alur Keputusan Hierarkis R01–R13)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Jalur berwarna menandakan cabang pohon keputusan yang dieksekusi untuk pasien ini.
          </p>
        </div>
        <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 self-start sm:self-center">
          Forward Chaining + CBR Gate
        </span>
      </div>

      <div className="space-y-2">
        {tiers.map((t, idx) => (
          <React.Fragment key={t.id}>
            <div
              className={`p-3.5 rounded-xl border-2 transition-all text-xs ${
                t.active
                  ? `${t.activeColor} shadow-xs`
                  : t.passedThrough
                  ? 'border-slate-200 bg-slate-50/70 text-slate-600'
                  : 'border-slate-100 bg-slate-50/30 text-slate-400 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                <span className="font-bold uppercase tracking-wider text-[11px]">{t.level}</span>
                {t.active ? (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${t.badgeColor}`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    TERPENUHI ({t.matchedRules.join(', ')})
                  </span>
                ) : t.passedThrough ? (
                  <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[10px] font-bold">
                    TIDAK → Lanjut Evaluasi Bawah
                  </span>
                ) : (
                  <span className="text-[10px] font-medium">Dilewati (Sudah Terputus di Atas)</span>
                )}
              </div>
              <p className="font-medium leading-relaxed">{t.question}</p>
              {t.active && (
                <div className="mt-2 pt-2 border-t border-current/15 font-bold flex items-center justify-between">
                  <span>Kesimpulan Cabang RBR: {t.branchYes}</span>
                  <span className="font-mono">CF RBR = {result.rbrCFPercent}%</span>
                </div>
              )}
            </div>

            {idx < tiers.length - 1 && (
              <div className="flex justify-center">
                <ArrowDown
                  className={`w-4 h-4 ${
                    t.passedThrough ? 'text-slate-500' : 'text-slate-200'
                  }`}
                />
              </div>
            )}
          </React.Fragment>
        ))}

        <div className="flex justify-center">
          <ArrowDown className="w-4 h-4 text-indigo-500" />
        </div>

        {/* Gate Verifikasi & Eskalasi Hybrid CBR (R13) */}
        <div
          className={`p-4 rounded-xl border-2 text-xs space-y-1.5 ${
            r13Active
              ? 'border-rose-500 bg-rose-950 text-rose-100 shadow-md'
              : 'border-indigo-200 bg-indigo-50/60 text-indigo-950'
          }`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-black uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" />
              <span>Gate Verifikasi Hybrid CBR (Aturan R13)</span>
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                r13Active ? 'bg-rose-500 text-white' : 'bg-emerald-600 text-white'
              }`}
            >
              {r13Active
                ? 'ESKALASI AKTIF → P01 (CF 80%)'
                : `KONSISTEN → TETAP ${result.finalKode} (${result.finalCFPercent}%)`}
            </span>
          </div>
          <p className={r13Active ? 'text-rose-200 leading-relaxed' : 'text-slate-600 leading-relaxed'}>
            {result.escalation.reason} (Kasus terdekat CBR: <strong>{result.mostSimilarCase.id}</strong>{' '}
            dengan Similarity <strong>{result.cbrSimilarityPercent}%</strong>).
          </p>
        </div>
      </div>
    </div>
  );
}
