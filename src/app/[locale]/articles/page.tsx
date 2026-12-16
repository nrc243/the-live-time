import Link from 'next/link';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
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

export default async function ArticlesIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const bundle = await getPublicAviationBundle();
  const published = (bundle.articles || []).filter(
    (a: AviationArticleItem) => a.isPublished !== false
  );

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
          href={`/${locale}/aviation`}
          className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Explore Aviation Hub
        </Link>
      </div>
      <AviationArticlesGrid articles={published} locale={locale} />
    </main>
  );
}
