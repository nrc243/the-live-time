import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicCreditCards } from '@/lib/data/credit-cards';
import { CreditCardsExplorer } from '@/components/CreditCardsExplorer';

export const metadata: Metadata = {
  title:
    'Best Credit Cards in India (2026) — Fee-Offset Spend, Travel, Cashback, Fuel & Golf | The Live Time',
  description:
    'Find the right Indian credit card by spend requirement (Travel, Fuel, Forex, Govt & School Fees, Shopping, Cashback, Miles) and calculate exact spend needed to offset annual fees without milestones.',
};

export default async function CreditCardsHubPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const cards = await getPublicCreditCards();

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="border-b border-slate-200 bg-gradient-to-b from-indigo-50/70 via-white to-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <span className="inline-flex rounded-full bg-indigo-100/80 px-3 py-1 text-xs font-bold text-indigo-800 ring-1 ring-inset ring-indigo-600/20">
            The Live Time &bull; Verified 2026 Credit Card Finder
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Best Credit Cards &amp; Fee-Offset Optimizer ({cards.length})
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Filter cards by travel, fuel, zero forex, government &amp; school
            fees, cashback, miles, golf, spa, OTT, or health checkups—and see
            the exact minimum spend needed to recover your annual fee without
            milestone hurdles.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <CreditCardsExplorer initialCards={cards} locale={locale} />
      </div>
    </main>
  );
}