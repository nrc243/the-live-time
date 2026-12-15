import { NextResponse } from 'next/server';
import { createAdminSessionCookie, verifyAdminCredentials } from '@/lib/admin-auth';
import {
  checkLoginRateLimit,
  clearFailedLoginAttempts,
  consumeLoginRateLimit,
  getClientIp,
} from '@/lib/login-rate-limit';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const preCheck = await checkLoginRateLimit(ip);

  if (!preCheck.allowed) {
    return NextResponse.json(
      {
        error: 'Too many failed login attempts. Please try again in ' + preCheck.retryAfterSeconds + ' seconds.',
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(preCheck.retryAfterSeconds),
        },
      }
    );
  }

  try {
    const body = await request.json();
    const identifier = String(body?.username || body?.email || body?.identifier || '').trim();
    const password = String(body?.password || '').trim();

    if (!identifier || !password) {
      const status = await consumeLoginRateLimit(ip);
      return NextResponse.json(
        {
          error: status.blocked
            ? 'Too many failed login attempts. Please try again in 15 minutes.'
            : 'Username/email and password are required.',
        },
        {
          status: status.blocked ? 429 : 400,
          ...(status.blocked ? { headers: { 'Retry-After': String(status.retryAfterSeconds) } } : {}),
        }
      );
    }

    if (!(await verifyAdminCredentials(identifier, password))) {
      const status = await consumeLoginRateLimit(ip);
      return NextResponse.json(
        {
          error: status.blocked
            ? 'Too many failed login attempts. Please try again in 15 minutes.'
            : 'Invalid admin username/email or password. ' + status.remainingAttempts + ' attempts remaining.',
        },
        {
          status: status.blocked ? 429 : 401,
          ...(status.blocked ? { headers: { 'Retry-After': String(status.retryAfterSeconds) } } : {}),
        }
      );
    }

    await clearFailedLoginAttempts(ip);
    const cookie = createAdminSessionCookie(identifier);
    const response = NextResponse.json({ ok: true, user: identifier });
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch {
    await consumeLoginRateLimit(ip);
    return NextResponse.json({ error: 'Unable to process login request.' }, { status: 500 });
  }
}
