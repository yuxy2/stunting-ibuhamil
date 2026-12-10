import { getDatabase } from '@/lib/mongodb';
import {
  CASE_BASE,
  INITIAL_PATIENTS,
  MASTER_GEJALA,
  MASTER_RULES,
} from '@/data/knowledge-base';
import {
  CurrentUser,
  Gejala,
  KasusCBR,
  PatientRecord,
  ProductionRule,
} from '@/types/stunting';

export interface UserDocument extends CurrentUser {
  email: string;
  passwordHash: string;
  createdAt: string;
}

declare global {
  var _mongoSeededV3Promise: Promise<void> | undefined;
}

async function runSeed(): Promise<void> {
  const db = await getDatabase();

  // 1. Seed / Migrasi Otomatis 15 Indikator Klinis Tervalidasi (G01 - G15)
  const gejalaCol = db.collection<Gejala>('gejala');
  const existingG01 = await gejalaCol.findOne({ kode: 'G01' });
  const existingG15 = await gejalaCol.findOne({ kode: 'G15' });
  const gejalaCount = await gejalaCol.countDocuments();

  if (
    gejalaCount !== MASTER_GEJALA.length ||
    !existingG15 ||
    !existingG01 ||
    existingG01.bobotCBR !== 1.0 ||
    !existingG01.pertanyaan_awam
  ) {
    await gejalaCol.deleteMany({});
    await gejalaCol.insertMany(MASTER_GEJALA.map((item) => ({ ...item })));
    await gejalaCol.createIndex({ kode: 1 }, { unique: true });
  }

  // 2. Seed / Migrasi Otomatis 13 Aturan Produksi (R01 - R13)
  const rulesCol = db.collection<ProductionRule>('rules');
  const rulesCount = await rulesCol.countDocuments();
  if (rulesCount !== MASTER_RULES.length) {
    await rulesCol.deleteMany({});
    await rulesCol.insertMany(MASTER_RULES.map((item) => ({ ...item })));
    await rulesCol.createIndex({ kode: 1 }, { unique: true });
  }

  // 3. Seed / Migrasi Otomatis 15 Basis Kasus CBR Tervalidasi (C01 - C15)
  // Menghapus format lama KASUS-001..005 namun tetap mempertahankan kasus Retain C16+
  const casesCol = db.collection<KasusCBR>('cases');
  await casesCol.deleteMany({ id: { $regex: '^KASUS-' } });

  const c01 = await casesCol.findOne({ id: 'C01' });
  const c15 = await casesCol.findOne({ id: 'C15' });
  if (!c01 || !c15 || !c01.kelas) {
    await casesCol.bulkWrite(
      CASE_BASE.map((item) => ({
        updateOne: {
          filter: { id: item.id },
          update: { $set: { ...item } },
          upsert: true,
        },
      }))
    );
    await casesCol.createIndex({ id: 1 }, { unique: true });
  }

  // 4. Seed Rekam Medis Awal (PAS-001 - PAS-004) bila koleksi masih kosong
  const patientsCol = db.collection<PatientRecord>('patients');
  const patientsCount = await patientsCol.countDocuments();
  if (patientsCount === 0) {
    const baseTime = new Date('2026-10-24T08:00:00.000Z').getTime();
    const initialDocs: PatientRecord[] = INITIAL_PATIENTS.map((p, idx) => ({
      ...p,
      createdAt: new Date(baseTime + idx * 86400000).toISOString(),
    }));
    await patientsCol.insertMany(initialDocs);
    await patientsCol.createIndex({ id: 1 }, { unique: true });
    await patientsCol.createIndex({ createdAt: -1 });
  } else {
    // Perbarui metadata 4 data contoh awal PAS-001..PAS-004 jika masih memakai label lama
    const oldSample = await patientsCol.findOne({ id: 'PAS-001', kodeDiagnosis: { $exists: false } });
    if (oldSample) {
      await patientsCol.bulkWrite(
        INITIAL_PATIENTS.map((item) => ({
          updateOne: {
            filter: { id: item.id, ownerEmail: { $exists: false } },
            update: { $set: { ...item } },
          },
        }))
      );
    }
  }

  // 5. Pastikan indeks unik email pada koleksi users
  const usersCol = db.collection<UserDocument>('users');
  await usersCol.createIndex({ email: 1 }, { unique: true });
}

export async function ensureDatabaseSeeded(): Promise<void> {
  if (!global._mongoSeededV3Promise) {
    global._mongoSeededV3Promise = runSeed().catch((err) => {
      global._mongoSeededV3Promise = undefined;
      throw err;
    });
  }
  return global._mongoSeededV3Promise;
}
