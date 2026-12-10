import {
  CASE_BASE,
  MASTER_DIAGNOSIS,
  MASTER_GEJALA,
  MASTER_RULES,
} from '@/data/knowledge-base';
import {
  CFCombinationStep,
  DiagnosisCode,
  EscalationInfo,
  FiredRuleDetail,
  Gejala,
  IndicatorSimilarityDetail,
  InferenceResult,
  KasusCBR,
  PasienInput,
  ScoredKasusCBR,
  UserCFMap,
} from '@/types/stunting';

const MINOR_RISK_CODES = ['G06', 'G09', 'G10', 'G11', 'G13', 'G14', 'G15'] as const;

export interface InferenceNumericContext {
  lila?: number;
  hb?: number;
  belumUkurLila?: boolean;
  belumPeriksaHb?: boolean;
}

/**
 * Menghitung IMT Pra-Hamil (kg/m²) dari Berat Badan Pra-Hamil & Tinggi Badan.
 */
export function calculatePrePregnancyBMI(
  beratBadanPraHamil?: number,
  tinggiBadan?: number
): number | null {
  if (!beratBadanPraHamil || !tinggiBadan || beratBadanPraHamil <= 0 || tinggiBadan < 80) {
    return null;
  }
  const meter = tinggiBadan / 100;
  return Number((beratBadanPraHamil / (meter * meter)).toFixed(2));
}

/**
 * Deteksi otomatis indikator antropometri, biokimia, demografis & reproduksi
 * dari input angka pasien sesuai standar validasi pakar klinis:
 * - G01: LILA < 23,5 cm (atau 0.5 jika belum diukur)
 * - G02: Hb < 10,0 g/dL
 * - G03: Hb 10,0 – 10,9 g/dL (atau 0.5 jika belum periksa lab Hb)
 * - G05: IMT Pra-Hamil < 18,5 kg/m²
 * - G06: Tinggi Badan < 145 cm
 * - G09: Usia < 20 tahun atau > 35 tahun
 * - G10: Jarak kehamilan > 0 dan < 2 tahun
 */
export function autoDetectCFMapFromPasien(
  p: PasienInput,
  prevCF: UserCFMap
): UserCFMap {
  const next: UserCFMap = { ...prevCF };

  // Reset kode yang dideteksi otomatis agar selalu sinkron & bebas kontradiksi
  ['G01', 'G02', 'G03', 'G05', 'G06', 'G09', 'G10'].forEach((code) => {
    delete next[code];
  });

  // 1. LILA -> G01
  if (p.belumUkurLila) {
    next.G01 = 0.5;
  } else if (p.lila > 0 && p.lila < 23.5) {
    next.G01 = 1.0;
  }

  // 2. Hemoglobin -> G02 (< 10.0) atau G03 (10.0 - 10.9)
  if (p.belumPeriksaHb) {
    next.G03 = 0.5;
  } else if (p.hb > 0 && p.hb < 10.0) {
    next.G02 = 1.0;
  } else if (p.hb >= 10.0 && p.hb < 11.0) {
    next.G03 = 1.0;
  }

  // 3. IMT Pra-Hamil -> G05 (< 18.5 kg/m²)
  const imtPra = calculatePrePregnancyBMI(p.beratBadanPraHamil, p.tinggiBadan);
  if (imtPra !== null && imtPra < 18.5) {
    next.G05 = 1.0;
  }

  // 4. Tinggi Badan -> G06 (< 145 cm)
  if (p.tinggiBadan > 0 && p.tinggiBadan < 145) {
    next.G06 = 1.0;
  }

  // 5. Usia Ibu -> G09 (< 20 th atau > 35 th)
  if (p.usia > 0 && (p.usia < 20 || p.usia > 35)) {
    next.G09 = 1.0;
  }

  // 6. Jarak Kehamilan -> G10 (> 0 dan < 2 tahun; 0 berarti kehamilan pertama)
  if (p.jarakKehamilan > 0 && p.jarakKehamilan < 2) {
    next.G10 = 1.0;
  }

  return next;
}

