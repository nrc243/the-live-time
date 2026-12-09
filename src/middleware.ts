import { NextResponse, type NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);
const SHORT_CODE_REGEX = /^\/(a|b|c|r)\d+$/i;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Keep /go/[id], /api/*, and short URLs (/a1, /b101, /c1, /r1) outside locale rewriting
  if (
    pathname.startsWith('/go') ||
    pathname.startsWith('/api') ||
    SHORT_CODE_REGEX.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Rule 4: Protect /admin routes before rendering
  if (pathname.startsWith('/admin')) {
    const sessionCookie =
      request.cookies.get('better-auth.session_token') ||
      request.cookies.get('__Secure-better-auth.session_token');

    if (!sessionCookie?.value) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  if (pathname.startsWith('/login')) {
    return NextResponse.next();
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!_next|_vercel|.*\\..*).*)'],
};