import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getLiveComparisonData } from '@/lib/data/attractions';
import { HeroSavingsInfographic } from '@/components/TravelVisualInfographics';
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
  const [t, tVis, comparisonData] = await Promise.all([
    getTranslations({ locale, namespace: 'Home' }),
    getTranslations({ locale, namespace: 'Visuals' }),
    getLiveComparisonData(),
  ]);

  const { items, featuredBankOffers, lastSyncedAt, activeOfferCount } =
    comparisonData;

  return (
    <>
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800 bg-gradient-to-br from-orange-50/80 via-white to-slate-50 dark:from-[#0d1528] dark:via-[#111c38] dark:to-[#0b1120]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-10">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full bg-orange-100/80 px-3 py-1 text-xs font-bold text-orange-800 ring-1 ring-inset ring-orange-600/20">
              {t('eyebrow')}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:leading-tight">
              {t('heroTitle')}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              {t('heroSubtitle')}
            </p>

            <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
                ✓ {tVis('heroBadge1')}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-indigo-800 ring-1 ring-inset ring-indigo-600/20">
                ⚡ {tVis('heroBadge2')}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-slate-700 ring-1 ring-inset ring-slate-300/60">
                ↗ {tVis('heroBadge3')}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <HeroSavingsInfographic
              totalAttractions={items.length}
              totalBankOffers={featuredBankOffers.length}
            />
          </div>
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
    <main className="min-h-screen bg-slate-50 dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <Suspense fallback={<AttractionsSkeleton />}>
        <AttractionsContent locale={locale} />
      </Suspense>
    </main>
  );
}