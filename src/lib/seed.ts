import { getDatabase } from '@/lib/mongodb';
import { hashPassword } from '@/lib/password';
import { CASE_BASE, INITIAL_PATIENTS, MASTER_GEJALA } from '@/data/knowledge-base';
import { CurrentUser, Gejala, KasusCBR, PatientRecord } from '@/types/stunting';

export interface UserDocument extends CurrentUser {
  email: string;
  passwordHash: string;
  createdAt: string;
}

declare global {
  var _mongoSeededPromise: Promise<void> | undefined;
}

async function runSeed(): Promise<void> {
  const db = await getDatabase();

  // 1. Seed Gejala (G01 - G13)
  const gejalaCol = db.collection<Gejala>('gejala');
  const gejalaCount = await gejalaCol.countDocuments();
  if (gejalaCount === 0) {
    await gejalaCol.insertMany(MASTER_GEJALA.map((item) => ({ ...item })));
    await gejalaCol.createIndex({ kode: 1 }, { unique: true });
  }

  // 2. Seed Basis Kasus CBR (KASUS-001 - KASUS-005)
  const casesCol = db.collection<KasusCBR>('cases');
  const casesCount = await casesCol.countDocuments();
  if (casesCount === 0) {
    await casesCol.insertMany(CASE_BASE.map((item) => ({ ...item })));
    await casesCol.createIndex({ id: 1 }, { unique: true });
  }

  // 3. Seed Rekam Medis Awal (PAS-001 - PAS-004)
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
  }

  // 4. Seed Akun Default (Ibu Hamil & Petugas KIA)
  const usersCol = db.collection<UserDocument>('users');
  const usersCount = await usersCol.countDocuments();
  if (usersCount === 0) {
    const now = new Date().toISOString();
    await usersCol.insertMany([
      {
        email: 'siti.rahma@email.com',
        passwordHash: hashPassword('password123'),
        nama: 'Ny. Siti Rahmawati',
        role: 'Ibu Hamil (Pasien)',
        umur: 24,
        anakKe: 1,
        instansi: 'Puskesmas Sleman - Unit KIA',
        createdAt: now,
      },
      {
        email: 'petugas@puskesmas.id',
        passwordHash: hashPassword('password123'),
        nama: 'Bidan Dewi Kartika, A.Md.Keb',
        role: 'Petugas KIA Puskesmas',
        umur: 31,
        anakKe: 1,
        instansi: 'Puskesmas Sleman - Unit KIA',
        createdAt: now,
      },
    ]);
    await usersCol.createIndex({ email: 1 }, { unique: true });
  }
}

export async function ensureDatabaseSeeded(): Promise<void> {
  if (!global._mongoSeededPromise) {
    global._mongoSeededPromise = runSeed().catch((err) => {
      global._mongoSeededPromise = undefined;
      throw err;
    });
  }
  return global._mongoSeededPromise;
}
