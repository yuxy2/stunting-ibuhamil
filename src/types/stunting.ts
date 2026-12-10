export type DiagnosisCode = 'P01' | 'P02' | 'P03';
export type ViewMode = 'awam' | 'nakes';

export interface Gejala {
  kode: string;
  nama: string;
  deskripsi: string;
  pertanyaan: string;
  bantuan: string;
  pertanyaan_awam: string;
  bantuan_info: string;
  kategori: string;
  bobotCBR: number;
  catatanPakar?: string;
  isAutoDetectable?: boolean;
}

export interface DiagnosisInfo {
  kode: DiagnosisCode;
  nama: string;
  labelLengkap: string;
  judulAwam: string;
  pesanEmpatik: string;
  checklistPraktis: string[];
  kriteria: string;
  protokol: string;
  tingkatUrgensi: string;
  statusColor: StatusColor;
}

export interface ProductionRule {
  kode: string;
  kondisi: string;
  deskripsi: string;
  target: DiagnosisCode;
  cfPakar: number;
}

export type TrimesterType = 'Trimester I' | 'Trimester II' | 'Trimester III';

export interface KasusCBR {
  id: string;
  namaKasus: string;
  usiaIbu: number;
  trimester: TrimesterType;
  usiaKehamilan: number;
  lila: number;
  hb: number;
  gejalaIds: string[];
  kelas: DiagnosisCode;
  kategori: string;
  solusi: string;
  tingkatUrgensi: string;
  isBaseline?: boolean;
  sumber?: string;
  createdAt?: string;
}

export interface IndicatorSimilarityDetail {
  kode: string;
  nama: string;
  bobot: number;
  targetVal: number;
  sourceVal: number;
  localSim: number;
  weightedSim: number;
}

export interface ScoredKasusCBR extends KasusCBR {
  matchedWeight: number;
  totalWeight: number;
  similarity: number;
  similarityPercent: number;
  matchedGejalaIds: string[];
  indicatorDetails: IndicatorSimilarityDetail[];
}

export interface FiredRuleDetail {
  kode: string;
  kondisi: string;
  target: DiagnosisCode;
  cfPremis: number;
  cfPakar: number;
  cfRule: number;
  detailPremis: string;
}

export interface CFCombinationStep {
  step: number;
  ruleKode: string;
  expr: string;
  res: number;
}

export interface EscalationInfo {
  triggered: boolean;
  ruleKode: 'R13';
  reason: string;
  previousKode: DiagnosisCode;
  previousCF: number;
  escalatedTo: DiagnosisCode;
  escalatedCF: number;
}

export type StatusColor = 'rose' | 'amber' | 'emerald';

export interface InferenceResult {
  // RBR - Certainty Factor
  rbrKode: DiagnosisCode;
  rbrCF: number;
  rbrCFPercent: number;
  firedRules: FiredRuleDetail[];
  targetRulesFired: FiredRuleDetail[];
  combinationSteps: CFCombinationStep[];

  // CBR - Weighted Nearest Neighbor
  mostSimilarCase: ScoredKasusCBR;
  top3Cases: ScoredKasusCBR[];
  allCasesScored: ScoredKasusCBR[];
  cbrSimilarity: number;
  cbrSimilarityPercent: number;
  totalBobotCBR: number;

  // Hybrid Escalation (R13) & Final Conclusion
  escalation: EscalationInfo;
  finalKode: DiagnosisCode;
  finalDiagnosis: DiagnosisInfo;
  finalKategori: string;
  finalCF: number;
  finalCFPercent: number;
  protokolTindakLanjut: string;
  statusColor: StatusColor;
}

export interface PatientRecord {
  id: string;
  nama: string;
  usia: number;
  trimester?: TrimesterType;
  usiaKehamilan: number;
  beratBadanPraHamil?: number;
  beratBadan?: number;
  tinggiBadan?: number;
  imtPraHamil?: number;
  jarakKehamilan?: number;
  lila: number;
  hb: number;
  keluhan?: string;
  userCF?: UserCFMap;
  gejalaAktif?: string[];
  activeRules?: string[];
  escalatedR13?: boolean;
  kodeDiagnosis?: DiagnosisCode;
  kategori: string;
  cf: string;
  cbrSimilarity?: string;
  kasusRujukanId?: string;
  solusi?: string;
  ownerEmail?: string;
  recordedBy?: string;
  retainedCaseId?: string;
  tanggal: string;
  createdAt?: string;
}

export interface PasienInput {
  nama: string;
  usia: number;
  usiaKehamilan: number;
  beratBadanPraHamil: number;
  beratBadan: number;
  tinggiBadan: number;
  jarakKehamilan: number; // 0 = kehamilan pertama, >0 = jarak dalam tahun
  lila: number;
  belumUkurLila?: boolean;
  hb: number;
  belumPeriksaHb?: boolean;
  keluhan: string;
}

export interface CurrentUser {
  nama: string;
  role: string;
  umur: number;
  anakKe: number;
  instansi: string;
}

export interface CFUserOption {
  label: string;
  shortLabel: string;
  value: number;
  badge: string;
}

export type UserCFMap = Record<string, number>;
