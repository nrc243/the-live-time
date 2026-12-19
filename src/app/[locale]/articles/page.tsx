import Link from 'next/link';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import type { AviationArticleItem } from '@/lib/aviation-types';
import { AviationArticlesGrid } from '@/components/AviationArticlesGrid';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Articles & Guides | The Live Time',
  description: 'In-depth guides, flight reviews, travel insights, and analysis from The Live Time.',
  alternates: {
    canonical: 'https://thelivetime.com/en/articles',
  },
};

function resolveSupabaseConfig(): { url: string; key: string } | null {
  const explicit =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  let url = explicit.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  if (!url && process.env.DATABASE_URL) {
    const match = process.env.DATABASE_URL.match(/postgres\.([a-z0-9]+)/i);
    if (match?.[1]) url = `https://${match[1]}.supabase.co`;
  }
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';
  return url && key ? { url, key } : null;
}

async function getPublishedArticles(): Promise<AviationArticleItem[]> {
  const cfg = resolveSupabaseConfig();
  if (!cfg) return [];

  const res = await fetch(
    `${cfg.url}/rest/v1/articles?is_published=eq.true&select=*&order=is_featured.desc,published_at.desc`,
    {
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
      },
      cache: 'no-store',
    }
  ).catch(() => null);

  if (!res || !res.ok) return [];
  const rows = (await res.json().catch(() => [])) as Record<string, unknown>[];
  if (!Array.isArray(rows)) return [];

  return rows.map(
    (row): AviationArticleItem => ({
      id: String(row.id ?? ''),
      title: String(row.title ?? ''),
      slug: String(row.slug ?? ''),
      category: String(row.category ?? 'Guides'),
      summary: row.summary ? String(row.summary) : null,
      content: String(row.content ?? ''),
      coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : null,
      authorName: String(row.author_name ?? 'The Live Time Editorial'),
      readTimeMinutes: Number(row.read_time_minutes ?? 5),
      tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
      isFeatured: Boolean(row.is_featured),
      isPublished: row.is_published !== false,
      publishedAt: String(
        row.published_at ?? row.created_at ?? new Date().toISOString()
      ),
      createdAt: String(row.created_at ?? new Date().toISOString()),
      updatedAt: String(
        row.updated_at ?? row.published_at ?? row.created_at ?? new Date().toISOString()
      ),
    })
  );
}

export default async function ArticlesIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const published = await getPublishedArticles();

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Editorial Hub
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Articles & Guides
          </h1>
        </div>
        <Link
          href={`/${locale}/lounges`}
          className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Explore Airport Lounges
        </Link>
      </div>
      <AviationArticlesGrid articles={published} locale={locale} />
    </main>
  );
}