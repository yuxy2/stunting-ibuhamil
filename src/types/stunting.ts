export interface Gejala {
  kode: string;
  nama: string;
  deskripsi: string;
  kategori: string;
  bobotCBR: number;
  cfPakar: number;
}

export interface KasusCBR {
  id: string;
  namaKasus: string;
  usiaIbu: number;
  usiaKehamilan: number;
  gejalaIds: string[];
  kategori: string;
  cfSistem: number;
  solusi: string;
  tingkatUrgensi: string;
}

export interface MatchedGejalaItem {
  kode: string;
  nama: string;
  bobot: number;
  userCF: number;
}

export interface ScoredKasusCBR extends KasusCBR {
  matchedWeight: number;
  similarity: number;
  similarityPercent: string;
  matchedGejala: MatchedGejalaItem[];
}

export interface CFCalculationItem {
  kode: string;
  nama: string;
  cfUser: number;
  cfPakar: number;
  cfHE: number;
}

export interface CFCombinationStep {
  step: number;
  expr: string;
  res: number;
}

export type StatusColor = 'rose' | 'amber' | 'emerald';

export interface InferenceResult {
  mostSimilarCase: ScoredKasusCBR;
  allCasesScored: ScoredKasusCBR[];
  cbrSimilarityPercent: string;
  cfCalculations: CFCalculationItem[];
  combinationSteps: CFCombinationStep[];
  finalCF: number;
  finalCFPercent: number;
  finalKategori: string;
  statusColor: StatusColor;
}

export interface PatientRecord {
  id: string;
  nama: string;
  usia: number;
  usiaKehamilan: number;
  beratBadan?: number;
  tinggiBadan?: number;
  lila: number;
  hb: number;
  keluhan?: string;
  userCF?: UserCFMap;
  kategori: string;
  cf: string;
  cbrSimilarity?: string;
  kasusRujukanId?: string;
  solusi?: string;
  ownerEmail?: string;
  recordedBy?: string;
  tanggal: string;
  createdAt?: string;
}

export interface PasienInput {
  nama: string;
  usia: number;
  usiaKehamilan: number;
  beratBadan: number;
  tinggiBadan: number;
  lila: number;
  hb: number;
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
  value: number;
  badge: string;
}

export type UserCFMap = Record<string, number>;
