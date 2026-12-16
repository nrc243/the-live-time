import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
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
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
      <section className="border-b border-[#E2E8F0] bg-white dark:border-white/10 dark:bg-[#111827]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <h1 className="text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-2xl">
            Airlines Directory
          </h1>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8] sm:text-sm">
            Filter commercial carriers by airline name, IATA code, home country,
            alliance group, or carrier type.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <AirlinesExplorer initialAirlines={airlines} />
      </div>
    </main>
  );
}