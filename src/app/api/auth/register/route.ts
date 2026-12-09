import { getDatabase } from '@/lib/mongodb';
import { hashPassword } from '@/lib/password';
import { isStaffRole, ROLES } from '@/lib/roles';
import { ensureDatabaseSeeded, UserDocument } from '@/lib/seed';
import { getSessionUser, setSessionCookie } from '@/lib/session';
import { CurrentUser } from '@/types/stunting';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const namaFinal = String(body.namaIbu || '').trim() || 'Ibu Hamil';
    const umurFinal = Number(body.umur) || 25;
    const anakKeFinal = Number(body.anakKe) || 1;

    // Cek apakah pemanggil adalah Petugas KIA yang sedang login dan mendaftarkan rekan petugas baru
    const callerSession = await getSessionUser();
    const callerIsStaff = isStaffRole(callerSession?.user.role);
    const createStaffAccount = Boolean(body.createAsStaff && callerIsStaff);

    // Pendaftaran publik SELALU dikunci ke role Ibu Hamil (Pasien) demi mencegah eskalasi hak akses
    const roleFinal = createStaffAccount ? ROLES.PETUGAS : ROLES.PASIEN;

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
          message: 'Email / No. WhatsApp tersebut sudah terdaftar. Silakan gunakan akun lain.',
        },
        { status: 409 }
      );
    }

    const newUserDoc: UserDocument = {
      email,
      passwordHash: hashPassword(password),
      nama: namaFinal,
      role: roleFinal,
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

    // Jika Petugas KIA sedang membuatkan akun rekan petugas dari Dashboard, jangan timpa cookie sesi adminnya
    if (!createStaffAccount) {
      await setSessionCookie(email, user);
    }

    return Response.json({ ok: true, user }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal mendaftarkan akun ke MongoDB';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
