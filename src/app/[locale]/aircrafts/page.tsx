import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import {
  getStaticAviationAircrafts,
  getStaticAviationAirlines,
} from '@/lib/data/aviation';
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
  const [aircrafts, airlines] = await Promise.all([
    Promise.resolve(getStaticAviationAircrafts()),
    Promise.resolve(getStaticAviationAirlines()),
  ]);

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
      <section className="border-b border-[#E2E8F0] bg-white dark:border-white/10 dark:bg-[#111827]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <h1 className="text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-2xl">
            Commercial Aircraft Types
          </h1>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8] sm:text-sm">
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