import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AviationSubNav } from '@/components/AviationSubNav';
import { AirlinesExplorer } from '@/components/AirlinesExplorer';

export const metadata: Metadata = {
  title: 'Airlines Directory, Alliances, Hubs & Loyalty Programs | The Live Time',
  description:
    'Search and filter 100+ global airlines by name, IATA code, country, and alliance group (Star Alliance, oneworld, SkyTeam, Independent).',
};

export default async function AirlinesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { airlines } = await getPublicAviationBundle();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <AviationSubNav locale={locale} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Airlines Directory ({airlines.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Filter commercial carriers by airline name, IATA code, home country,
            alliance group, or carrier type.
          </p>
        </div>

        <AirlinesExplorer initialAirlines={airlines} />
      </div>
    </main>
  );
}