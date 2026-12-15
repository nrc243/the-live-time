import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { isValidCronSecret } from '@/lib/security';
import { pullSyncCuelinksOffers } from '@/lib/sync/cuelinks';
import { pullSyncLinkMyDealsOffers } from '@/lib/sync/linkmydeals';
import { pullSyncFeedicoOffers } from '@/lib/sync/feedico';
import {
  GLOBAL_VIATOR_CATALOG,
  pullSyncViatorDestination,
} from '@/lib/sync/viator';
import { pullSyncTiqetsProducts } from '@/lib/sync/tiqets';
import {
  isTravelpayoutsLinkApiConfigured,
  pullSyncTravelpayoutsLinks,
} from '@/lib/sync/travelpayouts';

interface CheckpointRow {
  provider: string;
  cursor_index: number;
  page_offset: number;
  last_extract_unix: string | number | null;
}

type SyncSlice =
  | 'cuelinks_cat'
  | 'cuelinks_search'
  | 'linkmydeals'
  | 'viator'
  | 'tiqets'
  | 'travelpayouts'
  | 'feedico';

function resolveSupabaseRestConfig(): { url: string; key: string } {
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

  if (!url || !key) {
    throw new Error('Supabase URL or API key is missing in environment');
  }

  return { url, key };
}

function formatSyncError(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  const details: string[] = [err.message];
  const pgErr = err as Error & {
    code?: string;
    cause?: { code?: string; message?: string; errors?: Error[] };
  };
  if (pgErr.code) details.push(`code=${pgErr.code}`);
  if (pgErr.cause?.code) details.push(`causeCode=${pgErr.cause.code}`);
  if (pgErr.cause?.message) details.push(`cause=${pgErr.cause.message}`);
  if (Array.isArray(pgErr.cause?.errors)) {
    details.push(
      `errors=${pgErr.cause.errors.map((e) => e.message).join('; ')}`
    );
  }
  return details.filter(Boolean).join(' | ');
}

async function getCheckpoint(
  sb: { url: string; key: string },
  provider: string
): Promise<CheckpointRow> {
  const fallbackCursor = Math.floor(Date.now() / (6 * 3600 * 1000));
  try {
    const res = await fetch(
      `${sb.url}/rest/v1/sync_checkpoints?provider=eq.${encodeURIComponent(provider)}&select=provider,cursor_index,page_offset,last_extract_unix&limit=1`,
      {
        headers: {
          apikey: sb.key,
          Authorization: `Bearer ${sb.key}`,
        },
        cache: 'no-store',
      }
    );
    if (res.ok) {
      const rows = (await res.json()) as CheckpointRow[];
      if (rows[0]) {
        return rows[0];
      }
    }
  } catch {
    // Fall back to deterministic time-based cursor if table is absent
  }
  return {
    provider,
    cursor_index: fallbackCursor,
    page_offset: 1,
    last_extract_unix: null,
  };
}

async function saveCheckpoint(
  sb: { url: string; key: string },
  provider: string,
  cursorIndex: number,
  pageOffset: number,
  lastExtractUnix: number | null
) {
  try {
    const payload: Record<string, unknown> = {
      provider,
      cursor_index: cursorIndex,
      page_offset: pageOffset,
      last_run_at: new Date().toISOString(),
    };
    if (lastExtractUnix !== null) {
      payload.last_extract_unix = lastExtractUnix;
    }

    await fetch(`${sb.url}/rest/v1/sync_checkpoints?on_conflict=provider`, {
      method: 'POST',
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify([payload]),
    });
  } catch {
    // Do not fail sync response if checkpoint table write is skipped
  }
}


