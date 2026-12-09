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
      <section className="border-b border-slate-200 dark:border-slate-800 bg-gradient-to-br from-emerald-50/80 via-white to-slate-50 dark:from-[#0d1528] dark:via-[#111c38] dark:to-[#0b1120]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <span className="inline-flex rounded-full bg-emerald-100/80 px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
            The Live Time &bull; Banking &amp; Savings Comparison
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Compare Savings Accounts &amp; Indian Banks ({banks.length})
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            Filter Public Sector, Private, Neo Banks, Small Finance, Payments,
            and Co-operative banks. Compare live annual interest yields, minimum
            balance rules, branch networks, and redirect directly to official
            account opening portals.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <BankingExplorer initialBanks={banks} locale={locale} />
      </div>
    </main>
  );
}