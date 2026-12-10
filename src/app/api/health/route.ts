import { connection } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { ensureDatabaseSeeded } from '@/lib/seed';

export async function GET() {
  await connection();

  try {
    await ensureDatabaseSeeded();
    const db = await getDatabase();
    await db.command({ ping: 1 });

    const [gejalaCount, rulesCount, casesCount, patientsCount, usersCount] = await Promise.all([
      db.collection('gejala').countDocuments(),
      db.collection('rules').countDocuments(),
      db.collection('cases').countDocuments(),
      db.collection('patients').countDocuments(),
      db.collection('users').countDocuments(),
    ]);

    return Response.json({
      ok: true,
      database: db.databaseName,
      collections: {
        gejala: gejalaCount,
        rules: rulesCount,
        cases: casesCount,
        patients: patientsCount,
        users: usersCount,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal terhubung ke MongoDB Atlas';
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
