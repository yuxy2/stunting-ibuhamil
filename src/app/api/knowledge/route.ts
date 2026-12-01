import { connection } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { ensureDatabaseSeeded } from '@/lib/seed';
import { Gejala, KasusCBR } from '@/types/stunting';

export async function GET() {
  await connection();

  try {
    await ensureDatabaseSeeded();
    const db = await getDatabase();

    const [gejala, cases] = await Promise.all([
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
    ]);

    return Response.json({ ok: true, gejala, cases });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuat basis pengetahuan';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
