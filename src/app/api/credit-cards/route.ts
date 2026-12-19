import { NextRequest, NextResponse } from 'next/server';

const LIST_COLUMNS = [
    'id',
    'name',
    'slug',
    'issuer_bank',
    'card_network',
    'card_category',
    'best_used_for',
    'short_description',
    'joining_fee',
    'annual_fee',
    'fee_waiver_label',
    'is_lifetime_free',
    'forex_markup',
    'base_earn_label',
    'accelerated_earn_label',
    'rating',
    'image_url',
    'official_url',
    'affiliate_url',
    'is_featured',
    'is_hero_featured',
    'hero_badge',
    'sort_order',
].join(',');

function resolveSupabaseReadConfig() {
    const url = (
        process.env.SUPABASE_URL ||
        process.env.NEXT_PUBLIC_SUPABASE_URL ||
        ''
    )
        .replace(/\/+$/, '')
        .replace(/\/rest\/v1$/i, '');
    const key =
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.SUPABASE_SECRET_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        '';
    return url && key ? { url, key } : null;
}

export async function GET(req: NextRequest) {
    const cfg = resolveSupabaseReadConfig();
    if (!cfg) {
        return NextResponse.json({ cards: [], total: 0 }, { status: 200 });
    }

    const sp = req.nextUrl.searchParams;
    const offset = Math.max(0, Number(sp.get('offset') || 0) || 0);
    const limit = Math.min(36, Math.max(1, Number(sp.get('limit') || 9) || 9));
    const bank = sp.get('bank')?.trim() || '';
    const category = sp.get('category')?.trim() || '';
    const network = sp.get('network')?.trim() || '';
    const ltfOnly = sp.get('ltf') === '1';
    const zeroForex = sp.get('zeroForex') === '1';
    const q = sp.get('q')?.trim() || '';

    const params = new URLSearchParams();
    params.set('is_active', 'eq.true');
    params.set('select', LIST_COLUMNS);
    params.set('order', 'is_featured.desc,sort_order.asc,name.asc');

    if (bank) params.set('issuer_bank', `eq.${bank}`);
    if (category) params.set('card_category', `eq.${category}`);
    if (network) params.set('card_network', `eq.${network}`);
    if (ltfOnly) params.set('is_lifetime_free', 'eq.true');
    if (zeroForex) params.set('forex_markup', 'eq.0');
    if (q) {
        const safe = q.replace(/[,()]/g, ' ').trim();
        if (safe) {
            params.set(
                'or',
                `(name.ilike.*${safe}*,issuer_bank.ilike.*${safe}*,best_used_for.ilike.*${safe}*)`
            );
        }
    }

    try {
        const res = await fetch(`${cfg.url}/rest/v1/credit_cards?${params.toString()}`, {
            headers: {
                apikey: cfg.key,
                Authorization: `Bearer ${cfg.key}`,
                Range: `${offset}-${offset + limit - 1}`,
                Prefer: 'count=exact',
            },
            signal: AbortSignal.timeout(5000),
            next: { revalidate: 300 },
        });

        if (!res.ok) {
            return NextResponse.json({ cards: [], total: 0 }, { status: 200 });
        }

        const cards = await res.json();
        const contentRange = res.headers.get('content-range') || '';
        const totalMatch = contentRange.match(/\/(\d+)$/);
        const total = totalMatch ? Number(totalMatch[1]) : Array.isArray(cards) ? cards.length : 0;

        return NextResponse.json(
            { cards: Array.isArray(cards) ? cards : [], total },
            {
                headers: {
                    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
                },
            }
        );
    } catch {
        return NextResponse.json({ cards: [], total: 0 }, { status: 200 });
    }
}