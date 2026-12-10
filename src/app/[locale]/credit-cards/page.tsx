import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicCreditCards } from '@/lib/data/credit-cards';
import { CreditCardsExplorer } from '@/components/CreditCardsExplorer';

export const metadata: Metadata = {
  title: 'Best Credit Cards in India (2026) — Break-Even Spend, Travel, Cashback, Fuel & Golf | The Live Time',
  description: 'Compare 100+ Indian credit cards by spend requirement and calculate the exact minimum spend to offset annual fees without milestones.',
  openGraph: {
    title: 'Best Credit Cards in India (2026) — Break-Even Spend, Travel, Cashback, Fuel & Golf | The Live Time',
    description: 'Compare 100+ Indian credit cards by spend requirement and calculate the exact minimum spend to offset annual fees without milestones.',
    url: 'https://thelivetime.com/en/credit-cards',
    siteName: 'The Live Time',
    type: 'website',
    images: [{ url: '/og-preview.png?v3', width: 1200, height: 630, alt: 'The Live Time' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@the_live_time',
    title: 'Best Credit Cards in India (2026) — Break-Even Spend, Travel, Cashback, Fuel & Golf | The Live Time',
    description: 'Compare 100+ Indian credit cards by spend requirement and calculate the exact minimum spend to offset annual fees without milestones.',
    images: ['/og-preview.png?v3'],
  },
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
    <main className="min-h-screen bg-slate-50 dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <div className="flex flex-col justify-between gap-2 md:flex-row md:items-end">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                Best Credit Cards &amp; Fee-Recovery Finder
              </h1>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                Compare verified 2026 cards and see the exact{' '}
                <strong className="text-slate-900 dark:text-white">
                  Break-Even Spend (No Milestone)
                </strong>{' '}
                to recover your annual fee + GST.
              </p>
            </div>
            <span className="inline-flex w-fit items-center rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
              Verified 2026 Rates &amp; Waivers
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <CreditCardsExplorer initialCards={cards} locale={locale} />
      </div>
    </main>
  );
}