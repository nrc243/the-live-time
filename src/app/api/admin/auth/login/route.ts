import { NextResponse } from 'next/server';
import { createAdminSessionCookie, verifyAdminCredentials } from '@/lib/admin-auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identifier = String(body?.username || body?.email || body?.identifier || '').trim();
    const password = String(body?.password || '').trim();

    if (!identifier || !password) {
      return NextResponse.json(
        { error: 'Username/email and password are required.' },
        { status: 400 }
      );
    }

    if (!verifyAdminCredentials(identifier, password)) {
      return NextResponse.json(
        { error: 'Invalid admin username/email or password.' },
        { status: 401 }
      );
    }

    const cookie = createAdminSessionCookie(identifier);
    const response = NextResponse.json({ ok: true, user: identifier });
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch {
    return NextResponse.json({ error: 'Unable to process login request.' }, { status: 500 });
  }
}
