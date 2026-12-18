import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_PROVIDERS = new Set([
    'feedico',
    'cuelinks_cat',
    'cuelinks_search',
    'linkmydeals',
    'viator',
]);

export async function POST(req: NextRequest) {
    // Replace this with your actual admin session/cookie check
    // e.g. const session = await requireAdminSession(req);
    // if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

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
        // Empty JSON body is fine (triggers automatic round-robin)
    }

    if (provider && !ALLOWED_PROVIDERS.has(provider)) {
        return NextResponse.json({ error: 'Invalid provider.' }, { status: 400 });
    }

    const origin = req.nextUrl.origin;
    const targetUrl = new URL('/api/cron/sync-deals', origin);
    if (provider) {
        targetUrl.searchParams.set('provider', provider);
    }

    try {
        const res = await fetch(targetUrl.toString(), {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${cronSecret}`,
                Accept: 'application/json',
            },
            cache: 'no-store',
        });

        const data = await res.json().catch(() => null);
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
        return NextResponse.json(
            {
                error: err instanceof Error ? err.message : 'Failed to trigger sync.',
            },
            { status: 502 }
        );
    }
}