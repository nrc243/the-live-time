import { Suspense } from 'react';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getActiveAffiliatePicks } from '@/lib/data/affiliate-picks';
import { AffiliatePicksExplorer } from '@/components/AffiliatePicksExplorer';

interface LocalePageProps {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = {
  title: 'Affiliate Picks — Curated Travel Gear, eSIMs & Finance Tools | The Live Time',
  description:
    'Browse category-wise travel gear, cabin luggage, international eSIMs, credit cards, and everyday essentials curated by The Live Time.',
};

async function LivePicksContent({ locale }: { locale: string }) {
  const picks = await getActiveAffiliatePicks();
  return <AffiliatePicksExplorer initialPicks={picks} locale={locale} />;
}

export default async function AffiliatePicksPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-slate-800 bg-gradient-to-br from-indigo-50/80 via-white to-slate-50 dark:from-[#0d1528] dark:via-[#111c38] dark:to-[#0b1120]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <span className="inline-flex items-center rounded-full bg-indigo-100/80 px-3 py-1 text-xs font-bold text-indigo-800 ring-1 ring-inset ring-indigo-600/20">
            The Live Time &bull; Handpicked Recommendations
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Affiliate Picks &amp; Travel Essentials
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            Category-wise travel gear, eSIMs, financial tools, and verified
            partner offers tested and recommended for smarter trips.
          </p>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
          </div>
        }
      >
        <LivePicksContent locale={locale} />
      </Suspense>
    </main>
  );
}