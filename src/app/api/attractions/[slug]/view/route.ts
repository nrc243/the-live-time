import { NextRequest, NextResponse } from 'next/server';
import { getAttractionBySlug } from '@/lib/data/attractions';
import { getAttractionsPage } from '@/lib/data/attractions';

function resolveSupabaseConfig(): { url: string; key: string } | null {
  const explicit =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  let url = '';
  if (explicit) {
    url = explicit.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  } else {
    const dbUrl = process.env.DATABASE_URL || '';
    const match = dbUrl.match(/postgres\.([a-z0-9]+)/i);
    if (match?.[1]) {
      url = `https://${match[1]}.supabase.co`;
    }
  }

  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';

  if (!url || !key) return null;
  return { url, key };
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const decodedSlug = decodeURIComponent(slug || '').trim();
  if (!decodedSlug) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    const matched = await getAttractionBySlug(decodedSlug);
    const deals = matched?.partnerDeals || [];
    const baseCount = deals.reduce(
      (sum, d) => sum + (Number(d.clickCount) || 0),
      0
    );

    const targetOfferId = deals.find((d) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        String(d.offerId || '')
      )
    )?.offerId;

    const config = resolveSupabaseConfig();
    if (config && targetOfferId) {
      await fetch(`${config.url}/rest/v1/rpc/increment_offer_click_count`, {
        method: 'POST',
        headers: {
          apikey: config.key,
          Authorization: `Bearer ${config.key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ p_offer_id: targetOfferId }),
        cache: 'no-store',
      }).catch(() => null);
    }

    return NextResponse.json({
      ok: true,
      count: baseCount + 1,
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const data = await getAttractionsPage({
    page: Number(sp.get('page') || 1),
    pageSize: Number(sp.get('pageSize') || 24),
    category: sp.get('category') || 'all',
    destination: sp.get('destination') || 'all',
    search: sp.get('q') || '',
    sortBy: (sp.get('sortBy') as 'views' | 'bestPrice' | 'rating' | 'name') || 'views',
  });

  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
    },
  });
}