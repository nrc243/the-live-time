import type { Metadata } from 'next';
import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AviationSubNav } from '@/components/AviationSubNav';

export const metadata: Metadata = {
  title: 'Aviation Articles & Travel Guides | The Live Time',
  description:
    'Read aviation articles, airport lounge guides, aircraft reviews, and frequent flyer miles strategies.',
};

export default async function AviationArticlesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { articles } = await getPublicAviationBundle();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <AviationSubNav locale={locale} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          Aviation Articles &amp; Guides ({articles.length})
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Editorial insights on airlines, airport lounges, fleet tech, and miles
          optimization.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((art) => (
            <Link
              key={art.id}
              href={`/${locale}/aviation/articles/${art.slug}`}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
            >
              <div>
                {art.coverImageUrl && (
                  <img
                    src={art.coverImageUrl}
                    alt={art.title}
                    className="mb-3 h-40 w-full rounded-xl object-cover"
                  />
                )}
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">
                    {art.category}
                  </span>
                  <span className="text-slate-400">
                    {art.readTimeMinutes} min read
                  </span>
                </div>
                <h2 className="mt-2.5 text-lg font-extrabold leading-snug text-slate-900 dark:text-white">
                  {art.title}
                </h2>
                {art.summary && (
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {art.summary}
                  </p>
                )}
              </div>
              <div className="mt-4 border-t border-slate-100 pt-3 text-xs font-bold text-indigo-600">
                Read Full Article &rarr;
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}