import Link from 'next/link';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Articles & Guides | The Live Time',
  description:
    'Credit card math, loyalty transfer guides, aviation notes, and travel articles.',
};

interface PublicArticleRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  summary: string | null;
  cover_image_url: string | null;
  category: string | null;
  author_name: string | null;
  is_featured: boolean | null;
  published_at: string | null;
  created_at: string | null;
}

async function getPublishedArticles(): Promise<PublicArticleRow[]> {
  const baseUrl = (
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

  if (!baseUrl || !key) return [];

  const query = new URLSearchParams({
    select:
      'id,title,slug,excerpt,summary,cover_image_url,category,author_name,is_featured,published_at,created_at',
    is_published: 'eq.true',
    order: 'is_featured.desc,created_at.desc',
  });

  try {
    const res = await fetch(`${baseUrl}/rest/v1/articles?${query.toString()}`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export default async function ArticlesIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const articles = await getPublishedArticles();

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 text-[#0F172A] dark:text-[#F8FAFC] sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5 dark:border-white/10">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Articles &amp; Guides
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            Practical breakdowns on credit cards, award math, lounges, and travel.
          </p>
        </div>
        <span className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
          {articles.length} published
        </span>
      </div>

      {articles.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center dark:border-white/10 dark:bg-[#111827]">
          <p className="text-sm font-bold">No published articles yet.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => {
            const blurb = article.excerpt || article.summary || '';
            return (
              <article
                key={article.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs transition hover:border-[#1D4ED8]/40 dark:border-white/10 dark:bg-[#111827]"
              >
                <div>
                  {article.cover_image_url ? (
                    <Link
                      href={`/${locale}/articles/${article.slug}`}
                      className="block overflow-hidden rounded-xl"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={article.cover_image_url}
                        alt={article.title}
                        loading="lazy"
                        className="h-44 w-full object-cover"
                      />
                    </Link>
                  ) : null}

                  <div className="mt-3 flex items-center gap-2 text-[11px] font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                    <span>{article.category || 'Guides'}</span>
                    {article.is_featured ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        Featured
                      </span>
                    ) : null}
                  </div>

                  <h2 className="mt-1.5 text-base font-extrabold leading-snug">
                    <Link
                      href={`/${locale}/articles/${article.slug}`}
                      className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                    >
                      {article.title}
                    </Link>
                  </h2>

                  {blurb ? (
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      {blurb}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-[11px] text-[#64748B] dark:border-white/10 dark:text-[#94A3B8]">
                  <span>{article.author_name || 'The Live Time Editorial'}</span>
                  <Link
                    href={`/${locale}/articles/${article.slug}`}
                    className="font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
                  >
                    Read &rarr;
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}