import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { isValidCronSecret } from '@/lib/security';
import { pullSyncCuelinksOffers } from '@/lib/sync/cuelinks';

export async function GET(request: Request) {
  // Rule 3: Constant-time CRON_SECRET verification
  if (!isValidCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get('page') || '1') || 1;
  const perPage = Number(searchParams.get('per_page') || '50') || 50;
  const searchTerm = searchParams.get('q') || undefined;
  // Cuelinks Travel category ID is "11" by default; pass ?categories=all to fetch all categories
  const categoriesParam = searchParams.get('categories');
  const categories =
    categoriesParam === 'all' ? undefined : categoriesParam || '11';

  try {
    const summary = await pullSyncCuelinksOffers({
      page,
      perPage,
      searchTerm,
      categories,
    });

    if (summary.offersSynced > 0 || summary.cardOffersSynced > 0) {
      revalidateTag('attractions-deals', { expire: 0 });
    }

    return NextResponse.json({
      ok: true,
      provider: 'cuelinks-v3',
      ...summary,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Cuelinks sync failed';
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}