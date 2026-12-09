import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'sp_stunting_session';

interface VerifiedSessionInfo {
  role: string;
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacSecretString(): Promise<string> {
  if (process.env.AUTH_SECRET) {
    return process.env.AUTH_SECRET;
  }

  const material =
    process.env.MONGODB_URI ||
    process.env.MONGODB_PASSWORD ||
    'dev-only-local-fallback-secret-stunting-2026';

  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest(
    'SHA-256',
    encoder.encode(`sp-stunting-hmac-v1:${material}`)
  );

  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function isStaffRoleString(role?: string): boolean {
  if (!role) return false;
  const norm = role.toLowerCase();
  return (
    norm.includes('petugas') ||
    norm.includes('admin') ||
    norm.includes('bidan') ||
    norm.includes('pakar')
  );
}

async function getVerifiedSession(request: NextRequest): Promise<VerifiedSessionInfo | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const encoder = new TextEncoder();
    const secret = await getHmacSecretString();
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const sigBytes = base64UrlToUint8Array(sigB64);
    const isValidSig = await crypto.subtle.verify(
      'HMAC',
      cryptoKey,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(payloadB64)
    );

    if (!isValidSig) return null;

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(payloadB64));
    const parsed = JSON.parse(payloadJson) as {
      exp?: number;
      user?: { role?: string };
    };

    if (!parsed || !parsed.user || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;

    return { role: parsed.user.role || '' };
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await getVerifiedSession(request);

  // Jika sudah login lalu membuka halaman /login, langsung arahkan ke /dashboard
  if (pathname === '/login') {
    if (session) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Belum login: wajib login dulu untuk membuka /dashboard, /skrining, atau /pengetahuan
  if (!session) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Halaman /pengetahuan (Basis Aturan & Bobot Pakar) KHUSUS untuk Petugas KIA / Pakar
  if (pathname.startsWith('/pengetahuan') && !isStaffRoleString(session.role)) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/login',
    '/dashboard/:path*',
    '/skrining/:path*',
    '/pengetahuan/:path*',
  ],
};
