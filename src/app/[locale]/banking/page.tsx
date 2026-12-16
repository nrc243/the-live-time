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
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
      <section className="border-b border-[#E2E8F0] bg-white dark:border-white/10 dark:bg-[#111827]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <h1 className="text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-2xl">
            Compare Savings Accounts &amp; Indian Banks
          </h1>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8] sm:text-sm">
            Filter Public Sector, Private, Neo Banks, Small Finance, Payments, and Co-operative banks to compare live interest yields and minimum balance rules.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <BankingExplorer initialBanks={banks} locale={locale} />
      </div>
    </main>
  );
}