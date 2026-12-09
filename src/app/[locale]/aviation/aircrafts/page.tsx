import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AviationSubNav } from '@/components/AviationSubNav';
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
    <main className="min-h-screen bg-slate-50 dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <AviationSubNav locale={locale} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Commercial Aircraft Types ({aircrafts.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Filter passenger aircraft by model name, manufacturer, operating
            airlines, and country.
          </p>
        </div>

        <AircraftsExplorer
          initialAircrafts={aircrafts}
          initialAirlines={airlines}
        />
      </div>
    </main>
  );
}