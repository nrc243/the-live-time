import sanitizeHtml from 'sanitize-html';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicArticleBySlug, type ArticleSnapshotRow } from '@/lib/data/articles';
import Link from 'next/link';
import type { AviationArticleItem } from '@/lib/aviation-types';
import { DetailVoteButtons } from '@/components/DetailVoteButtons';

export const revalidate = 300;

function resolveSupabaseConfig(): { url: string; key: string } | null {
  const explicit =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const url = explicit.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';
  return url && key ? { url, key } : null;
}


function toAviationArticleItem(
  row: ArticleSnapshotRow & Record<string, unknown>
): AviationArticleItem {
  const rawTags = row.tags;
  const tags = Array.isArray(rawTags) ? rawTags.map(String).filter(Boolean) : [];
  const bodyText = String(row.content ?? row.body ?? row.summary ?? row.excerpt ?? '');
  const wordCount = bodyText.trim() ? bodyText.trim().split(/\s+/).length : 0;
  const readTimeMinutes =
    typeof row.readTimeMinutes === 'number'
      ? row.readTimeMinutes
      : typeof row.read_time_minutes === 'number'
        ? row.read_time_minutes
        : Math.max(1, Math.ceil(wordCount / 200));

  return {
    id: String(row.id ?? row.slug ?? ''),
    slug: String(row.slug ?? ''),
    title: String(row.title ?? ''),
    excerpt: String(row.excerpt ?? row.summary ?? ''),
    summary: String(row.summary ?? row.excerpt ?? ''),
    content: bodyText,
    coverImageUrl: String(
      row.cover_image_url ?? row.coverImageUrl ?? ''
    ),
    category: String(row.category ?? 'Guides'),
    authorName: String(
      row.author_name ?? row.authorName ?? 'The Live Time Editorial'
    ),
    readTimeMinutes,
    tags,
    isFeatured: Boolean(row.is_featured ?? row.isFeatured ?? false),
    isPublished: (row.is_published ?? row.isPublished ?? true) !== false,
    publishedAt: String(
      row.published_at ?? row.publishedAt ?? row.created_at ?? '2026-12-20T00:00:00.000Z'
    ),
    createdAt: String(
      row.created_at ?? row.createdAt ?? row.published_at ?? '2026-12-20T00:00:00.000Z'
    ),
    updatedAt: String(
      row.updated_at ?? row.updatedAt ?? row.published_at ?? '2026-12-20T00:00:00.000Z'
    ),
  } as AviationArticleItem;
}

