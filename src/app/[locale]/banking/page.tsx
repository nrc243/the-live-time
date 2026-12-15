import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicBanks } from '@/lib/data/banking';
import { BankingExplorer } from '@/components/BankingExplorer';

export const metadata: Metadata = {
  title: 'Compare Indian Banks & Savings Accounts — Interest Rates & Zero Balance | The Live Time',
  description: 'Compare Public Sector, Private, Neo Banks, Small Finance, Payments, and Co-operative banks in India.',
  openGraph: {
    title: 'Compare Indian Banks & Savings Accounts — Interest Rates & Zero Balance | The Live Time',
    description: 'Compare Public Sector, Private, Neo Banks, Small Finance, Payments, and Co-operative banks in India.',
    url: 'https://thelivetime.com/en/banking',
    siteName: 'The Live Time',
    type: 'website',
    images: [{ url: '/og-preview.png?v3', width: 1200, height: 630, alt: 'The Live Time' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@the_live_time',
    title: 'Compare Indian Banks & Savings Accounts — Interest Rates & Zero Balance | The Live Time',
    description: 'Compare Public Sector, Private, Neo Banks, Small Finance, Payments, and Co-operative banks in India.',
    images: ['/og-preview.png?v3'],
  },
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
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-2xl">
            Compare Savings Accounts &amp; Indian Banks
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-sm">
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