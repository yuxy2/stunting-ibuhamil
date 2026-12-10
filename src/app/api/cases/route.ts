import { connection } from 'next/server';
import {
  getTrimesterFromWeeks,
  MASTER_DIAGNOSIS,
  MASTER_GEJALA,
} from '@/data/knowledge-base';
import { getDatabase } from '@/lib/mongodb';
import { isStaffRole } from '@/lib/roles';
import { ensureDatabaseSeeded } from '@/lib/seed';
import { getSessionUser } from '@/lib/session';
import { DiagnosisCode, KasusCBR, PatientRecord, TrimesterType } from '@/types/stunting';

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
    const cases = await db
      .collection<KasusCBR>('cases')
      .find({}, { projection: { _id: 0 } })
      .sort({ id: 1 })
      .toArray();

    return Response.json({ ok: true, cases });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuat basis kasus CBR';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return Response.json(
      { ok: false, message: 'Akses ditolak. Silakan login terlebih dahulu.' },
      { status: 401 }
    );
  }

  if (!isStaffRole(session.user.role)) {
    return Response.json(
      {
        ok: false,
        message: 'Hanya Petugas KIA / Pakar yang berwenang melakukan Retain kasus baru ke CBR.',
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    await ensureDatabaseSeeded();
    const db = await getDatabase();
    const casesCol = db.collection<KasusCBR>('cases');

    // Hitung kode kasus berikutnya (minimal C16 agar C01–C15 tetap terjaga)
    const existingIds = await casesCol
      .find({}, { projection: { _id: 0, id: 1 } })
      .toArray();

    let maxNum = 15;
    for (const item of existingIds) {
      const match = item.id?.match(/^C(\d+)$/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }

    const nextId = `C${String(maxNum + 1).padStart(2, '0')}`;
    const kelas: DiagnosisCode =
      body.kelas === 'P01' || body.kelas === 'P02' || body.kelas === 'P03'
        ? body.kelas
        : 'P02';

    const diag = MASTER_DIAGNOSIS[kelas];
    const validCodes = new Set(MASTER_GEJALA.map((g) => g.kode));
    const rawGejala: string[] = Array.isArray(body.gejalaIds) ? body.gejalaIds : [];
    const gejalaIds = Array.from(
      new Set(rawGejala.map((g) => String(g).toUpperCase()).filter((g) => validCodes.has(g)))
    ).sort();

    const usiaKehamilan = Number(body.usiaKehamilan) || 20;
    const validTrimesters: TrimesterType[] = ['Trimester I', 'Trimester II', 'Trimester III'];
    const trimester: TrimesterType = validTrimesters.includes(body.trimester)
      ? body.trimester
      : getTrimesterFromWeeks(usiaKehamilan);

    const usiaIbu = Number(body.usiaIbu) || 25;
    const lila = Number(body.lila) || 23.5;
    const hb = Number(body.hb) || 11.0;

    const defaultTitle = `Kasus Terverifikasi ${trimester} (${diag.nama})`;
    const namaKasus = String(body.namaKasus || '').trim() || defaultTitle;
    const solusiCustom = String(body.solusi || '').trim() || diag.protokol;

    const newCase: KasusCBR = {
      id: nextId,
      namaKasus,
      usiaIbu,
      trimester,
      usiaKehamilan,
      lila,
      hb,
      gejalaIds,
      kelas,
      kategori: diag.labelLengkap,
      solusi: solusiCustom,
      tingkatUrgensi: diag.tingkatUrgensi,
      isBaseline: false,
      sumber: `Retain Terverifikasi (${session.user.nama})`,
      createdAt: new Date().toISOString(),
    };

    await casesCol.insertOne({ ...newCase });

    // Jika berasal dari rekam medis pasien tertentu, tandai bahwa pasien tersebut telah di-retain
    if (body.patientRecordId) {
      await db
        .collection<PatientRecord>('patients')
        .updateOne(
          { id: String(body.patientRecordId) },
          { $set: { retainedCaseId: nextId } }
        );
    }

    return Response.json({ ok: true, newCase }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Gagal menyimpan kasus baru (Retain) ke MongoDB';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
