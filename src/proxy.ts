import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'sp_stunting_session';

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

async function hasValidSession(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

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

    if (!isValidSig) return false;

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(payloadB64));
    const parsed = JSON.parse(payloadJson) as { exp?: number; user?: unknown };

    if (!parsed || !parsed.user || typeof parsed.exp !== 'number') return false;
    if (Date.now() > parsed.exp) return false;

    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const authenticated = await hasValidSession(request);

  // Jika sudah login lalu membuka halaman /login, langsung arahkan ke /dashboard
  if (pathname === '/login') {
    if (authenticated) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Proteksi penuh halaman fitur internal (/skrining, /dashboard, /pengetahuan)
  if (!authenticated) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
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
