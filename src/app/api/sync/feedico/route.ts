import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { isValidCronSecret } from '@/lib/security';
import { pullSyncFeedicoOffers } from '@/lib/sync/feedico';

export async function GET(request: Request) {
  if (!isValidCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get('page') || '1') || 1;
  const limit = Number(searchParams.get('limit') || '100') || 100;
  const includeAllCategories = searchParams.get('all') === '1';
  const updatedSinceParam = searchParams.get('updated_since');
  const updatedSinceUnix = updatedSinceParam
    ? Number(updatedSinceParam)
    : undefined;

  try {
    const summary = await pullSyncFeedicoOffers({
      page,
      limit,
      updatedSinceUnix,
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
      provider: 'feedico',
      ...summary,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Feedico sync failed';
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}