/**
 * Mesin Inferensi Hybrid Tervalidasi:
 * 1. Rule-Based Reasoning (Forward Chaining R01–R12) + Certainty Factor (AND=min, OR=max, CF_combine)
 * 2. Case-Based Reasoning (Weighted Nearest Neighbor pada G01–G15 + kedekatan numerik LILA & Hb)
 * 3. Aturan Eskalasi Hybrid (R13)
 */
export function calculateHybridInference(
  userCF: UserCFMap,
  gejalaList: Gejala[] = MASTER_GEJALA,
  caseList: KasusCBR[] = CASE_BASE,
  numericCtx?: InferenceNumericContext
): InferenceResult {
  const cfVal = (kode: string): number => {
    const raw = Number(userCF[kode] ?? 0);
    if (Number.isNaN(raw) || raw <= 0) return 0;
    return Math.min(1, raw);
  };

  const getRuleMeta = (kode: string) =>
    MASTER_RULES.find((r) => r.kode === kode) || {
      kode,
      kondisi: kode,
      deskripsi: '',
      target: 'P03' as DiagnosisCode,
      cfPakar: 0.7,
    };

  // ==========================================================================
  // BAGIAN 1: FORWARD CHAINING RULE-BASED REASONING (R01–R12) & CERTAINTY FACTOR
  // ==========================================================================
  const firedRules: FiredRuleDetail[] = [];

  const pushRuleIfFired = (
    kode: string,
    cfPremis: number,
    detailPremis: string
  ) => {
    if (cfPremis <= 0) return;
    const meta = getRuleMeta(kode);
    const cfRule = Number((cfPremis * meta.cfPakar).toFixed(4));
    firedRules.push({
      kode: meta.kode,
      kondisi: meta.kondisi,
      target: meta.target,
      cfPremis: Number(cfPremis.toFixed(4)),
      cfPakar: meta.cfPakar,
      cfRule,
      detailPremis,
    });
  };

  // --- Tier 1: Aturan Risiko Tinggi P01 (R01–R05) ---
  const r01Premis = Math.max(cfVal('G02'), cfVal('G12'));
  pushRuleIfFired(
    'R01',
    r01Premis,
    `max(G02=${cfVal('G02')}, G12=${cfVal('G12')}) = ${r01Premis}`
  );

  const r02Or = Math.max(cfVal('G03'), cfVal('G04'), cfVal('G05'));
  const r02Premis = Math.min(cfVal('G01'), r02Or);
  pushRuleIfFired(
    'R02',
    r02Premis,
    `min(G01=${cfVal('G01')}, max(G03=${cfVal('G03')}, G04=${cfVal('G04')}, G05=${cfVal('G05')})) = ${r02Premis}`
  );

  const r03Or = Math.max(cfVal('G06'), cfVal('G07'), cfVal('G08'));
  const r03Premis = Math.min(cfVal('G01'), r03Or);
  pushRuleIfFired(
    'R03',
    r03Premis,
    `min(G01=${cfVal('G01')}, max(G06=${cfVal('G06')}, G07=${cfVal('G07')}, G08=${cfVal('G08')})) = ${r03Premis}`
  );

  const r04Or = Math.max(cfVal('G05'), cfVal('G07'), cfVal('G08'));
  const r04Premis = Math.min(cfVal('G04'), r04Or);
  pushRuleIfFired(
    'R04',
    r04Premis,
    `min(G04=${cfVal('G04')}, max(G05=${cfVal('G05')}, G07=${cfVal('G07')}, G08=${cfVal('G08')})) = ${r04Premis}`
  );

  const r05Premis = Math.min(cfVal('G03'), cfVal('G07'), cfVal('G04'));
  pushRuleIfFired(
    'R05',
    r05Premis,
    `min(G03=${cfVal('G03')}, G07=${cfVal('G07')}, G04=${cfVal('G04')}) = ${r05Premis}`
  );

  const hasR01ToR05 = firedRules.length > 0;

  // --- Tier 2: Aturan Risiko Sedang P02 Indikator Tunggal (R06–R09), IF NOT (R01–R05) ---
  if (!hasR01ToR05) {
    if (cfVal('G01') > 0) {
      pushRuleIfFired('R06', cfVal('G01'), `NOT(R01–R05) & G01=${cfVal('G01')}`);
    }
    if (cfVal('G03') > 0) {
      pushRuleIfFired('R07', cfVal('G03'), `NOT(R01–R05) & G03=${cfVal('G03')}`);
    }
    if (cfVal('G04') > 0) {
      pushRuleIfFired('R08', cfVal('G04'), `NOT(R01–R05) & G04=${cfVal('G04')}`);
    }
    const r09Premis = Math.max(cfVal('G05'), cfVal('G07'), cfVal('G08'));
    if (r09Premis > 0) {
      pushRuleIfFired(
        'R09',
        r09Premis,
        `NOT(R01–R05) & max(G05=${cfVal('G05')}, G07=${cfVal('G07')}, G08=${cfVal('G08')}) = ${r09Premis}`
      );
    }
  }

  const hasR01ToR09 = firedRules.length > 0;

  // Hitung faktor risiko minor aktif (G06, G09, G10, G11, G13, G14, G15)
  const activeMinors = MINOR_RISK_CODES.map((kode) => ({ kode, cf: cfVal(kode) }))
    .filter((item) => item.cf > 0)
    .sort((a, b) => b.cf - a.cf);

  // --- Tier 3: R10 — IF NOT (R01–R09) AND minimal 2 faktor minor -> P02 ---
  if (!hasR01ToR09 && activeMinors.length >= 2) {
    const r10Premis = Math.min(activeMinors[0].cf, activeMinors[1].cf);
    const minorDesc = activeMinors.map((m) => `${m.kode}=${m.cf}`).join(', ');
    pushRuleIfFired(
      'R10',
      r10Premis,
      `NOT(R01–R09) & ≥2 faktor minor (${minorDesc}) -> min(${activeMinors[0].cf}, ${activeMinors[1].cf}) = ${r10Premis}`
    );
  }

  const hasR01ToR10 = firedRules.length > 0;

  // --- Tier 4: R11 — IF NOT (R01–R10) AND hanya 1 faktor minor -> P03 ---
  if (!hasR01ToR10 && activeMinors.length === 1) {
    const single = activeMinors[0];
    pushRuleIfFired(
      'R11',
      single.cf,
      `NOT(R01–R10) & 1 faktor minor tunggal (${single.kode}=${single.cf})`
    );
  }

  // --- Tier 5: R12 — IF tidak ada satu pun gejala G01–G15 terpenuhi (semua normal) -> P03 ---
  const anySymptomActive = gejalaList.some((g) => cfVal(g.kode) > 0);
  if (firedRules.length === 0 && !anySymptomActive) {
    pushRuleIfFired('R12', 1.0, 'Seluruh indikator G01–G15 bernilai 0.0 (Normal)');
  }

  // Fallback pengaman apabila masih kosong (misal ada kode di luar R01-R12 seperti G02=0 namun kondisi tak terduga)
  if (firedRules.length === 0) {
    pushRuleIfFired('R12', 1.0, 'Parameter utama dalam batas normal');
  }

  // Tentukan kelas hasil RBR berdasarkan aturan yang aktif (karena hierarkis, seluruh firedRules berada di kelas target yang sama)
  const rbrKode: DiagnosisCode = firedRules[0].target;
  const targetRulesFired = firedRules.filter((r) => r.target === rbrKode);

  // Kombinasi CF Paralel: CF_combine(CF1, CF2) = CF1 + CF2 * (1 - CF1)
  let rbrCF = targetRulesFired[0].cfRule;
  const combinationSteps: CFCombinationStep[] = [
    {
      step: 1,
      ruleKode: targetRulesFired[0].kode,
      expr: `CF(${targetRulesFired[0].kode}) = ${targetRulesFired[0].cfPremis} × ${targetRulesFired[0].cfPakar}`,
      res: Number(rbrCF.toFixed(4)),
    },
  ];

  for (let i = 1; i < targetRulesFired.length; i++) {
    const prev = rbrCF;
    const nextRule = targetRulesFired[i];
    rbrCF = prev + nextRule.cfRule * (1 - prev);
    combinationSteps.push({
      step: i + 1,
      ruleKode: nextRule.kode,
      expr: `${prev.toFixed(4)} + ${nextRule.cfRule.toFixed(4)} × (1 - ${prev.toFixed(4)})`,
      res: Number(rbrCF.toFixed(4)),
    });
  }

  rbrCF = Number(rbrCF.toFixed(4));
  const rbrCFPercent = Number((rbrCF * 100).toFixed(1));

  // ==========================================================================
  // BAGIAN 2: CASE-BASED REASONING (WEIGHTED NEAREST NEIGHBOR G01–G15)
  // Similarity(T, S) = ∑(w_i * sim(T_i, S_i)) / ∑(w_i)
  // ==========================================================================
  const effectiveGejala = gejalaList.length > 0 ? gejalaList : MASTER_GEJALA;
  const effectiveCases = caseList.length > 0 ? caseList : CASE_BASE;

  const totalBobotCBR = Number(
    effectiveGejala.reduce((acc, curr) => acc + curr.bobotCBR, 0).toFixed(4)
  );

  const cbrScores: ScoredKasusCBR[] = effectiveCases.map((kasus) => {
    let weightedSum = 0;
    const matchedGejalaIds: string[] = [];
    const indicatorDetails: IndicatorSimilarityDetail[] = [];

    effectiveGejala.forEach((g) => {
      const targetVal = cfVal(g.kode);
      const sourceVal = kasus.gejalaIds.includes(g.kode) ? 1.0 : 0.0;

      // Kemiripan status gejala dasar: 1 jika sama, 0.5 jika Tidak Tahu (0.5), 0 jika berbeda
      const statusSim = 1 - Math.abs(targetVal - sourceVal);
      let localSim = statusSim;

      // Kedekatan numerik untuk LILA (G01) dan Hb (G02, G03) bila status selaras
      if (
        g.kode === 'G01' &&
        statusSim > 0 &&
        numericCtx?.lila &&
        numericCtx.lila > 0 &&
        !numericCtx.belumUkurLila &&
        kasus.lila > 0
      ) {
        const numCloseness = Math.max(0, 1 - Math.abs(numericCtx.lila - kasus.lila) / 10);
        localSim = statusSim * (0.85 + 0.15 * numCloseness);
      } else if (
        (g.kode === 'G02' || g.kode === 'G03') &&
        statusSim > 0 &&
        numericCtx?.hb &&
        numericCtx.hb > 0 &&
        !numericCtx.belumPeriksaHb &&
        kasus.hb > 0
      ) {
        const numCloseness = Math.max(0, 1 - Math.abs(numericCtx.hb - kasus.hb) / 8);
        localSim = statusSim * (0.85 + 0.15 * numCloseness);
      }

      const weightedSim = g.bobotCBR * localSim;
      weightedSum += weightedSim;

      if (targetVal > 0 && sourceVal > 0) {
        matchedGejalaIds.push(g.kode);
      }

      indicatorDetails.push({
        kode: g.kode,
        nama: g.nama,
        bobot: g.bobotCBR,
        targetVal,
        sourceVal,
        localSim: Number(localSim.toFixed(4)),
        weightedSim: Number(weightedSim.toFixed(4)),
      });
    });

    const similarity = totalBobotCBR > 0 ? weightedSum / totalBobotCBR : 0;
    const normalizedKelas: DiagnosisCode =
      kasus.kelas ||
      (kasus.kategori.includes('P01') || kasus.kategori.includes('Tinggi')
        ? 'P01'
        : kasus.kategori.includes('P02') || kasus.kategori.includes('Sedang')
        ? 'P02'
        : 'P03');

    return {
      ...kasus,
      kelas: normalizedKelas,
      matchedWeight: Number(weightedSum.toFixed(4)),
      totalWeight: totalBobotCBR,
      similarity: Number(similarity.toFixed(4)),
      similarityPercent: Number((similarity * 100).toFixed(1)),
      matchedGejalaIds,
      indicatorDetails,
    };
  });

  const kelasPriority: Record<DiagnosisCode, number> = { P01: 3, P02: 2, P03: 1 };
  cbrScores.sort((a, b) => {
    if (b.similarity !== a.similarity) return b.similarity - a.similarity;
    return kelasPriority[b.kelas] - kelasPriority[a.kelas];
  });

  const mostSimilarCase = cbrScores[0];
  const top3Cases = cbrScores.slice(0, 3);

  // ==========================================================================
  // BAGIAN 3: ATURAN ESKALASI HYBRID (R13) & KESIMPULAN AKHIR
  // IF (hasil RBR = P02/P03 dengan CF_akhir < 0.75 DAN cocok kasus P01)
  // ATAU (Similarity CBR tertinggi >= 0.80 cocok dengan kasus berlabel P01)
  // -> Eskalasi otomatis ke P01 dengan CF = 0.80
  // ==========================================================================
  let finalKode: DiagnosisCode = rbrKode;
  let finalCF = rbrCF;
  let escalationReason = 'Tidak terjadi eskalasi hybrid; kesimpulan RBR dan CBR sudah selaras.';
  let escalationTriggered = false;

  if (rbrKode === 'P02' || rbrKode === 'P03') {
    const highSimP01 =
      mostSimilarCase.kelas === 'P01' && mostSimilarCase.similarity >= 0.8;
    const lowCfMatchedP01 =
      rbrCF < 0.75 && mostSimilarCase.kelas === 'P01';

    if (highSimP01 || lowCfMatchedP01) {
      escalationTriggered = true;
      finalKode = 'P01';
      finalCF = 0.8;
      if (highSimP01 && lowCfMatchedP01) {
        escalationReason = `Aturan R13 aktif: Hasil awal RBR (${rbrKode}, CF ${(
          rbrCF * 100
        ).toFixed(1)}% < 75%) memiliki kemiripan tinggi (${
          mostSimilarCase.similarityPercent
        }% ≥ 80%) dengan kasus risiko tinggi ${mostSimilarCase.id} (P01).`;
      } else if (highSimP01) {
        escalationReason = `Aturan R13 aktif: Kemiripan CBR tertinggi (${mostSimilarCase.similarityPercent}% ≥ 80%) cocok dengan kasus historis berlabel P01 (${mostSimilarCase.id}), sehingga diagnosis dieskalasi dari ${rbrKode} ke P01.`;
      } else {
        escalationReason = `Aturan R13 aktif: Hasil RBR (${rbrKode}) memiliki keyakinan rendah (${(
          rbrCF * 100
        ).toFixed(1)}% < 75%) dan kasus terdekat di CBR adalah ${
          mostSimilarCase.id
        } berlabel P01 (${mostSimilarCase.similarityPercent}%), sehingga diagnosis dieskalasi ke P01.`;
      }
    }
  }

  const escalation: EscalationInfo = {
    triggered: escalationTriggered,
    ruleKode: 'R13',
    reason: escalationReason,
    previousKode: rbrKode,
    previousCF: rbrCF,
    escalatedTo: finalKode,
    escalatedCF: finalCF,
  };

  const finalDiagnosis = MASTER_DIAGNOSIS[finalKode];
  const finalCFPercent = Number((finalCF * 100).toFixed(1));

  return {
    rbrKode,
    rbrCF,
    rbrCFPercent,
    firedRules,
    targetRulesFired,
    combinationSteps,

    mostSimilarCase,
    top3Cases,
    allCasesScored: cbrScores,
    cbrSimilarity: mostSimilarCase.similarity,
    cbrSimilarityPercent: mostSimilarCase.similarityPercent,
    totalBobotCBR,

    escalation,
    finalKode,
    finalDiagnosis,
    finalKategori: finalDiagnosis.labelLengkap,
    finalCF,
    finalCFPercent,
    protokolTindakLanjut: finalDiagnosis.protokol,
    statusColor: finalDiagnosis.statusColor,
  };
}
