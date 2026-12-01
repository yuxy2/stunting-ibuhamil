import { getDatabase } from '@/lib/mongodb';
import { verifyPassword } from '@/lib/password';
import { ensureDatabaseSeeded, UserDocument } from '@/lib/seed';
import { setSessionCookie } from '@/lib/session';
import { CurrentUser } from '@/types/stunting';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return Response.json(
        { ok: false, message: 'Email/No. WhatsApp dan kata sandi wajib diisi.' },
        { status: 400 }
      );
    }

    await ensureDatabaseSeeded();
    const db = await getDatabase();
    const userDoc = await db.collection<UserDocument>('users').findOne({ email });

    if (!userDoc || !verifyPassword(password, userDoc.passwordHash)) {
      return Response.json(
        { ok: false, message: 'Email/No. WhatsApp atau kata sandi tidak sesuai.' },
        { status: 401 }
      );
    }

    const user: CurrentUser = {
      nama: userDoc.nama,
      role: userDoc.role,
      umur: userDoc.umur,
      anakKe: userDoc.anakKe,
      instansi: userDoc.instansi,
    };

    await setSessionCookie(email, user);

    return Response.json({ ok: true, user });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Gagal melakukan autentikasi ke MongoDB';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
