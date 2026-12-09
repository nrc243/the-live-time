import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AviationSubNav } from '@/components/AviationSubNav';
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
    <main className="min-h-screen bg-slate-50 dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <AviationSubNav locale={locale} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Airport Lounges Directory ({lounges.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Search by airport IATA code, terminal, country, city, or eligible
            credit card network.
          </p>
        </div>

        <AirportLoungesExplorer initialLounges={lounges} />
      </div>
    </main>
  );
}