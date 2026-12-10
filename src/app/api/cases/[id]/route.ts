import type { NextRequest } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { isStaffRole } from '@/lib/roles';
import { getSessionUser } from '@/lib/session';
import { KasusCBR } from '@/types/stunting';

export async function DELETE(_req: NextRequest, ctx: RouteContext<'/api/cases/[id]'>) {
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
        message: 'Hanya Petugas KIA / Pakar yang berwenang menghapus basis kasus CBR.',
      },
      { status: 403 }
    );
  }

  try {
    const { id } = await ctx.params;
    const db = await getDatabase();
    const casesCol = db.collection<KasusCBR>('cases');

    const existing = await casesCol.findOne({ id });
    if (!existing) {
      return Response.json(
        { ok: false, message: `Kasus ${id} tidak ditemukan.` },
        { status: 404 }
      );
    }

    const numMatch = id.match(/^C(\d+)$/i);
    const caseNumber = numMatch ? parseInt(numMatch[1], 10) : 999;
    if (existing.isBaseline || caseNumber <= 15) {
      return Response.json(
        {
          ok: false,
          message: 'Kasus dasar hasil validasi pakar klinis (C01–C15) tidak dapat dihapus.',
        },
        { status: 400 }
      );
    }

    await casesCol.deleteOne({ id });
    return Response.json({ ok: true, deletedId: id });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menghapus kasus CBR';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
