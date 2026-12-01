import type { NextRequest } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { PatientRecord } from '@/types/stunting';

export async function DELETE(_req: NextRequest, ctx: RouteContext<'/api/patients/[id]'>) {
  try {
    const { id } = await ctx.params;
    const db = await getDatabase();
    const result = await db.collection<PatientRecord>('patients').deleteOne({ id });

    if (result.deletedCount === 0) {
      return Response.json(
        { ok: false, message: `Rekam medis ${id} tidak ditemukan.` },
        { status: 404 }
      );
    }

    return Response.json({ ok: true, deletedId: id });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menghapus rekam medis';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
