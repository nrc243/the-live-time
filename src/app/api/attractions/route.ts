import { NextRequest, NextResponse } from 'next/server';
import { getAttractionsPage } from '@/lib/data/attractions';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const data = await getAttractionsPage({
    page: Number(sp.get('page') || 1),
    pageSize: Number(sp.get('pageSize') || 24),
    category: sp.get('category') || 'all',
    destination: sp.get('destination') || 'all',
    search: sp.get('q') || '',
    sortBy:
      (sp.get('sortBy') as 'views' | 'bestPrice' | 'rating' | 'name') || 'views',
  });

  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
    },
  });
}