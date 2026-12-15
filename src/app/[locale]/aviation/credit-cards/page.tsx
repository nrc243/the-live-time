import Link from 'next/link';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AirlineCreditCardsGrid } from '@/components/AirlineCreditCardsGrid';

export const metadata: Metadata = {
  title: 'Best Airline & Travel Credit Cards Comparison | The Live Time',
  description:
    'Compare airline co-branded credit cards and transferable reward cards for air miles, airport lounge access, and low forex markup.',
};

export default async function AirlineCreditCardsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { creditCards } = await getPublicAviationBundle();

  return (
    <main className="min-h-screen bg-[#f8fafc] text-slate-900 dark:text-[#F8FAFC] dark:bg-[#0b1120] dark:text-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-3xl">
          Airline &amp; Frequent Flyer Credit Cards
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-[#94A3B8] dark:text-slate-300">
          Compare air-mile transfer ratios, complimentary lounge privileges,
          annual fees, and foreign currency markup.
        </p>

        <AirlineCreditCardsGrid creditCards={creditCards} />
      </div>
    <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-4 py-2.5">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Transfer Partners: explore loyalty programs, milestones &amp; transfer ratios
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/en/hotels"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              <span>Hotel Chains ?</span>
            </Link>
            <Link
              href="/en/airlines-loyalty"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-[#F8FAFC] transition hover:bg-slate-100"
            >
              <span>Airline Miles &amp; Programs ?</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}