import articlesSnapshot from '@/data/articles.json';

export interface ArticleSnapshotRow {
    id?: string;
    slug: string;
    title: string;
    excerpt?: string | null;
    summary?: string | null;
    content?: string | null;
    body?: string | null;
    cover_image_url?: string | null;
    category?: string | null;
    author_name?: string | null;
    is_featured?: boolean;
    is_published?: boolean;
    published_at?: string | null;
    created_at?: string | null;
    updated_at?: string | null;
}

let cachedArticles: ArticleSnapshotRow[] | null = null;
let cachedBySlug: Map<string, ArticleSnapshotRow> | null = null;

function ensureArticlesCache() {
    if (cachedArticles && cachedBySlug) return;

    const rows = Array.isArray(articlesSnapshot)
        ? (articlesSnapshot as ArticleSnapshotRow[])
        : [];

    const published = rows
        .filter((r) => r && r.slug && r.is_published !== false)
        .sort(
            (a, b) =>
                Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)) ||
                String(b.published_at || b.created_at || '').localeCompare(
                    String(a.published_at || a.created_at || '')
                )
        );

    const bySlug = new Map<string, ArticleSnapshotRow>();
    for (const row of published) {
        bySlug.set(row.slug, row);
    }

    cachedArticles = published;
    cachedBySlug = bySlug;
}

export async function getPublicArticles(): Promise<ArticleSnapshotRow[]> {
    ensureArticlesCache();
    return cachedArticles ?? [];
}

export async function getPublicArticleBySlug(
    slug: string
): Promise<ArticleSnapshotRow | null> {
    const cleanSlug = slug.trim();
    if (!cleanSlug) return null;
    ensureArticlesCache();
    return cachedBySlug?.get(cleanSlug) ?? null;
}