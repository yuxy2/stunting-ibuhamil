import { connection } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { ensureDatabaseSeeded } from '@/lib/seed';
import { getSessionUser } from '@/lib/session';
import { Gejala, KasusCBR, ProductionRule } from '@/types/stunting';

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

    const [gejala, cases, rules] = await Promise.all([
      db
        .collection<Gejala>('gejala')
        .find({}, { projection: { _id: 0 } })
        .sort({ kode: 1 })
        .toArray(),
      db
        .collection<KasusCBR>('cases')
        .find({}, { projection: { _id: 0 } })
        .sort({ id: 1 })
        .toArray(),
      db
        .collection<ProductionRule>('rules')
        .find({}, { projection: { _id: 0 } })
        .sort({ kode: 1 })
        .toArray(),
    ]);

    return Response.json({ ok: true, gejala, cases, rules });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuat basis pengetahuan';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
