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
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-[#F8FAFC] dark:bg-[#0b1120] dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-2xl">
            Aviation Articles &amp; Guides
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-sm">
            Editorial insights on airlines, airport lounges, fleet tech, and miles
            optimization.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <AviationArticlesGrid locale={locale} articles={articles} />
      </div>
    </main>
  );
}