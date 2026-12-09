import { NextResponse, type NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);
const SHORT_CODE_REGEX = /^\/((?:a|b|c|r)\d+)$/i;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rewrite short URLs (/a1, /b1, /c1, /r1) to /s/<code> without locale prefixing
  const shortMatch = pathname.match(SHORT_CODE_REGEX);
  if (shortMatch) {
    const rewriteUrl = new URL(`/s/${shortMatch[1].toLowerCase()}`, request.url);
    return NextResponse.rewrite(rewriteUrl);
  }

  // Keep /s/*, /go/[id], and /api/* completely outside locale rewriting
  if (
    pathname.startsWith('/s/') ||
    pathname.startsWith('/go') ||
    pathname.startsWith('/api')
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