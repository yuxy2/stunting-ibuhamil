import { connection } from 'next/server';
import { getSessionUser } from '@/lib/session';

export async function GET() {
  await connection();
  const session = await getSessionUser();

  if (!session) {
    return Response.json({ ok: true, authenticated: false });
  }

  return Response.json({
    ok: true,
    authenticated: true,
    user: session.user,
  });
}
