import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { hasAdminSessionOrCron } from '@/lib/security';
import { syncFeedicoBatch } from '@/lib/sync/feedico';

export async function POST(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    endpoint?: 'coupons' | 'products' | 'both';
    limit?: number;
    maxPages?: number;
  };

  try {
    const result = await syncFeedicoBatch({
      endpoint: body.endpoint ?? 'both',
      limit: body.limit ?? 10,
      maxPages: body.maxPages ?? 1,
    });

    if (result.ok) {
      revalidateTag('attractions-comparison', 'max');
      revalidateTag('attraction-detail', 'max');
      revalidateTag('affiliate-picks', 'max');
    }

    return NextResponse.json(result, { status: result.ok ? 200 : 207 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Feedico sync failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}