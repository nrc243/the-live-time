import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AttractionComparisonExplorer } from '@/components/AttractionComparisonExplorer';
import { getAttractionsPage, getLiveComparisonData } from '@/lib/data/attractions';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata' });

  return {
    title: `Attractions & Ticket Deals | ${t('title')}`,
    description: t('description'),
  };
}

function AttractionsSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-14 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 lg:col-span-3" />
        <div className="space-y-4 lg:col-span-9">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

async function AttractionsContent({ locale }: { locale: string }) {
  const [, initialPage, cachedComparison] = await Promise.all([
    getTranslations({ locale, namespace: 'Home' }),
    getAttractionsPage({ page: 1, pageSize: 24 }),
    getLiveComparisonData(),
  ]);

  return (
    <AttractionComparisonExplorer
      items={initialPage.items}
      featuredBankOffers={cachedComparison.featuredBankOffers}
      totalCount={initialPage.totalCount}
      initialPage={initialPage.page}
      pageSize={initialPage.pageSize}
      initialDestinations={initialPage.destinations}
      initialCategoryCounts={initialPage.categoryCounts}
      lastSyncedAt={initialPage.lastSyncedAt}
    />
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
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
      <Suspense fallback={<AttractionsSkeleton />}>
        <AttractionsContent locale={locale} />
      </Suspense>
    </main>
  );
}