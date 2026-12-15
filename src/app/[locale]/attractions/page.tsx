import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getLiveComparisonData } from '@/lib/data/attractions';
import { HomeComparisonShowcase } from '@/components/HomeComparisonShowcase';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata' });

  return {
    title: `Attraction Ticket Price Comparison & Deals | ${t('title')}`,
    description: t('description'),
  };
}

function AttractionsSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-56 animate-pulse rounded-2xl bg-slate-200/70" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-36 animate-pulse rounded-2xl bg-slate-200/70"
          />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-2xl bg-slate-200/70" />
    </div>
  );
}

async function AttractionsContent({ locale }: { locale: string }) {
  const [t, comparisonData] = await Promise.all([
    getTranslations({ locale, namespace: 'Home' }),
    getLiveComparisonData(),
  ]);

  const { items, featuredBankOffers, lastSyncedAt, activeOfferCount } =
    comparisonData;

  return (
    <>
      <section className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-2xl">
            Attractions & Deals
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-sm">
            {t('heroSubtitle')}
          </p>
        </div>
      </section>

      <HomeComparisonShowcase
        items={items}
        featuredBankOffers={featuredBankOffers}
        lastSyncedAt={lastSyncedAt}
        activeOfferCount={activeOfferCount}
      />
    </>
  );
}

export default async function AttractionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <Suspense fallback={<AttractionsSkeleton />}>
        <AttractionsContent locale={locale} />
      </Suspense>
    </main>
  );
}