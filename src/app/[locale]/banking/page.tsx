import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicBanks } from '@/lib/data/banking';
import { BankingExplorer } from '@/components/BankingExplorer';

export const metadata: Metadata = {
  title:
    'Compare Indian Banks & Savings Accounts — Interest Rates, Zero Balance & Neo Banks | The Live Time',
  description:
    'Compare Public Sector, Private, Neo Banks, Small Finance, Payments, and Co-operative banks in India. Calculate annual savings interest, compare minimum balance, and apply online.',
};

export default async function BankingHubPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const banks = await getPublicBanks();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            Compare Savings Accounts &amp; Indian Banks
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            Filter Public Sector, Private, Neo Banks, Small Finance, Payments, and Co-operative banks to compare live interest yields and minimum balance rules.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <BankingExplorer initialBanks={banks} locale={locale} />
      </div>
    </main>
  );
}