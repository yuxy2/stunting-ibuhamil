import { connection } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { isStaffRole } from '@/lib/roles';
import { ensureDatabaseSeeded } from '@/lib/seed';
import { getSessionUser } from '@/lib/session';
import { PatientRecord } from '@/types/stunting';

export async function GET() {
  await connection();

  const session = await getSessionUser();
  if (!session) {
    return Response.json(
      { ok: false, message: 'Akses ditolak. Silakan login terlebih dahulu.' },
      { status: 401 }
    );
  }

  try {
    await ensureDatabaseSeeded();
    const db = await getDatabase();

    // Hak Akses:
    // - Petugas KIA Puskesmas: Melihat seluruh rekam medis pasien di Puskesmas
    // - Ibu Hamil (Pasien): HANYA melihat riwayat pemeriksaan miliknya sendiri
    const filter = isStaffRole(session.user.role)
      ? {}
      : { ownerEmail: session.email };

    const patients = await db
      .collection<PatientRecord>('patients')
      .find(filter, { projection: { _id: 0 } })
      .sort({ createdAt: -1, id: -1 })
      .toArray();

    return Response.json({ ok: true, patients });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuat data rekam medis';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return Response.json(
      { ok: false, message: 'Silakan login terlebih dahulu untuk menyimpan rekam medis.' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    await ensureDatabaseSeeded();
    const db = await getDatabase();
    const patientsCol = db.collection<PatientRecord>('patients');

    const existingIds = await patientsCol
      .find({}, { projection: { _id: 0, id: 1 } })
      .toArray();

    let maxNum = 0;
    for (const item of existingIds) {
      const match = item.id?.match(/PAS-(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }

    const nextId = `PAS-${String(maxNum + 1).padStart(3, '0')}`;
    const now = new Date();
    const staffCaller = isStaffRole(session.user.role);

    // Jika yang menyimpan adalah Ibu Hamil (Pasien), pastikan nama tercatat sesuai akun atau inputnya & terkait ke emailnya
    const namaPasien = staffCaller
      ? String(body.nama || '').trim() || 'Ibu Hamil Anonim'
      : String(body.nama || '').trim() || session.user.nama;

    const newRecord: PatientRecord = {
      id: nextId,
      nama: namaPasien,
      usia: Number(body.usia) || session.user.umur || 24,
      usiaKehamilan: Number(body.usiaKehamilan) || 12,
      beratBadan: body.beratBadan !== undefined ? Number(body.beratBadan) : undefined,
      tinggiBadan: body.tinggiBadan !== undefined ? Number(body.tinggiBadan) : undefined,
      lila: Number(body.lila) || 23.5,
      hb: Number(body.hb) || 11.0,
      keluhan: body.keluhan ? String(body.keluhan) : '',
      userCF: body.userCF || {},
      kategori: String(body.kategori || 'P03 (Risiko Rendah / Pertumbuhan Optimal)'),
      cf: typeof body.cf === 'string' ? body.cf : `${Number(body.cfPercent || 0)}%`,
      cbrSimilarity: body.cbrSimilarity ? String(body.cbrSimilarity) : undefined,
      kasusRujukanId: body.kasusRujukanId ? String(body.kasusRujukanId) : undefined,
      solusi: body.solusi ? String(body.solusi) : undefined,
      ownerEmail: session.email,
      recordedBy: session.user.nama,
      tanggal: now.toISOString().split('T')[0],
      createdAt: now.toISOString(),
    };

    await patientsCol.insertOne({ ...newRecord });

    return Response.json({ ok: true, patient: newRecord }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Gagal menyimpan rekam medis ke MongoDB';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
