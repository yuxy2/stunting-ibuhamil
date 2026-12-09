import type { NextRequest } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { isStaffRole } from '@/lib/roles';
import { getSessionUser } from '@/lib/session';
import { PatientRecord } from '@/types/stunting';

export async function DELETE(_req: NextRequest, ctx: RouteContext<'/api/patients/[id]'>) {
  const session = await getSessionUser();
  if (!session) {
    return Response.json(
      { ok: false, message: 'Akses ditolak. Silakan login terlebih dahulu.' },
      { status: 401 }
    );
  }

  // Hanya Petugas KIA Puskesmas yang berhak menghapus arsip rekam medis
  if (!isStaffRole(session.user.role)) {
    return Response.json(
      {
        ok: false,
        message: 'Akses ditolak. Hanya Petugas KIA yang berwenang menghapus arsip rekam medis.',
      },
      { status: 403 }
    );
  }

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
