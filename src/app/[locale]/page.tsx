import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getLiveComparisonData } from '@/lib/data/attractions';
import { getPublicCreditCards } from '@/lib/data/credit-cards';
import { HomeEditorialLanding } from '@/components/HomeEditorialLanding';
import { getStaticAviationAircrafts, getStaticAviationLounges } from '@/lib/data/aviation';
// Static build-time generation (no runtime SSR queries)
export const dynamic = 'force-static';
export const revalidate = false;
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata' });

  return {
    title: t('title'),
    description: t('description'),
  };
}

function EditorialHomeSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-80 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-[#1E293B]/70" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-[#1E293B]/70"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-[#1E293B]/70" />
    </div>
  );
}

async function EditorialHomeContent({ locale }: { locale: string }) {
  const [comparisonData, creditCards, aircrafts, lounges] = await Promise.all([
    getLiveComparisonData(),
    getPublicCreditCards(),
    Promise.resolve(getStaticAviationAircrafts()),
    Promise.resolve(getStaticAviationLounges()),
  ]);

  return (
    <HomeEditorialLanding
      locale={locale}
      creditCards={creditCards}
      articles={[]}
      aircrafts={aircrafts}
      lounges={lounges}
      attractions={comparisonData.items}
      activeOfferCount={comparisonData.activeOfferCount}
    />
  );
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
      <Suspense fallback={<EditorialHomeSkeleton />}>
        <EditorialHomeContent locale={locale} />
      </Suspense>
    </main>
  );
}