import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { isValidCronSecret } from '@/lib/security';
import { pullSyncLinkMyDealsOffers } from '@/lib/sync/linkmydeals';

export async function GET(request: Request) {
  if (!isValidCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const incremental = searchParams.get('incremental') === '1';
  const includeAllCategories = searchParams.get('all') === '1';
  const lastExtractParam = searchParams.get('last_extract');
  const lastExtractUnix = lastExtractParam
    ? Number(lastExtractParam)
    : undefined;

  try {
    const summary = await pullSyncLinkMyDealsOffers({
      incremental,
      lastExtractUnix,
      includeAllCategories,
    });

    if (
      summary.offersSynced > 0 ||
      summary.offersDeactivated > 0 ||
      summary.cardOffersSynced > 0
    ) {
      revalidateTag('attractions-deals', { expire: 0 });
    }

    return NextResponse.json({
      ok: true,
      provider: 'linkmydeals',
      ...summary,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'LinkMyDeals sync failed';
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}