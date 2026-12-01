import { CASE_BASE, MASTER_GEJALA } from '@/data/knowledge-base';
import {
  CFCalculationItem,
  CFCombinationStep,
  Gejala,
  InferenceResult,
  KasusCBR,
  MatchedGejalaItem,
  ScoredKasusCBR,
  StatusColor,
  UserCFMap,
} from '@/types/stunting';

export function calculateHybridInference(
  userCF: UserCFMap,
  gejalaList: Gejala[] = MASTER_GEJALA,
  caseList: KasusCBR[] = CASE_BASE
): InferenceResult | null {
  const activeGejalaIds = Object.keys(userCF).filter((kode) => (userCF[kode] ?? 0) > 0);

  if (activeGejalaIds.length === 0 || gejalaList.length === 0 || caseList.length === 0) {
    return null;
  }

  // 1. Algoritma Case-Based Reasoning (CBR) - Nearest Neighbor Similarity
  const totalBobotSemuaGejala = gejalaList.reduce((acc, curr) => acc + curr.bobotCBR, 0);

  const cbrScores: ScoredKasusCBR[] = caseList.map((kasus) => {
    let matchedWeight = 0;
    const matchedGejala: MatchedGejalaItem[] = [];

    kasus.gejalaIds.forEach((gId) => {
      if (activeGejalaIds.includes(gId)) {
        const gObj = gejalaList.find((m) => m.kode === gId);
        const userWeightMultiplier = userCF[gId] || 1;
        const weightedVal = (gObj ? gObj.bobotCBR : 1) * userWeightMultiplier;
        matchedWeight += weightedVal;
        matchedGejala.push({
          kode: gId,
          nama: gObj?.nama || gId,
          bobot: gObj?.bobotCBR || 1,
          userCF: userCF[gId],
        });
      }
    });

    const similarity = matchedWeight / totalBobotSemuaGejala;
    const cappedSimilarity = Math.min(similarity, 0.99);

    return {
      ...kasus,
      matchedWeight,
      similarity: cappedSimilarity,
      similarityPercent: (cappedSimilarity * 100).toFixed(1),
      matchedGejala,
    };
  });

  cbrScores.sort((a, b) => b.similarity - a.similarity);
  const mostSimilarCase = cbrScores[0];

  // 2. Algoritma Certainty Factor (CF)
  const cfCalculations: CFCalculationItem[] = [];
  activeGejalaIds.forEach((gId) => {
    const gObj = gejalaList.find((m) => m.kode === gId);
    const cfPakar = gObj ? gObj.cfPakar : 0.5;
    const cfUser = userCF[gId];
    const cfHE = cfUser * cfPakar;

    cfCalculations.push({
      kode: gId,
      nama: gObj?.nama || gId,
      cfUser,
      cfPakar,
      cfHE: Number(cfHE.toFixed(4)),
    });
  });

  let combinedCF = 0;
  const combinationSteps: CFCombinationStep[] = [];

  if (cfCalculations.length > 0) {
    combinedCF = cfCalculations[0].cfHE;
    combinationSteps.push({
      step: 1,
      expr: `CF[1] = ${cfCalculations[0].cfHE}`,
      res: combinedCF,
    });

    for (let i = 1; i < cfCalculations.length; i++) {
      const nextCF = cfCalculations[i].cfHE;
      const prevCF = combinedCF;
      combinedCF = prevCF + nextCF * (1 - prevCF);
      combinationSteps.push({
        step: i + 1,
        expr: `${prevCF.toFixed(4)} + ${nextCF.toFixed(4)} * (1 - ${prevCF.toFixed(4)})`,
        res: Number(combinedCF.toFixed(4)),
      });
    }
  }

  // 3. Klasifikasi Kategori Akhir
  let finalKategori = mostSimilarCase.kategori;
  let statusColor: StatusColor = 'emerald';

  if (
    activeGejalaIds.includes('G01') &&
    (activeGejalaIds.includes('G02') || activeGejalaIds.includes('G05'))
  ) {
    finalKategori = 'P01 (Risiko Tinggi Stunting)';
    statusColor = 'rose';
  } else if (
    activeGejalaIds.includes('G01') ||
    activeGejalaIds.includes('G03') ||
    activeGejalaIds.includes('G04')
  ) {
    finalKategori = 'P02 (Risiko Sedang Stunting)';
    statusColor = 'amber';
  } else if (activeGejalaIds.includes('G12') && activeGejalaIds.includes('G13')) {
    finalKategori = 'P03 (Risiko Rendah / Pertumbuhan Optimal)';
    statusColor = 'emerald';
  } else {
    if (mostSimilarCase.kategori.includes('Tinggi')) statusColor = 'rose';
    else if (mostSimilarCase.kategori.includes('Sedang')) statusColor = 'amber';
    else statusColor = 'emerald';
  }

  return {
    mostSimilarCase,
    allCasesScored: cbrScores,
    cbrSimilarityPercent: mostSimilarCase.similarityPercent,
    cfCalculations,
    combinationSteps,
    finalCF: Number(combinedCF.toFixed(4)),
    finalCFPercent: Number((combinedCF * 100).toFixed(1)),
    finalKategori,
    statusColor,
  };
}
