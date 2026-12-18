import { hasAdminSessionOrCron } from '@/lib/security';
import { NextResponse } from 'next/server';
import {
  getActiveKlookCampaigns,
  revokeKlookCampaignCode,
  syncKlookCampaigns,
  type KlookCampaignInput,
} from '@/lib/sync/klook';
import { revalidateTag } from 'next/cache';

async function isAuthorized(request: Request): Promise<boolean> {
  return hasAdminSessionOrCron(request);
}

export async function GET(request: Request) {
  if (!await isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const campaigns = await getActiveKlookCampaigns();
  return NextResponse.json({ campaigns });
}

export async function POST(request: Request) {
  if (!await isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const campaigns: KlookCampaignInput[] = Array.isArray(body?.campaigns)
      ? body.campaigns
      : body?.code
        ? [body as KlookCampaignInput]
        : [];

    if (campaigns.length === 0) {
      return NextResponse.json(
        { error: 'Provide at least one Klook campaign with a promo code.' },
        { status: 400 }
      );
    }

    const result = await syncKlookCampaigns(campaigns);
    revalidateTag('attractions-comparison', 'max');
    revalidateTag('attraction-detail', 'max');
    const active = await getActiveKlookCampaigns();
    return NextResponse.json({ ok: true, ...result, campaigns: active });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sync failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!await isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  if (!code) {
    return NextResponse.json({ error: 'Missing code parameter' }, { status: 400 });
  }

  await revokeKlookCampaignCode(code);
  revalidateTag('attractions-comparison', 'max');
  revalidateTag('attraction-detail', 'max');
  const active = await getActiveKlookCampaigns();
  return NextResponse.json({ ok: true, campaigns: active });
}