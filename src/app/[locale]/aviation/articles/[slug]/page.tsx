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
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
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

        <div className="mt-4 rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 shadow-xs sm:p-10">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-indigo-50 px-3 py-1 font-bold text-indigo-700">
              {article.category}
            </span>
            <span className="text-slate-500">
              By {article.authorName} &bull; {article.readTimeMinutes} min read
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-3xl">
            {article.title}
          </h1>

          {article.summary && (
            <p className="mt-3 text-sm font-medium leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-base">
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

{article.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-slate-100 dark:bg-[#1E293B] px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-[#94A3B8] dark:text-slate-300"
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