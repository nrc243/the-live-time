import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AviationSubNav } from '@/components/AviationSubNav';
import type { AviationAirlineItem } from '@/lib/aviation-types';

export const metadata: Metadata = {
  title: 'Country-Wise Airlines Directory, Hubs & Alliances | The Live Time',
  description:
    'Browse commercial airlines organized by country with IATA/ICAO codes, alliances, hub airports, and frequent flyer programs.',
};

export default async function CountryAirlinesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { airlines } = await getPublicAviationBundle();

  const groupedByCountry = new Map<string, AviationAirlineItem[]>();
  for (const al of airlines) {
    const list = groupedByCountry.get(al.country) || [];
    list.push(al);
    groupedByCountry.set(al.country, list);
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <AviationSubNav locale={locale} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Country-wise Airlines ({airlines.length})
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          National flag carriers, full-service airlines, and low-cost operators
          grouped by home country.
        </p>

        <div className="mt-8 space-y-8">
          {Array.from(groupedByCountry.entries()).map(([country, list]) => (
            <section key={country}>
              <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {country}
                </h2>
                <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                  {list.length} {list.length === 1 ? 'airline' : 'airlines'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {list.map((al) => (
                  <article
                    key={al.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          {al.iataCode && (
                            <span className="rounded bg-slate-900 px-2 py-0.5 font-mono font-bold text-white">
                              {al.iataCode}
                            </span>
                          )}
                          <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">
                            {al.airlineType}
                          </span>
                        </div>
                        {al.alliance && (
                          <span className="text-[11px] font-semibold text-slate-500">
                            {al.alliance}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2.5 text-lg font-extrabold text-slate-900">
                        {al.name}
                      </h3>

                      {al.notes && (
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {al.notes}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                      {al.hubAirports.length > 0 && (
                        <div className="text-slate-600">
                          <strong className="text-slate-800">Hubs:</strong>{' '}
                          {al.hubAirports.join(', ')}
                        </div>
                      )}
                      {al.loyaltyProgram && (
                        <div className="text-slate-600">
                          <strong className="text-slate-800">Loyalty:</strong>{' '}
                          {al.loyaltyProgram}
                        </div>
                      )}
                      {al.websiteUrl && (
                        <a
                          href={al.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block pt-1 font-bold text-indigo-600 hover:underline"
                        >
                          Official Website &nearr;
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}