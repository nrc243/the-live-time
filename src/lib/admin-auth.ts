import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getAdminAccount, verifyPasswordAgainstHash } from '@/lib/admin-credentials';

export const ADMIN_SESSION_COOKIE = 'tlt_admin_session';

interface SessionPayload {
  sub: string;
  exp: number;
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.CRON_SECRET ||
    crypto.createHash('sha256').update('the-live-time-local-admin-fallback').digest('hex')
  );
}

function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return encoded + '.' + sig;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed?.sub || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createAdminSessionCookie(username: string): {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    sameSite: 'lax';
    path: string;
    maxAge: number;
    secure: boolean;
  };
} {
  const maxAgeSeconds = 60 * 60 * 24 * 7; // 7 days
  const token = signToken({
    sub: username,
    exp: Date.now() + maxAgeSeconds * 1000,
  });

  return {
    name: ADMIN_SESSION_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: maxAgeSeconds,
      secure: process.env.NODE_ENV === 'production',
    },
  };
}

function timingSafeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function verifyAdminCredentials(identifier: string, password: string): Promise<boolean> {
  const cleanId = identifier.trim().toLowerCase();
  const cleanPass = password.trim();
  if (!cleanId || !cleanPass) return false;

  const account = await getAdminAccount();
  const allowedUsers = [
    account.username,
    account.email,
    process.env.ADMIN_USERNAME,
    process.env.ADMIN_EMAIL,
  ]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => v.trim().toLowerCase());

  const userMatches = allowedUsers.some((u) => timingSafeEquals(cleanId, u));
  if (!userMatches) return false;

  if (verifyPasswordAgainstHash(cleanPass, account.passwordHash)) {
    return true;
  }

  const expectedPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const expectedPasswordHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
  if (expectedPasswordHash && verifyPasswordAgainstHash(cleanPass, expectedPasswordHash)) {
    return true;
  }
  if (expectedPassword && timingSafeEquals(cleanPass, expectedPassword)) {
    return true;
  }

  return false;
}

export async function hasValidAdminSessionCookie(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    return Boolean(verifySessionToken(token));
  } catch {
    return false;
  }
}

export async function isAuthorizedAdminRequest(request: Request): Promise<boolean> {
  if (await hasValidAdminSessionCookie()) {
    return true;
  }

  const authHeader = request.headers.get('authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  if (bearer && cronSecret && timingSafeEquals(bearer, cronSecret)) {
    return true;
  }

  return false;
}
