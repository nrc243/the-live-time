import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { isValidCronSecret } from '@/lib/security';
import { pullSyncCuelinksOffers } from '@/lib/sync/cuelinks';
import { pullSyncLinkMyDealsOffers } from '@/lib/sync/linkmydeals';
import { pullSyncFeedicoOffers } from '@/lib/sync/feedico';
import { pullSyncKlookFeed } from '@/lib/sync/klook';
import { and, eq, inArray, lte } from 'drizzle-orm';
import { attractionPartnerDeals, cardBankOffers, offers } from '@/db/schema';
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

async function getCheckpoint(provider: string): Promise<CheckpointRow> {
    const res = await db.execute(
        sql`SELECT provider, cursor_index, page_offset, last_extract_unix FROM sync_checkpoints WHERE provider = ${provider} LIMIT 1`
    );
    const rows = (res as unknown as { rows?: CheckpointRow[] }).rows || (res as unknown as CheckpointRow[]);
    if (rows[0]) {
        return rows[0];
    }
    await db.execute(
        sql`INSERT INTO sync_checkpoints (provider, cursor_index, page_offset, last_extract_unix) VALUES (${provider}, 0, 1, NULL) ON CONFLICT (provider) DO NOTHING`
    );
    return { provider, cursor_index: 0, page_offset: 1, last_extract_unix: null };
}
async function deactivateExpiredDeals(): Promise<number> {
    const now = new Date();

    const expiredOffers = await db
        .update(offers)
        .set({ isActive: false, updatedAt: now })
        .where(and(eq(offers.isActive, true), lte(offers.expiresAt, now)))
        .returning({ id: offers.id });

    if (expiredOffers.length > 0) {
        await db
            .update(attractionPartnerDeals)
            .set({ isActive: false, updatedAt: now })
            .where(
                inArray(
                    attractionPartnerDeals.offerId,
                    expiredOffers.map((o) => o.id)
                )
            );
    }

    await db
        .update(cardBankOffers)
        .set({ isActive: false })
        .where(
            and(eq(cardBankOffers.isActive, true), lte(cardBankOffers.expiresAt, now))
        );

    return expiredOffers.length;
}
async function saveCheckpoint(
    provider: string,
    cursorIndex: number,
    pageOffset: number,
    lastExtractUnix: number | null
) {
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

    const startedAt = Date.now();
    const { searchParams } = new URL(request.url);
    // mode: "fast" (6h: Cuelinks + LMD delta + 5 Viator cities), "feedico" (12h), "all"
    const mode = searchParams.get('mode') || 'fast';
    const forceFull = searchParams.get('full') === '1';

    const runCoupons = mode === 'fast' || mode === 'coupons' || mode === 'all';
    const runCatalog = mode === 'fast' || mode === 'catalog' || mode === 'all';
    const runFeedico = mode === 'feedico' || mode === 'all';

    const report: Record<string, unknown> = {};
    const klookResult = await pullSyncKlookFeed();
    let totalChanges = 0;
    const expiredPurged = await deactivateExpiredDeals();
    totalChanges += expiredPurged;
    totalChanges += klookResult.syncedOffers + klookResult.updatedDeals;
    try {
        // 1. Cuelinks API v3: Travel category pages 1-2 + targeted bank/OTA searches (4 calls)
        if (runCoupons && process.env.CUELINKS_API_KEY) {
            try {
                const [p1, p2, klookRes, cardRes] = await Promise.all([
                    pullSyncCuelinksOffers({ page: 1, perPage: 100, categories: '11' }),
                    pullSyncCuelinksOffers({ page: 2, perPage: 100, categories: '11' }),
                    pullSyncCuelinksOffers({ page: 1, perPage: 50, searchTerm: 'klook' }),
                    pullSyncCuelinksOffers({ page: 1, perPage: 50, searchTerm: 'card' }),
                ]);

                const offersSynced =
                    p1.offersSynced + p2.offersSynced + klookRes.offersSynced + cardRes.offersSynced;
                const cardOffersSynced =
                    p1.cardOffersSynced +
                    p2.cardOffersSynced +
                    klookRes.cardOffersSynced +
                    cardRes.cardOffersSynced;

                report.cuelinks = { ok: true, apiCalls: 4, offersSynced, cardOffersSynced };
                totalChanges += offersSynced + cardOffersSynced;
            } catch (err) {
                report.cuelinks = {
                    ok: false,
                    error: err instanceof Error ? err.message : 'Cuelinks sync error',
                };
            }
        }

        // 2. LinkMyDeals: Incremental delta feed using saved UNIX timestamp (1 call)
        if (runCoupons && process.env.LINKMYDEALS_API_KEY) {
            try {
                const cp = await getCheckpoint('linkmydeals');
                const lastUnix = cp.last_extract_unix ? Number(cp.last_extract_unix) : undefined;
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
                report.linkmydeals = {
                    ok: false,
                    error: err instanceof Error ? err.message : 'LinkMyDeals sync error',
                };
            }
        }

        // 3. Viator API v2.0: Rotating 5-city batch × 50 products (5 calls)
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
                        error: result.reason instanceof Error ? result.reason.message : 'Viator error',
                    };
                });

                // Advance city cursor; once all 25 cities finish, advance pagination (1 -> 51 -> 101 -> 1)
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
                report.viator = {
                    ok: false,
                    error: err instanceof Error ? err.message : 'Viator sync error',
                };
            }
        }

        // 4. Feedico Partner Hub (run on 12-hour cadence to protect Free-tier quota)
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
                report.feedico = {
                    ok: false,
                    error: err instanceof Error ? err.message : 'Feedico sync error',
                };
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
            {
                ok: false,
                error: err instanceof Error ? err.message : String(err),
            },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    return GET(request);
}