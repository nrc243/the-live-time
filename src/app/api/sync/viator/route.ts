import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { isValidCronSecret } from '@/lib/security';
import {
  DEFAULT_VIATOR_TARGETS,
  pullSyncViatorDestination,
  type AttractionCategorySlug,
  type ViatorDestinationTarget,
} from '@/lib/sync/viator';

export async function GET(request: Request) {
  if (!isValidCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const destId = searchParams.get('dest_id') || 'auto';
  const city = searchParams.get('city');
  const country = searchParams.get('country');
  const category = searchParams.get('category') as AttractionCategorySlug | null;
  const count = Number(searchParams.get('count') || '15') || 15;

  const targets: ViatorDestinationTarget[] =
    city && country
      ? [
          {
            destinationId: destId,
            city,
            country,
            defaultCategory: category || 'tour',
            count,
          },
        ]
      : DEFAULT_VIATOR_TARGETS;

  try {
    const results = [];
    let totalSynced = 0;

    for (const target of targets) {
      const summary = await pullSyncViatorDestination(target);
      results.push(summary);
      totalSynced += summary.synced;
    }

    if (totalSynced > 0) {
      revalidateTag('attractions-deals', { expire: 0 });
    }

    return NextResponse.json({
      ok: true,
      provider: 'viator-v2',
      totalSynced,
      destinations: results,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Viator sync failed';
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}