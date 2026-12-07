import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AviationSubNav } from '@/components/AviationSubNav';

export const metadata: Metadata = {
  title: 'Commercial Aircraft Types & Cabin Specs | The Live Time',
  description:
    'Compare Boeing, Airbus, and ATR commercial aircraft types, seat capacity, flight range, cruise speed, and operators.',
};

export default async function AircraftsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { aircrafts } = await getPublicAviationBundle();

  return (
    <main className="min-h-screen bg-slate-50">
      <AviationSubNav locale={locale} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Commercial Aircraft Types ({aircrafts.length})
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Technical specifications, range, cabin features, and airlines operating
          popular passenger aircraft.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {aircrafts.map((ac) => (
            <article
              key={ac.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-md bg-slate-100 px-2.5 py-0.5 font-bold text-slate-800">
                    {ac.manufacturer}
                  </span>
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-bold text-sky-700">
                    {ac.bodyType}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-extrabold text-slate-900">
                  {ac.modelName}
                </h2>

                <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <dt className="text-slate-400">Capacity</dt>
                    <dd className="font-bold text-slate-800">
                      {ac.typicalSeats || 'Varies'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Max Range</dt>
                    <dd className="font-bold text-slate-800">
                      {ac.rangeKm ? `${ac.rangeKm.toLocaleString()} km` : '—'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-400">Cruise Speed</dt>
                    <dd className="font-bold text-slate-800">
                      {ac.cruiseSpeed || '—'}
                    </dd>
                  </div>
                </dl>

                {ac.cabinHighlights && (
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">
                    {ac.cabinHighlights}
                  </p>
                )}
              </div>

              {ac.notableOperators.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="text-[11px] font-bold text-slate-500">
                    Notable Operators
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {ac.notableOperators.map((op) => (
                      <span
                        key={op}
                        className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700"
                      >
                        {op}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}