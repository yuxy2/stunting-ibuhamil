import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { CurrentUser } from '@/types/stunting';

const SESSION_COOKIE_NAME = 'sp_stunting_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

interface SessionPayload {
  email: string;
  user: CurrentUser;
  exp: number;
}

function getSessionSecret(): string {
  if (process.env.AUTH_SECRET) {
    return process.env.AUTH_SECRET;
  }

  const material =
    process.env.MONGODB_URI ||
    process.env.MONGODB_PASSWORD ||
    'dev-only-local-fallback-secret-stunting-2026';

  return createHash('sha256').update(`sp-stunting-hmac-v1:${material}`).digest('hex');
}

function signToken(payload: SessionPayload): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sigB64 = createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSigBuffer = createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest();
  const actualSigBuffer = Buffer.from(sigB64, 'base64url');

  if (expectedSigBuffer.length !== actualSigBuffer.length) return null;
  if (!timingSafeEqual(expectedSigBuffer, actualSigBuffer)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8')
    ) as SessionPayload;

    if (!parsed || !parsed.user || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;

    return parsed;
  } catch {
    return null;
  }
}

export async function setSessionCookie(email: string, user: CurrentUser): Promise<void> {
  const token = signToken({
    email,
    user,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser(): Promise<{ email: string; user: CurrentUser } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  return { email: payload.email, user: payload.user };
}
