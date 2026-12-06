import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { sql } from 'drizzle-orm';
import { db, withDbScope } from '@/db';
import { isValidCronSecret } from '@/lib/security';
import { pullSyncCuelinksOffers } from '@/lib/sync/cuelinks';
import { pullSyncLinkMyDealsOffers } from '@/lib/sync/linkmydeals';
import { pullSyncFeedicoOffers } from '@/lib/sync/feedico';
import {
  GLOBAL_VIATOR_CATALOG,
  pullSyncViatorDestination,
} from '@/lib/sync/viator';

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
  | 'feedico';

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

async function ensureCheckpointTable() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sync_checkpoints (
      provider TEXT PRIMARY KEY,
      cursor_index INTEGER NOT NULL DEFAULT 0,
      page_offset INTEGER NOT NULL DEFAULT 1,
      last_extract_unix BIGINT,
      last_run_at TIMESTAMPTZ
    )
  `);
}

async function getCheckpoint(provider: string): Promise<CheckpointRow> {
  try {
    const res = await db.execute(
      sql`SELECT provider, cursor_index, page_offset, last_extract_unix FROM sync_checkpoints WHERE provider = ${provider} LIMIT 1`
    );
    const rows =
      (res as unknown as { rows?: CheckpointRow[] }).rows ||
      (res as unknown as CheckpointRow[]);
    if (rows[0]) {
      return rows[0];
    }
  } catch {
    await ensureCheckpointTable();
  }
  return { provider, cursor_index: 0, page_offset: 1, last_extract_unix: null };
}

async function saveCheckpoint(
  provider: string,
  cursorIndex: number,
  pageOffset: number,
  lastExtractUnix: number | null
) {
  const runUpsert = () =>
    db.execute(
      sql`INSERT INTO sync_checkpoints (provider, cursor_index, page_offset, last_extract_unix, last_run_at)
          VALUES (${provider}, ${cursorIndex}, ${pageOffset}, ${lastExtractUnix}, now())
          ON CONFLICT (provider) DO UPDATE SET
            cursor_index = EXCLUDED.cursor_index,
            page_offset = EXCLUDED.page_offset,
            last_extract_unix = COALESCE(EXCLUDED.last_extract_unix, sync_checkpoints.last_extract_unix),
            last_run_at = now()`
    );

  try {
    await runUpsert();
  } catch {
    await ensureCheckpointTable();
    await runUpsert();
  }
}

export async function GET(request: Request) {
  if (!isValidCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return withDbScope(async () => {
    const startedAt = Date.now();
    const { searchParams } = new URL(request.url);
    const requestedProvider = searchParams.get('provider') as SyncSlice | null;
    const forceFull = searchParams.get('full') === '1';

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

    const report: Record<string, unknown> = {};
    let totalChanges = 0;

    try {
      let activeSlice: SyncSlice;
      let nextSlice: SyncSlice;

      if (requestedProvider && availableSlices.includes(requestedProvider)) {
        activeSlice = requestedProvider;
        nextSlice = requestedProvider;
      } else {
        const routerCp = await getCheckpoint('cron_router');
        const idx = routerCp.cursor_index % availableSlices.length;
        const nextIdx = (idx + 1) % availableSlices.length;
        activeSlice = availableSlices[idx];
        nextSlice = availableSlices[nextIdx];
        await saveCheckpoint('cron_router', nextIdx, 1, null);
      }

      // 1A. Cuelinks Travel Category
      if (activeSlice === 'cuelinks_cat') {
        try {
          const cp = await getCheckpoint('cuelinks_cat');
          const page = cp.page_offset || 1;
          const res = await pullSyncCuelinksOffers({
            page,
            perPage: 40,
            categories: '11',
          });
          const nextPage = page >= 3 ? 1 : page + 1;
          await saveCheckpoint('cuelinks_cat', 0, nextPage, null);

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

      // 2. LinkMyDeals (paginated initial sync -> automatic incremental delta sync)
      if (activeSlice === 'linkmydeals') {
        try {
          const cp = await getCheckpoint('linkmydeals');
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
            await saveCheckpoint('linkmydeals', lmd.nextOffset, 1, null);
          } else {
            await saveCheckpoint('linkmydeals', 0, 1, nextUnix);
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

      // 3. Viator Catalog (1 city x 8 products per invocation)
      if (activeSlice === 'viator') {
        try {
          const cp = await getCheckpoint('viator');
          const totalCities = GLOBAL_VIATOR_CATALOG.length;
          const cityIndex = cp.cursor_index % totalCities;
          const pageStart = cp.page_offset || 1;
          const target = GLOBAL_VIATOR_CATALOG[cityIndex];

          const res = await pullSyncViatorDestination({
            ...target,
            count: 6,
            start: pageStart,
          });

          const nextCityIndex = (cityIndex + 1) % totalCities;
          const wrappedAround = cityIndex + 1 >= totalCities;
          const nextPageOffset = wrappedAround
            ? pageStart >= 145
              ? 1
              : pageStart + 6
            : pageStart;

          await saveCheckpoint('viator', nextCityIndex, nextPageOffset, null);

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

      // 4. Feedico Partner Hub
      if (activeSlice === 'feedico') {
        try {
          const cp = await getCheckpoint('feedico');
          const page = cp.page_offset || 1;
          const res = await pullSyncFeedicoOffers({ page, limit: 40 });
          const nextPage = page >= 3 ? 1 : page + 1;
          await saveCheckpoint('feedico', 0, nextPage, null);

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
  });
}

export async function POST(request: Request) {
  return GET(request);
}