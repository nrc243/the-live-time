import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';
import { getPublicArticleBySlug } from '@/lib/data/aviation';
import { AviationSubNav } from '@/components/AviationSubNav';
import { ShareShortUrlBar } from '@/components/ShareShortUrlBar';
import { formatShortUrl, getShortInfoBySlug } from '@/lib/short-urls';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const [article, shortInfo] = await Promise.all([
    getPublicArticleBySlug(slug),
    getShortInfoBySlug('article', slug, locale),
  ]);
  if (!article) {
    return { title: 'Article Not Found | The Live Time' };
  }
  const title = `${article.title} | The Live Time`;
  const description =
    article.summary?.slice(0, 180) ||
    article.content.slice(0, 180);
  const url = shortInfo
    ? `https://${shortInfo.shortUrl}`
    : `https://thelivetime.com/${locale}/aviation/articles/${encodeURIComponent(slug)}`;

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
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<(iframe|object|embed|form|input|button|meta|link)\b[^>]*>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s+(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '');
}

function isRichHtmlContent(raw: string): boolean {
  return /<(p|h2|h3|ul|ol|li|blockquote|strong|em|b|i|br|div)\b/i.test(raw);
}

export default async function AviationArticleDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [article, shortInfo] = await Promise.all([
    getPublicArticleBySlug(slug),
    getShortInfoBySlug('article', slug, locale),
  ]);
  if (!article) notFound();

  const blocks = article.content.split(/\n{2,}/).filter(Boolean);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16]">
      <AviationSubNav locale={locale} />
      <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/${locale}/aviation/articles`}
            className="text-xs font-bold text-indigo-600 hover:underline"
          >
            &larr; Back to All Articles
          </Link>

          <ShareShortUrlBar
            title={article.title}
            shortUrl={shortInfo?.shortUrl || `https://thelivetime.com/${locale}/aviation/articles/${encodeURIComponent(slug)}`}
            entityType="article"
          slug={slug}
          canonicalPath={`/${locale}/aviation/articles/${encodeURIComponent(slug)}`}
          />
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 shadow-xs sm:p-10">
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
              className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200 sm:text-base [&_a]:font-semibold [&_a]:text-indigo-600 [&_a]:underline dark:[&_a]:text-indigo-400 [&_blockquote]:border-l-4 [&_blockquote]:border-indigo-500 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:pt-3 [&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:text-slate-900 dark:[&_h2]:text-white sm:[&_h2]:text-xl [&_h3]:pt-2 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-slate-900 dark:[&_h3]:text-white sm:[&_h3]:text-lg [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6"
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