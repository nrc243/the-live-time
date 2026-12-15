import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AirportLoungesExplorer } from '@/components/AirportLoungesExplorer';

export const metadata: Metadata = {
  title: 'Airport Lounges Directory & Eligible Cards | The Live Time',
  description:
    'Search operational airport lounges by IATA code, country, city, Priority Pass, DreamFolks, and eligible travel credit cards.',
};

export default async function AirportLoungesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { lounges } = await getPublicAviationBundle();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-2xl">
            Airport Lounges Directory
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-sm">
            Search by airport IATA code, terminal, country, city, or eligible
            credit card network.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <AirportLoungesExplorer initialLounges={lounges} />
      </div>
    </main>
  );
}