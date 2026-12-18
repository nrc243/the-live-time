import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { GET as runCronSync } from '@/app/api/cron/sync-deals/route';
import { hasAdminSessionOrCron } from '@/lib/security';
const ALLOWED_PROVIDERS = new Set([
    'feedico',
    'cuelinks_cat',
    'cuelinks_search',
    'linkmydeals',
    'viator',
]);

const SYNC_TIMEOUT_MS = 25_000;

export async function POST(req: NextRequest) {
    // Replace with your existing admin session/cookie check if applicable:
    // const session = await requireAdminSession(req);
    // if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!(await hasAdminSessionOrCron(req))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
        return NextResponse.json(
            { error: 'CRON_SECRET is not configured on the server.' },
            { status: 500 }
        );
    }

    let provider = '';
    try {
        const body = await req.json();
        if (typeof body?.provider === 'string' && body.provider.trim()) {
            provider = body.provider.trim();
        }
    } catch {
        // Empty body defaults to automatic round-robin
    }

    if (provider && !ALLOWED_PROVIDERS.has(provider)) {
        return NextResponse.json({ error: 'Invalid provider.' }, { status: 400 });
    }

    const targetUrl = new URL('/api/cron/sync-deals', req.nextUrl.origin);
    if (provider) {
        targetUrl.searchParams.set('provider', provider);
    }

    // Construct an internal NextRequest and invoke the cron handler directly
    // (avoids Cloudflare Worker self-origin fetch() and HTTP 522 timeouts)
    const internalReq = new NextRequest(targetUrl.toString(), {
        method: 'GET',
        headers: {
            Authorization: `Bearer ${cronSecret}`,
            Accept: 'application/json',
        },
    });

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
        const timeoutPromise = new Promise<never>((_, reject) => {
            timeoutId = setTimeout(
                () => reject(new Error(`Sync timed out after ${SYNC_TIMEOUT_MS / 1000}s`)),
                SYNC_TIMEOUT_MS
            );
        });

        const res = await Promise.race([runCronSync(internalReq), timeoutPromise]);
        const data = await res.json().catch(() => null);

        if (res.ok) {
            revalidateTag('attractions-comparison', 'max');
            revalidateTag('attraction-detail', 'max');
            revalidateTag('affiliate-picks', 'max');
        }

        return NextResponse.json(
            {
                ok: res.ok,
                status: res.status,
                provider: provider || 'round-robin',
                result: data,
            },
            { status: res.ok ? 200 : res.status }
        );
    } catch (err) {
        const message =
            err instanceof Error ? err.message : 'Failed to execute sync.';
        const isTimeout = message.toLowerCase().includes('timed out');
        return NextResponse.json(
            { ok: false, error: message, provider: provider || 'round-robin' },
            { status: isTimeout ? 504 : 500 }
        );
    } finally {
        if (timeoutId) clearTimeout(timeoutId);
    }
}