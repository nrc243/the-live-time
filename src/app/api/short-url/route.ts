import { NextRequest, NextResponse } from 'next/server';
import { getShortInfoBySlug, type ShortEntityType } from '@/lib/short-urls';

const VALID_TYPES = new Set<ShortEntityType>([
  'attraction',
  'bank',
  'card',
  'article',
]);

export async function GET(request: NextRequest) {
  const typeParam = (request.nextUrl.searchParams.get('type') || '')
    .trim()
    .toLowerCase() as ShortEntityType;
  const slug = (request.nextUrl.searchParams.get('slug') || '').trim();
  const locale = (request.nextUrl.searchParams.get('locale') || 'en').trim();

  if (!VALID_TYPES.has(typeParam) || !slug) {
    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
  }

  const info = await getShortInfoBySlug(typeParam, slug, locale);
  if (!info) {
    return NextResponse.json({ shortUrl: null }, { status: 404 });
  }

  return NextResponse.json({
    shortCode: info.shortCode,
    shortUrl: `https://${info.shortUrl}`,
  });
}