async function pruneExpiredAdminLoginAttempts(): Promise<number> {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '').trim();
  if (!supabaseUrl || !serviceKey) return 0;

  const nowIso = new Date().toISOString();
  const staleCutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const headers = {
    apikey: serviceKey,
    Authorization: 'Bearer ' + serviceKey,
    Prefer: 'return=representation',
  };

  let pruned = 0;
  try {
    const expiredRes = await fetch(
      supabaseUrl + '/rest/v1/admin_login_attempts?blocked_until=lt.' + encodeURIComponent(nowIso),
      { method: 'DELETE', headers, cache: 'no-store' }
    );
    if (expiredRes.ok) {
      const deleted = (await expiredRes.json()) as unknown[];
      if (Array.isArray(deleted)) pruned += deleted.length;
    }

    const staleRes = await fetch(
      supabaseUrl + '/rest/v1/admin_login_attempts?blocked_until=is.null&updated_at=lt.' + encodeURIComponent(staleCutoffIso),
      { method: 'DELETE', headers, cache: 'no-store' }
    );
    if (staleRes.ok) {
      const deletedStale = (await staleRes.json()) as unknown[];
      if (Array.isArray(deletedStale)) pruned += deletedStale.length;
    }
  } catch {
    // Non-blocking cleanup step
  }
  return pruned;
}
export async function GET(request: Request) {
  if (!isValidCronSecret(request.headers.get('authorization'))) {
  const prunedLoginAttempts = await pruneExpiredAdminLoginAttempts();

    return NextResponse.json({ prunedLoginAttempts, error: 'Unauthorized' }, { status: 401 });
  }

  const startedAt = Date.now();
  const { searchParams } = new URL(request.url);
  const requestedProvider = searchParams.get('provider') as SyncSlice | null;
  const mode = searchParams.get('mode');
  const forceFull = searchParams.get('full') === '1';

  if (mode === 'feedico' && !process.env.FEEDICO_API_KEY) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      mode,
      message: 'FEEDICO_API_KEY not configured yet',
    });
  }

  const availableSlices: SyncSlice[] = [];
  if (process.env.CUELINKS_API_KEY) {
    availableSlices.push('cuelinks_cat', 'cuelinks_search');
  }
  if (process.env.LINKMYDEALS_API_KEY) {
    availableSlices.push('linkmydeals');
  }
  if (process.env.VIATOR_API_KEY) {
    availableSlices.push('viator');
  }
  if (process.env.TIQETS_API_URL && process.env.TIQETS_API_TOKEN) {
    availableSlices.push('tiqets');
  }
  if (isTravelpayoutsLinkApiConfigured()) {
    availableSlices.push('travelpayouts');
  }
  if (process.env.FEEDICO_API_KEY) {
    availableSlices.push('feedico');
  }

  if (availableSlices.length === 0) {
    return NextResponse.json({
      ok: true,
      totalChanges: 0,
      message: 'No provider API keys configured',
    });
  }

  const sb = resolveSupabaseRestConfig();
  const report: Record<string, unknown> = {};
  let totalChanges = 0;

  try {
    let activeSlice: SyncSlice;
    let nextSlice: SyncSlice;

    if (requestedProvider && availableSlices.includes(requestedProvider)) {
      activeSlice = requestedProvider;
      nextSlice = requestedProvider;
    } else if (mode === 'feedico' && availableSlices.includes('feedico')) {
      activeSlice = 'feedico';
      nextSlice = 'feedico';
    } else {
      const routerCp = await getCheckpoint(sb, 'cron_router');
      const idx = Math.abs(Number(routerCp.cursor_index || 0)) % availableSlices.length;
      const nextIdx = (idx + 1) % availableSlices.length;
      activeSlice = availableSlices[idx];
      nextSlice = availableSlices[nextIdx];
      await saveCheckpoint(sb, 'cron_router', nextIdx, 1, null);
    }

    // 1A. Cuelinks Travel Category
    if (activeSlice === 'cuelinks_cat') {
      try {
        const cp = await getCheckpoint(sb, 'cuelinks_cat');
        const page = cp.page_offset || 1;
        const res = await pullSyncCuelinksOffers({
          page,
          perPage: 40,
          categories: '11',
        });
        const nextPage = page >= 3 ? 1 : page + 1;
        await saveCheckpoint(sb, 'cuelinks_cat', 0, nextPage, null);

        report.cuelinks_cat = { ok: true, page, nextPage, ...res };
        totalChanges += res.offersSynced + res.cardOffersSynced;
      } catch (err) {
        report.cuelinks_cat = { ok: false, error: formatSyncError(err) };
      }
    }

    // 1B. Cuelinks Targeted Searches (Klook + Bank/Card offers)
    if (activeSlice === 'cuelinks_search') {
      try {
        const klookRes = await pullSyncCuelinksOffers({
          page: 1,
          perPage: 25,
          searchTerm: 'klook',
        });
        const cardRes = await pullSyncCuelinksOffers({
          page: 1,
          perPage: 25,
          searchTerm: 'card',
        });
        const offersSynced = klookRes.offersSynced + cardRes.offersSynced;
        const cardOffersSynced =
          klookRes.cardOffersSynced + cardRes.cardOffersSynced;

        report.cuelinks_search = { ok: true, offersSynced, cardOffersSynced };
        totalChanges += offersSynced + cardOffersSynced;
      } catch (err) {
        report.cuelinks_search = { ok: false, error: formatSyncError(err) };
      }
    }

    // 2. LinkMyDeals
    if (activeSlice === 'linkmydeals') {
      try {
        const cp = await getCheckpoint(sb, 'linkmydeals');
        const lastUnix = cp.last_extract_unix
          ? Number(cp.last_extract_unix)
          : undefined;
        const useIncremental = !forceFull && Boolean(lastUnix);
        const startOffset = useIncremental ? 0 : Number(cp.cursor_index || 0);
        const nextUnix = Math.floor(Date.now() / 1000);

        const lmd = await pullSyncLinkMyDealsOffers({
          incremental: useIncremental,
          lastExtractUnix: lastUnix,
          startOffset,
          maxOperations: 20,
        });

        if (!useIncremental && lmd.hasMore) {
          await saveCheckpoint(sb, 'linkmydeals', lmd.nextOffset, 1, null);
        } else {
          await saveCheckpoint(sb, 'linkmydeals', 0, 1, nextUnix);
        }

        report.linkmydeals = {
          ok: true,
          incremental: useIncremental,
          startOffset,
          ...lmd,
        };
        totalChanges +=
          lmd.offersSynced + lmd.offersDeactivated + lmd.cardOffersSynced;
      } catch (err) {
        report.linkmydeals = { ok: false, error: formatSyncError(err) };
      }
    }

    // 3. Viator Catalog
    if (activeSlice === 'viator') {
      try {
        const cp = await getCheckpoint(sb, 'viator');
        const totalCities = GLOBAL_VIATOR_CATALOG.length;
        const cityIndex = Math.abs(Number(cp.cursor_index || 0)) % totalCities;
        const pageStart = cp.page_offset || 1;
        const target = GLOBAL_VIATOR_CATALOG[cityIndex];
        const res = await pullSyncViatorDestination({
          ...target,
          count: 5,
          start: pageStart,
        });

        const nextCityIndex = (cityIndex + 1) % totalCities;
        const wrappedAround = cityIndex + 1 >= totalCities;
        const nextPageOffset = wrappedAround
          ? pageStart >= 145
            ? 1
            : pageStart + 6
          : pageStart;

        await saveCheckpoint(sb, 'viator', nextCityIndex, nextPageOffset, null);

        report.viator = {
          ok: true,
          city: target.city,
          pageStart,
          nextCityIndex,
          nextPageOffset,
          ...res,
        };
        totalChanges += res.synced;
      } catch (err) {
        report.viator = { ok: false, error: formatSyncError(err) };
      }
    }

    // 4. Tiqets Attractions & Deep Links
    if (activeSlice === 'tiqets') {
      try {
        const cp = await getCheckpoint(sb, 'tiqets');
        const cityIndex = Math.abs(Number(cp.cursor_index || 0));
        const cityFilter =
          GLOBAL_VIATOR_CATALOG.length > 0
            ? GLOBAL_VIATOR_CATALOG[cityIndex % GLOBAL_VIATOR_CATALOG.length]?.city
            : undefined;
        const res = await pullSyncTiqetsProducts({
          city: cityFilter,
          limit: 25,
        });
        await saveCheckpoint(sb, 'tiqets', cityIndex + 1, 1, null);

        report.tiqets = { ok: true, city: cityFilter || 'all', ...res };
        totalChanges += res.syncedProducts + res.matchedAttractions;
      } catch (err) {
        report.tiqets = { ok: false, error: formatSyncError(err) };
      }
    }

    // 5. Travelpayouts Partner Links Conversion
    if (activeSlice === 'travelpayouts') {
      try {
        const res = await pullSyncTravelpayoutsLinks({ limit: 20 });
        report.travelpayouts = { ok: true, ...res };
        totalChanges += res.converted;
      } catch (err) {
        report.travelpayouts = { ok: false, error: formatSyncError(err) };
      }
    }

    // 6. Feedico Partner Hub
    if (activeSlice === 'feedico') {
      try {
        const cp = await getCheckpoint(sb, 'feedico');
        const page = cp.page_offset || 1;

        const res = await pullSyncFeedicoOffers({ page, limit: 10 });
        const nextPage = page >= 3 ? 1 : page + 1;
        await saveCheckpoint(sb, 'feedico', 0, nextPage, null);

        report.feedico = { ok: true, page, nextPage, ...res };
        totalChanges += res.offersSynced + res.cardOffersSynced;
      } catch (err) {
        report.feedico = { ok: false, error: formatSyncError(err) };
      }
    }

    if (totalChanges > 0) {
      try {
        revalidateTag('attractions-deals', { expire: 0 });
      } catch (cacheErr) {
        console.warn('revalidateTag skipped on Workers:', cacheErr);
      }
    }

    return NextResponse.json({
      ok: true,
      mode: mode || 'auto',
      slice: activeSlice,
      nextSlice,
      totalChanges,
      durationMs: Date.now() - startedAt,
      providers: report,
    });
  } catch (err) {
    console.error('sync-deals fatal error:', err);
    return NextResponse.json(
      { ok: false, error: formatSyncError(err) },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}