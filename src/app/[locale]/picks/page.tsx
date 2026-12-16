import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';
import { ArrowUpRight, Info } from 'lucide-react';
import { getActiveAffiliatePicks } from '@/lib/data/affiliate-picks';
import { AffiliatePicksExplorer } from '@/components/AffiliatePicksExplorer';

interface LocalePageProps {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = {
  title: 'Affiliate Picks & Travel Essentials | The Live Time',
  description:
    'Tested, vetted, and recommended gear, global eSIMs, and smart travel tools curated by The Live Time.',
  openGraph: {
    title: 'Affiliate Picks & Travel Essentials | The Live Time',
    description:
      'Tested, vetted, and recommended gear, global eSIMs, and smart travel tools curated by The Live Time.',
    url: 'https://thelivetime.com/en/picks',
    siteName: 'The Live Time',
    type: 'website',
    images: [{ url: '/og-preview.png?v3', width: 1200, height: 630, alt: 'The Live Time' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@the_live_time',
    title: 'Affiliate Picks & Travel Essentials | The Live Time',
    description:
      'Tested, vetted, and recommended gear, global eSIMs, and smart travel tools curated by The Live Time.',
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
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
      <section className="mx-auto max-w-7xl px-4 pt-6 pb-2 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
              Affiliate Picks &amp; Travel Essentials
            </h1>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] sm:text-sm">
              Tested, vetted, and recommended gear, global eSIMs, and smart travel tools.
            </p>
          </div>

          <div className="flex max-w-sm items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-[11px] leading-relaxed text-[#475569] shadow-2xs dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <div>
              <span>
                Tested by TheLiveTime. Links may earn a commission at no extra cost to you.{' '}
              </span>
              <Link
                href={`/${locale}/affiliate-disclosure`}
                className="inline-flex items-center gap-0.5 font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
              >
                <span>Disclosure</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-[#111827]" />
          </div>
        }
      >
        <LivePicksContent locale={locale} />
      </Suspense>
    </main>
  );
}
