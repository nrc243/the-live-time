import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AviationArticlesGrid } from '@/components/AviationArticlesGrid';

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
    <main className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          Aviation Articles &amp; Guides ({articles.length})
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Editorial insights on airlines, airport lounges, fleet tech, and miles
          optimization.
        </p>

        <AviationArticlesGrid locale={locale} articles={articles} />
      </div>
    </main>
  );
}