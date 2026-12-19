import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowUpRight } from 'lucide-react';
import { setRequestLocale } from 'next-intl/server';
import { getPublicCreditCards } from '@/lib/data/credit-cards';
import { CreditCardsExplorer } from '@/components/CreditCardsExplorer';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Credit Cards Comparison & Reviews | The Live Time',
  description: 'Compare Indian credit cards, lounge access, reward rates, annual fees, and transfer ratios.',
  alternates: {
    canonical: '/en/credit-cards',
  },
  openGraph: {
    title: 'Credit Cards Comparison & Reviews | The Live Time',
    description: 'Compare Indian credit cards, lounge access, reward rates, annual fees, and transfer ratios.',
    url: '/en/credit-cards',
    siteName: 'The Live Time',
    type: 'website',
    images: [{ url: '/og-preview.png?v3', width: 1200, height: 630, alt: 'The Live Time' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@the_live_time',
    title: 'Credit Cards Comparison & Reviews | The Live Time',
    description: 'Compare Indian credit cards, lounge access, reward rates, annual fees, and transfer ratios.',
    images: ['/og-preview.png?v3'],
  },
};

const INITIAL_BATCH_SIZE = 9;

export default async function CreditCardsHubPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const allCards = await getPublicCreditCards();
  const totalCount = allCards.length;
  const initialCards = allCards.slice(0, INITIAL_BATCH_SIZE);

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
      <section className="border-b border-[#E2E8F0] bg-white dark:border-white/10 dark:bg-[#111827]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-2xl">
              Credit Cards &amp; Fee-Recovery Finder
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>{totalCount} Cards Verified</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/${locale}/hotels`}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] shadow-2xs transition hover:bg-slate-50 dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:bg-slate-700"
            >
              <span>Hotel Chains</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#475569] dark:text-[#94A3B8]" />
            </Link>
            <Link
              href={`/${locale}/airlines-loyalty`}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] shadow-2xs transition hover:bg-slate-50 dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:bg-slate-700"
            >
              <span>Airline Miles</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#475569] dark:text-[#94A3B8]" />
            </Link>
            <Link
              href={`/${locale}/banking`}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] shadow-2xs transition hover:bg-slate-50 dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:bg-slate-700"
            >
              <span>Banking</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#475569] dark:text-[#94A3B8]" />
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <CreditCardsExplorer
          initialCards={allCards}
          locale={locale}
        />
      </div>
    </main>
  );
}