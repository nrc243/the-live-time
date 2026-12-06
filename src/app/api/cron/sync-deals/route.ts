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
  type ViatorDestinationTarget,
} from '@/lib/sync/viator';

interface CheckpointRow {
  provider: string;
  cursor_index: number;
  page_offset: number;
  last_extract_unix: string | number | null;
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
  await ensureCheckpointTable();
  const res = await db.execute(
    sql`SELECT provider, cursor_index, page_offset, last_extract_unix FROM sync_checkpoints WHERE provider = ${provider} LIMIT 1`
  );
  const rows =
    (res as unknown as { rows?: CheckpointRow[] }).rows ||
    (res as unknown as CheckpointRow[]);
  if (rows[0]) {
    return rows[0];
  }
  await db.execute(
    sql`INSERT INTO sync_checkpoints (provider, cursor_index, page_offset, last_extract_unix) VALUES (${provider}, 0, 1, NULL) ON CONFLICT (provider) DO NOTHING`
  );
  return { provider, cursor_index: 0, page_offset: 1, last_extract_unix: null };
}

async function saveCheckpoint(
  provider: string,
  cursorIndex: number,
  pageOffset: number,
  lastExtractUnix: number | null
) {
  await ensureCheckpointTable();
  await db.execute(
    sql`INSERT INTO sync_checkpoints (provider, cursor_index, page_offset, last_extract_unix, last_run_at)
        VALUES (${provider}, ${cursorIndex}, ${pageOffset}, ${lastExtractUnix}, now())
        ON CONFLICT (provider) DO UPDATE SET
          cursor_index = EXCLUDED.cursor_index,
          page_offset = EXCLUDED.page_offset,
          last_extract_unix = COALESCE(EXCLUDED.last_extract_unix, sync_checkpoints.last_extract_unix),
          last_run_at = now()`
  );
}

export async function GET(request: Request) {
  if (!isValidCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return withDbScope(async () => {
    const startedAt = Date.now();
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'fast';
    const forceFull = searchParams.get('full') === '1';

    const runCoupons = mode === 'fast' || mode === 'coupons' || mode === 'all';
    const runCatalog = mode === 'fast' || mode === 'catalog' || mode === 'all';
    const runFeedico = mode === 'feedico' || mode === 'all';

    const report: Record<string, unknown> = {};
    let totalChanges = 0;

    try {
      // 1. Cuelinks API v3
      if (runCoupons && process.env.CUELINKS_API_KEY) {
        try {
          const [p1, p2, klookRes, cardRes] = await Promise.all([
            pullSyncCuelinksOffers({ page: 1, perPage: 100, categories: '11' }),
            pullSyncCuelinksOffers({ page: 2, perPage: 100, categories: '11' }),
            pullSyncCuelinksOffers({ page: 1, perPage: 50, searchTerm: 'klook' }),
            pullSyncCuelinksOffers({ page: 1, perPage: 50, searchTerm: 'card' }),
          ]);

          const offersSynced =
            p1.offersSynced +
            p2.offersSynced +
            klookRes.offersSynced +
            cardRes.offersSynced;
          const cardOffersSynced =
            p1.cardOffersSynced +
            p2.cardOffersSynced +
            klookRes.cardOffersSynced +
            cardRes.cardOffersSynced;

          report.cuelinks = { ok: true, apiCalls: 4, offersSynced, cardOffersSynced };
          totalChanges += offersSynced + cardOffersSynced;
        } catch (err) {
          report.cuelinks = { ok: false, error: formatSyncError(err) };
        }
      }

      // 2. LinkMyDeals
      if (runCoupons && process.env.LINKMYDEALS_API_KEY) {
        try {
          const cp = await getCheckpoint('linkmydeals');
          const lastUnix = cp.last_extract_unix
            ? Number(cp.last_extract_unix)
            : undefined;
          const useIncremental = !forceFull && Boolean(lastUnix);
          const nextUnix = Math.floor(Date.now() / 1000);

          const lmd = await pullSyncLinkMyDealsOffers({
            incremental: useIncremental,
            lastExtractUnix: lastUnix,
          });

          await saveCheckpoint('linkmydeals', 0, 1, nextUnix);

          report.linkmydeals = {
            ok: true,
            apiCalls: 1,
            incremental: useIncremental,
            ...lmd,
          };
          totalChanges +=
            lmd.offersSynced + lmd.offersDeactivated + lmd.cardOffersSynced;
        } catch (err) {
          report.linkmydeals = { ok: false, error: formatSyncError(err) };
        }
      }

      // 3. Viator API v2.0
      if (runCatalog && process.env.VIATOR_API_KEY) {
        try {
          const cp = await getCheckpoint('viator');
          const batchSize = 5;
          const totalCities = GLOBAL_VIATOR_CATALOG.length;
          const startIndex = cp.cursor_index % totalCities;
          const pageStart = cp.page_offset || 1;

          const batch: ViatorDestinationTarget[] = [];
          for (let i = 0; i < batchSize; i++) {
            batch.push(GLOBAL_VIATOR_CATALOG[(startIndex + i) % totalCities]);
          }

          let viatorSynced = 0;
          const settled = await Promise.allSettled(
            batch.map((target) =>
              pullSyncViatorDestination({ ...target, count: 50, start: pageStart })
            )
          );

          const destinations = settled.map((result, idx) => {
            if (result.status === 'fulfilled') {
              viatorSynced += result.value.synced;
              return { ok: true, ...result.value };
            }
            return {
              ok: false,
              city: batch[idx]?.city,
              error: formatSyncError(result.reason),
            };
          });

          const nextIndex = (startIndex + batchSize) % totalCities;
          const wrappedAround = startIndex + batchSize >= totalCities;
          const nextPageOffset = wrappedAround
            ? pageStart >= 101
              ? 1
              : pageStart + 50
            : pageStart;

          await saveCheckpoint('viator', nextIndex, nextPageOffset, null);

          report.viator = {
            ok: true,
            apiCalls: batchSize,
            pageStart,
            nextCursorIndex: nextIndex,
            nextPageOffset,
            totalSynced: viatorSynced,
            destinations,
          };
          totalChanges += viatorSynced;
        } catch (err) {
          report.viator = { ok: false, error: formatSyncError(err) };
        }
      }

      // 4. Feedico Partner Hub
      if (runFeedico && process.env.FEEDICO_API_KEY) {
        try {
          const [p1, p2] = await Promise.all([
            pullSyncFeedicoOffers({ page: 1, limit: 100 }),
            pullSyncFeedicoOffers({ page: 2, limit: 100 }),
          ]);
          const offersSynced = p1.offersSynced + p2.offersSynced;
          const cardOffersSynced = p1.cardOffersSynced + p2.cardOffersSynced;

          report.feedico = { ok: true, apiCalls: 2, offersSynced, cardOffersSynced };
          totalChanges += offersSynced + cardOffersSynced;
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
        mode,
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