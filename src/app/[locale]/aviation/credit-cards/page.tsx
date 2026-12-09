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
    <main className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          Airline &amp; Frequent Flyer Credit Cards ({creditCards.length})
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Compare air-mile transfer ratios, complimentary lounge privileges,
          annual fees, and foreign currency markup.
        </p>

        <AirlineCreditCardsGrid creditCards={creditCards} />
      </div>
    </main>
  );
}