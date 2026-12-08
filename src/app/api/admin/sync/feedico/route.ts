import { NextResponse } from 'next/server';
import { isValidCronSecret } from '@/lib/security';
import { syncFeedicoBatch } from '@/lib/sync/feedico';

export async function POST(request: Request) {
  if (!isValidCronSecret(request.headers.get('authorization'))) {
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
    return NextResponse.json(result, { status: result.ok ? 200 : 207 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Feedico sync failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}