import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { isValidCronSecret } from '@/lib/security';
import { pullSyncCuelinksOffers } from '@/lib/sync/cuelinks';
import { pullSyncLinkMyDealsOffers } from '@/lib/sync/linkmydeals';
import { pullSyncFeedicoOffers } from '@/lib/sync/feedico';
import {
    DEFAULT_VIATOR_TARGETS,
    pullSyncViatorDestination,
} from '@/lib/sync/viator';

//export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    if (!isValidCronSecret(request.headers.get('authorization'))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const startedAt = Date.now();
    const { searchParams } = new URL(request.url);
    // mode=all (default), mode=coupons (Cuelinks + LinkMyDeals + Feedico), mode=catalog (Viator)
    const mode = searchParams.get('mode') || 'all';

    const runCoupons = mode === 'all' || mode === 'coupons';
    const runCatalog = mode === 'all' || mode === 'catalog';

    const report: Record<string, unknown> = {};
    let totalChanges = 0;

    // 1. Cuelinks API v3
    if (runCoupons && process.env.CUELINKS_API_KEY) {
        try {
            const cuelinks = await pullSyncCuelinksOffers({
                page: 1,
                perPage: 100,
            });
            report.cuelinks = { ok: true, ...cuelinks };
            totalChanges += cuelinks.offersSynced + cuelinks.cardOffersSynced;
        } catch (err) {
            report.cuelinks = {
                ok: false,
                error: err instanceof Error ? err.message : 'Cuelinks sync error',
            };
        }
    }

    // 2. LinkMyDeals
    if (runCoupons && process.env.LINKMYDEALS_API_KEY) {
        try {
            const lmd = await pullSyncLinkMyDealsOffers();
            report.linkmydeals = { ok: true, ...lmd };
            totalChanges +=
                lmd.offersSynced + lmd.offersDeactivated + lmd.cardOffersSynced;
        } catch (err) {
            report.linkmydeals = {
                ok: false,
                error: err instanceof Error ? err.message : 'LinkMyDeals sync error',
            };
        }
    }

    // 3. Feedico Unified API (runs automatically once FEEDICO_API_KEY is added)
    if (runCoupons && process.env.FEEDICO_API_KEY) {
        try {
            const feedico = await pullSyncFeedicoOffers({ limit: 150 });
            report.feedico = { ok: true, ...feedico };
            totalChanges +=
                feedico.offersSynced +
                feedico.offersDeactivated +
                feedico.cardOffersSynced;
        } catch (err) {
            report.feedico = {
                ok: false,
                error: err instanceof Error ? err.message : 'Feedico sync error',
            };
        }
    }

    // 4. Viator Partner API v2.0 (5 priority destinations)
    if (runCatalog && process.env.VIATOR_API_KEY) {
        try {
            const destinations = [];
            let viatorSynced = 0;

            for (const target of DEFAULT_VIATOR_TARGETS) {
                const summary = await pullSyncViatorDestination(target);
                destinations.push(summary);
                viatorSynced += summary.synced;
            }

            report.viator = { ok: true, totalSynced: viatorSynced, destinations };
            totalChanges += viatorSynced;
        } catch (err) {
            report.viator = {
                ok: false,
                error: err instanceof Error ? err.message : 'Viator sync error',
            };
        }
    }

    if (totalChanges > 0) {
        revalidateTag('attractions-deals', { expire: 0 });
    }

    return NextResponse.json({
        ok: true,
        mode,
        totalChanges,
        durationMs: Date.now() - startedAt,
        providers: report,
    });
}

export async function POST(request: Request) {
    return GET(request);
}