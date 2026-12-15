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
  description: 'Browse category-wise travel gear, cabin luggage, international eSIMs, and everyday essentials curated by The Live Time.',
  openGraph: {
    title: 'Affiliate Picks — Curated Travel Gear, eSIMs & Finance Tools | The Live Time',
    description: 'Browse category-wise travel gear, cabin luggage, international eSIMs, and everyday essentials curated by The Live Time.',
    url: 'https://thelivetime.com/en/picks',
    siteName: 'The Live Time',
    type: 'website',
    images: [{ url: '/og-preview.png?v3', width: 1200, height: 630, alt: 'The Live Time' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@the_live_time',
    title: 'Affiliate Picks — Curated Travel Gear, eSIMs & Finance Tools | The Live Time',
    description: 'Browse category-wise travel gear, cabin luggage, international eSIMs, and everyday essentials curated by The Live Time.',
    images: ['/og-preview.png?v3'],
  },
};

async function LivePicksContent({ locale }: { locale: string }) {
  const picks = await getActiveAffiliatePicks();
  return <AffiliatePicksExplorer initialPicks={picks} locale={locale} />;
}

export default async function AffiliatePicksPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-2xl">
            Affiliate Picks &amp; Travel Essentials
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-sm">
            Category-wise travel gear, eSIMs, financial tools, and verified partner offers tested and recommended for smarter trips.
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