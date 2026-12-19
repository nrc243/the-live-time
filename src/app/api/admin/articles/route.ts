import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

function resolveSupabaseConfig(): { url: string; key: string } | null {
    const explicit =
        process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const url = explicit.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
    const key =
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.SUPABASE_SECRET_KEY ||
        '';
    return url && key ? { url, key } : null;
}

async function isAdminAuthenticated(req: NextRequest): Promise<boolean> {
    const cookieStore = await cookies();
    const hasCookie = cookieStore
        .getAll()
        .some((c) => c.name.includes('admin') && Boolean(c.value));
    if (hasCookie) return true;

    const sessionRes = await fetch(new URL('/api/admin/auth/session', req.url), {
        headers: { cookie: req.headers.get('cookie') || '' },
        cache: 'no-store',
    }).catch(() => null);

    if (!sessionRes?.ok) return false;
    const sessionData = await sessionRes.json().catch(() => null);
    return Boolean(sessionData?.authenticated);
}

function slugify(input: string): string {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 120);
}

function normalizeArticle(row: Record<string, unknown>) {
    const summaryText = row.summary
        ? String(row.summary)
        : row.excerpt
            ? String(row.excerpt)
            : '';
    return {
        id: String(row.id ?? ''),
        title: String(row.title ?? ''),
        slug: String(row.slug ?? ''),
        excerpt: row.excerpt ? String(row.excerpt) : '',
        summary: summaryText,
        content: String(row.content ?? ''),
        coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : '',
        categoryId: row.category_id ? String(row.category_id) : '',
        brandId: row.brand_id ? String(row.brand_id) : '',
        authorId: row.author_id ? String(row.author_id) : '',
        authorName: 'The Live Time Editorial',
        readTimeMinutes: 4,
        tags: [] as string[],
        isFeatured: Boolean(row.is_featured),
        isPublished: row.is_published !== false,
        publishedAt: row.published_at ? String(row.published_at) : null,
        createdAt: String(row.created_at ?? ''),
        updatedAt: row.updated_at ? String(row.updated_at) : null,
    };
}

async function fetchAllArticles(cfg: { url: string; key: string }) {
    const res = await fetch(
        `${cfg.url}/rest/v1/articles?select=*&order=is_featured.desc,created_at.desc`,
        {
            headers: {
                apikey: cfg.key,
                Authorization: `Bearer ${cfg.key}`,
            },
            cache: 'no-store',
        }
    );
    if (!res.ok) {
        const errText = await res.text().catch(() => 'Failed to query articles');
        throw new Error(errText);
    }
    const rows = (await res.json()) as Record<string, unknown>[];
    return Array.isArray(rows) ? rows.map(normalizeArticle) : [];
}

function buildPayload(data: Record<string, unknown>, isCreate: boolean) {
    const title = String(data.title ?? '').trim();
    const rawSlug = String(data.slug ?? '').trim();
    const slug = slugify(rawSlug || title) || `article-${Date.now()}`;
    const isPublished = data.isPublished !== false;
    const excerpt = String(data.excerpt ?? data.summary ?? '').trim() || null;
    const summary = String(data.summary ?? data.excerpt ?? '').trim() || null;
    const nowIso = new Date().toISOString();

    const optionalUuid = (val: unknown) => {
        const s = String(val ?? '').trim();
        return s || null;
    };

    return {
        title,
        slug,
        excerpt,
        summary,
        content: String(data.content ?? ''),
        cover_image_url: String(data.coverImageUrl ?? '').trim() || null,
        category_id: optionalUuid(data.categoryId),
        brand_id: optionalUuid(data.brandId),
        author_id: optionalUuid(data.authorId),
        is_featured: Boolean(data.isFeatured),
        is_published: isPublished,
        ...(isCreate && isPublished ? { published_at: nowIso } : {}),
        updated_at: nowIso,
    };
}

export async function GET(req: NextRequest) {
    if (!(await isAdminAuthenticated(req))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const cfg = resolveSupabaseConfig();
    if (!cfg) {
        return NextResponse.json({ error: 'Missing Supabase server credentials' }, { status: 500 });
    }

    try {
        const articles = await fetchAllArticles(cfg);
        return NextResponse.json({ articles });
    } catch (err) {
        return NextResponse.json(
            { error: err instanceof Error ? err.message : 'Failed to load articles' },
            { status: 500 }
        );
    }
}

export async function POST(req: NextRequest) {
    if (!(await isAdminAuthenticated(req))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const cfg = resolveSupabaseConfig();
    if (!cfg) {
        return NextResponse.json({ error: 'Missing Supabase server credentials' }, { status: 500 });
    }

    const body = await req.json().catch(() => ({}));
    const payload = buildPayload(body?.data ?? body, true);
    if (!payload.title || !payload.content) {
        return NextResponse.json({ error: 'Title and content are required.' }, { status: 400 });
    }

    const insertRes = await fetch(`${cfg.url}/rest/v1/articles`, {
        method: 'POST',
        headers: {
            apikey: cfg.key,
            Authorization: `Bearer ${cfg.key}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
        },
        body: JSON.stringify(payload),
    });

    if (!insertRes.ok) {
        const errText = await insertRes.text().catch(() => 'Insert failed');
        return NextResponse.json({ error: errText }, { status: 400 });
    }

    const articles = await fetchAllArticles(cfg);
    return NextResponse.json({ articles });
}

export async function PATCH(req: NextRequest) {
    if (!(await isAdminAuthenticated(req))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const cfg = resolveSupabaseConfig();
    if (!cfg) {
        return NextResponse.json({ error: 'Missing Supabase server credentials' }, { status: 500 });
    }

    const body = await req.json().catch(() => ({}));
    const id = String(body?.id ?? '').trim();
    if (!id) {
        return NextResponse.json({ error: 'Article ID is required.' }, { status: 400 });
    }

    const payload = buildPayload(body?.data ?? {}, false);
    const updateRes = await fetch(
        `${cfg.url}/rest/v1/articles?id=eq.${encodeURIComponent(id)}`,
        {
            method: 'PATCH',
            headers: {
                apikey: cfg.key,
                Authorization: `Bearer ${cfg.key}`,
                'Content-Type': 'application/json',
                Prefer: 'return=minimal',
            },
            body: JSON.stringify(payload),
        }
    );

    if (!updateRes.ok) {
        const errText = await updateRes.text().catch(() => 'Update failed');
        return NextResponse.json({ error: errText }, { status: 400 });
    }

    const articles = await fetchAllArticles(cfg);
    return NextResponse.json({ articles });
}

export async function DELETE(req: NextRequest) {
    if (!(await isAdminAuthenticated(req))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const cfg = resolveSupabaseConfig();
    if (!cfg) {
        return NextResponse.json({ error: 'Missing Supabase server credentials' }, { status: 500 });
    }

    const id = req.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
        return NextResponse.json({ error: 'Article ID is required.' }, { status: 400 });
    }

    const delRes = await fetch(
        `${cfg.url}/rest/v1/articles?id=eq.${encodeURIComponent(id)}`,
        {
            method: 'DELETE',
            headers: {
                apikey: cfg.key,
                Authorization: `Bearer ${cfg.key}`,
            },
        }
    );

    if (!delRes.ok) {
        const errText = await delRes.text().catch(() => 'Delete failed');
        return NextResponse.json({ error: errText }, { status: 400 });
    }

    const articles = await fetchAllArticles(cfg);
    return NextResponse.json({ articles });
}