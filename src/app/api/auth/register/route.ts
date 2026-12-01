import { getDatabase } from '@/lib/mongodb';
import { hashPassword } from '@/lib/password';
import { ensureDatabaseSeeded, UserDocument } from '@/lib/seed';
import { setSessionCookie } from '@/lib/session';
import { CurrentUser } from '@/types/stunting';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const namaFinal = String(body.namaIbu || '').trim() || 'Ibu Hamil Baru';
    const umurFinal = Number(body.umur) || 24;
    const anakKeFinal = Number(body.anakKe) || 1;

    if (!email || !password) {
      return Response.json(
        { ok: false, message: 'Email/No. WhatsApp dan kata sandi wajib diisi.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return Response.json(
        { ok: false, message: 'Kata sandi minimal harus terdiri dari 6 karakter.' },
        { status: 400 }
      );
    }

    await ensureDatabaseSeeded();
    const db = await getDatabase();
    const usersCol = db.collection<UserDocument>('users');

    const existing = await usersCol.findOne({ email });
    if (existing) {
      return Response.json(
        {
          ok: false,
          message: 'Email / No. WhatsApp tersebut sudah terdaftar. Silakan masuk (Login).',
        },
        { status: 409 }
      );
    }

    const newUserDoc: UserDocument = {
      email,
      passwordHash: hashPassword(password),
      nama: namaFinal,
      role: 'Ibu Hamil (Pasien)',
      umur: umurFinal,
      anakKe: anakKeFinal,
      instansi: 'Puskesmas Sleman - Unit KIA',
      createdAt: new Date().toISOString(),
    };

    await usersCol.insertOne({ ...newUserDoc });

    const user: CurrentUser = {
      nama: newUserDoc.nama,
      role: newUserDoc.role,
      umur: newUserDoc.umur,
      anakKe: newUserDoc.anakKe,
      instansi: newUserDoc.instansi,
    };

    await setSessionCookie(email, user);

    return Response.json({ ok: true, user }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal mendaftarkan akun ke MongoDB';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