async function getArticleBySlug(slug: string): Promise<AviationArticleItem | null> {
  const snapshotHit = await getPublicArticleBySlug(slug);
  if (snapshotHit) {
    return toAviationArticleItem(snapshotHit as ArticleSnapshotRow & Record<string, unknown>);
  }

  const cfg = resolveSupabaseConfig();
  if (!cfg) return null;

  const res = await fetch(
    `${cfg.url}/rest/v1/articles?slug=eq.${encodeURIComponent(slug)}&is_published=eq.true&select=*&limit=1`,
    {
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
      },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 300 },
    }
  ).catch(() => null);

  if (!res || !res.ok) return null;
  const rows = (await res.json().catch(() => [])) as Record<string, unknown>[];
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return null;

  const nowIso = new Date().toISOString();
  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    slug: String(row.slug ?? slug),
    category: String(row.category ?? 'Guides'),
    summary: row.summary ? String(row.summary) : null,
    content: String(row.content ?? ''),
    coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : null,
    authorName: String(row.author_name ?? 'The Live Time Editorial'),
    readTimeMinutes: Number(row.read_time_minutes ?? 5),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    isFeatured: Boolean(row.is_featured),
    isPublished: row.is_published !== false,
    publishedAt: String(row.published_at ?? row.created_at ?? nowIso),
    createdAt: String(row.created_at ?? nowIso),
    updatedAt: String(row.updated_at ?? row.published_at ?? row.created_at ?? nowIso),
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const [article] = await Promise.all([
    getArticleBySlug(slug),
  ]);
  if (!article) {
    return { title: 'Article Not Found | The Live Time' };
  }
  const title = `${article.title} | The Live Time`;
  const description =
    article.summary?.slice(0, 180) || article.content.slice(0, 180);
  const url = `https://thelivetime.com/${locale}/articles/${encodeURIComponent(slug)}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: 'The Live Time',
      type: 'article',
      images: article.coverImageUrl ? [article.coverImageUrl] : ['/og-preview.png?v3'],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@the_live_time',
      title,
      description,
      images: article.coverImageUrl ? [article.coverImageUrl] : ['/og-preview.png?v3'],
    },
  };
}

function sanitizeArticleHtml(raw: string): string {
  return sanitizeHtml(raw, {
    allowedTags: [
      'h1', 'h2', 'h3', 'h4', 'p', 'div', 'br', 'hr', 'strong', 'b', 'em', 'i',
      'u', 's', 'strike', 'sub', 'sup', 'span', 'ul', 'ol', 'li', 'blockquote',
      'pre', 'code', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'a', 'img',
    ],
    allowedAttributes: {
      a: ['href', 'name', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height'],
      th: ['colspan', 'rowspan', 'align', 'style'],
      td: ['colspan', 'rowspan', 'align', 'style'],
      p: ['style', 'align'],
      div: ['style', 'align'],
      h1: ['style', 'align'],
      h2: ['style', 'align'],
      h3: ['style', 'align'],
      h4: ['style', 'align'],
      span: ['style'],
      blockquote: ['style'],
    },
    allowedSchemes: ['https', 'mailto'],
    allowedSchemesByTag: { img: ['https'] },
    allowedStyles: {
      '*': {
        color: [/^#[0-9a-fA-F]{3,6}$/, /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/],
        'background-color': [/^#[0-9a-fA-F]{3,6}$/, /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/],
        'text-align': [/^(left|right|center|justify)$/],
      },
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', {
        target: '_blank',
        rel: 'noopener noreferrer',
      }),
    },
  });
}

function isRichHtmlContent(raw: string): boolean {
  return /<(p|h1|h2|h3|h4|ul|ol|li|blockquote|table|pre|strong|em|b|i|u|s|br|div)\b/i.test(raw);
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const [article] = await Promise.all([
    getArticleBySlug(slug),
  ]);
  if (!article) notFound();

  const blocks = article.content.split(/\n{2,}/).filter(Boolean);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16]">
      <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/${locale}/articles`}
            className="text-xs font-bold text-indigo-600 hover:underline"
          >
            &larr; Back to All Articles
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <DetailVoteButtons entityType="article" slug={slug} compact />
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 dark:border-white/10 p-6 shadow-xs sm:p-10">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-indigo-50 px-3 py-1 font-bold text-indigo-700">
              {article.category}
            </span>
            <span className="text-[#475569] dark:text-[#94A3B8]">
              By {article.authorName} &bull; {article.readTimeMinutes} min read
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-3xl">
            {article.title}
          </h1>

          {article.summary && (
            <p className="mt-3 text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              {article.summary}
            </p>
          )}

          {article.coverImageUrl && (
            <img
              src={article.coverImageUrl}
              alt={article.title}
              className="mt-5 max-h-80 w-full rounded-xl object-cover"
            />
          )}

          {isRichHtmlContent(article.content) ? (
            <div
              className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200 sm:text-base [&_a]:font-semibold [&_a]:text-indigo-600 [&_a]:underline dark:[&_a]:text-indigo-400 [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-indigo-500 [&_blockquote]:bg-indigo-50/50 [&_blockquote]:py-2 [&_blockquote]:pl-4 [&_blockquote]:italic dark:[&_blockquote]:bg-indigo-950/30 [&_code]:rounded [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_h1]:pt-4 [&_h1]:text-xl [&_h1]:font-extrabold [&_h1]:text-slate-900 dark:[&_h1]:text-white sm:[&_h1]:text-2xl [&_h2]:pt-3 [&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:text-slate-900 dark:[&_h2]:text-white sm:[&_h2]:text-xl [&_h3]:pt-2 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-slate-900 dark:[&_h3]:text-white sm:[&_h3]:text-lg [&_hr]:my-6 [&_hr]:border-slate-200 dark:[&_hr]:border-white/10 [&_img]:my-4 [&_img]:max-h-96 [&_img]:w-full [&_img]:rounded-xl [&_img]:object-cover [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-6 [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_table]:overflow-hidden [&_table]:rounded-lg [&_table]:text-xs sm:[&_table]:text-sm [&_td]:border [&_td]:border-slate-200 [&_td]:px-3 [&_td]:py-2 dark:[&_td]:border-white/15 [&_th]:border [&_th]:border-slate-200 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-bold [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6"
              dangerouslySetInnerHTML={{
                __html: sanitizeArticleHtml(article.content),
              }}
            />
          ) : (
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200 sm:text-base">
              {blocks.map((block, idx) =>
                block.startsWith('## ') ? (
                  <h2
                    key={idx}
                    className="pt-2 text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-xl"
                  >
                    {block.replace(/^##\s+/, '')}
                  </h2>
                ) : (
                  <p key={idx}>{block}</p>
                )
              )}
            </div>
          )}

          {article.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-slate-100 dark:bg-[#1E293B] px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>
    </main>
  );
}