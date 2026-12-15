import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AircraftsExplorer } from '@/components/AircraftsExplorer';

export const metadata: Metadata = {
  title: 'Commercial Aircraft Types, Specs & Operating Airlines | The Live Time',
  description:
    'Search and filter commercial aircraft types by name, manufacturer (Airbus, Boeing, Embraer, ATR, COMAC), operating airlines, and country.',
};

export default async function AircraftsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { aircrafts, airlines } = await getPublicAviationBundle();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-2xl">
            Commercial Aircraft Types
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-sm">
            Filter passenger aircraft by model name, manufacturer, operating
            airlines, and country.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <AircraftsExplorer
          initialAircrafts={aircrafts}
          initialAirlines={airlines}
        />
      </div>
    </main>
  );
}