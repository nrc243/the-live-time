import { NextResponse } from 'next/server';
import { createAdminSessionCookie, verifyAdminCredentials } from '@/lib/admin-auth';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// In-memory store per Node instance
const failedAttemptsByIp = new Map<string, RateLimitEntry>();

function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

function getActiveBlock(ip: string, now: number): RateLimitEntry | null {
  const entry = failedAttemptsByIp.get(ip);
  if (!entry) return null;
  if (now > entry.resetAt) {
    failedAttemptsByIp.delete(ip);
    return null;
  }
  return entry;
}

function recordFailedAttempt(ip: string, now: number): RateLimitEntry {
  const existing = getActiveBlock(ip, now);
  if (!existing) {
    const created: RateLimitEntry = { count: 1, resetAt: now + WINDOW_MS };
    failedAttemptsByIp.set(ip, created);
    return created;
  }
  existing.count += 1;
  failedAttemptsByIp.set(ip, existing);
  return existing;
}

function clearFailedAttempts(ip: string): void {
  failedAttemptsByIp.delete(ip);
}

export async function POST(request: Request) {
  const now = Date.now();
  const ip = getClientIp(request);
  const currentEntry = getActiveBlock(ip, now);

  if (currentEntry && currentEntry.count >= MAX_FAILED_ATTEMPTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((currentEntry.resetAt - now) / 1000));
    return NextResponse.json(
      {
        error: 'Too many failed login attempts. Please try again in ' + retryAfterSeconds + ' seconds.',
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfterSeconds),
        },
      }
    );
  }

  try {
    const body = await request.json();
    const identifier = String(body?.username || body?.email || body?.identifier || '').trim();
    const password = String(body?.password || '').trim();

    if (!identifier || !password) {
      recordFailedAttempt(ip, now);
      return NextResponse.json(
        { error: 'Username/email and password are required.' },
        { status: 400 }
      );
    }

    if (!verifyAdminCredentials(identifier, password)) {
      const updated = recordFailedAttempt(ip, now);
      const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - updated.count);
      return NextResponse.json(
        {
          error:
            remaining > 0
              ? 'Invalid admin username/email or password. ' + remaining + ' attempts remaining.'
              : 'Too many failed login attempts. Please try again in 15 minutes.',
        },
        { status: updated.count >= MAX_FAILED_ATTEMPTS ? 429 : 401 }
      );
    }

    clearFailedAttempts(ip);
    const cookie = createAdminSessionCookie(identifier);
    const response = NextResponse.json({ ok: true, user: identifier });
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch {
    recordFailedAttempt(ip, now);
    return NextResponse.json({ error: 'Unable to process login request.' }, { status: 500 });
  }
}
