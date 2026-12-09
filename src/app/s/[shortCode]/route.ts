import { NextRequest, NextResponse } from 'next/server';
import { resolveShortCode } from '@/lib/short-urls';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ shortCode: string }> }
) {
  const { shortCode } = await context.params;
  const info = await resolveShortCode(shortCode, 'en');

  if (!info) {
    return NextResponse.redirect(new URL('/en', request.url), { status: 307 });
  }

  return NextResponse.redirect(new URL(info.canonicalPath, request.url), {
    status: 307,
  });
}