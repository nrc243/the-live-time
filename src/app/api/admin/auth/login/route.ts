import { NextResponse } from 'next/server';
import { createAdminSessionCookie, verifyAdminCredentials } from '@/lib/admin-auth';
import { recordAdminLoginAttempt, sendAdminLoginAlert } from '@/lib/admin-login-audit';
import {
  checkLoginRateLimit,
  clearFailedLoginAttempts,
  consumeLoginRateLimit,
  getClientIp,
} from '@/lib/login-rate-limit';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const userAgent = request.headers.get('user-agent') || '';
  const preCheck = await checkLoginRateLimit(ip);

  if (!preCheck.allowed) {
    const failMeta = {
      identifier: '(rate-limited)',
      success: false,
      reason: `Blocked by rate limit (${preCheck.retryAfterSeconds}s remaining)`,
      ipAddress: ip,
      userAgent,
    };
    await Promise.allSettled([
      recordAdminLoginAttempt(failMeta),
      sendAdminLoginAlert(failMeta),
    ]);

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

  let identifier = '';
  try {
    const body = await request.json();
    identifier = String(body?.username || body?.email || body?.identifier || '').trim();
    const password = String(body?.password || '').trim();

    if (!identifier || !password) {
      const status = await consumeLoginRateLimit(ip);
      const failMeta = {
        identifier: identifier || '(missing-identifier)',
        success: false,
        reason: 'Missing username/email or password',
        ipAddress: ip,
        userAgent,
      };
      await Promise.allSettled([
        recordAdminLoginAttempt(failMeta),
        sendAdminLoginAlert(failMeta),
      ]);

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
      const failMeta = {
        identifier,
        success: false,
        reason: status.blocked
          ? 'Invalid credentials (account locked for 15 minutes)'
          : `Invalid credentials (${status.remainingAttempts} attempts remaining)`,
        ipAddress: ip,
        userAgent,
      };
      await Promise.allSettled([
        recordAdminLoginAttempt(failMeta),
        sendAdminLoginAlert(failMeta),
      ]);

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
    const successMeta = {
      identifier,
      success: true,
      reason: 'Authenticated successfully',
      ipAddress: ip,
      userAgent,
    };
    await Promise.allSettled([
      recordAdminLoginAttempt(successMeta),
      sendAdminLoginAlert(successMeta),
    ]);

    const cookie = createAdminSessionCookie(identifier);
    const response = NextResponse.json({ ok: true, user: identifier });
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch {
    await consumeLoginRateLimit(ip);
    const errMeta = {
      identifier: identifier || '(malformed-request)',
      success: false,
      reason: 'Login request processing error',
      ipAddress: ip,
      userAgent,
    };
    await Promise.allSettled([
      recordAdminLoginAttempt(errMeta),
      sendAdminLoginAlert(errMeta),
    ]);
    return NextResponse.json({ error: 'Unable to process login request.' }, { status: 500 });
  }
}
