import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AviationSubNav } from '@/components/AviationSubNav';

export const metadata: Metadata = {
  title: 'Airport Lounges Directory & Eligible Cards | The Live Time',
  description:
    'Find airport lounges by IATA code, terminal, Priority Pass, DreamFolks, and eligible travel credit cards.',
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
    <main className="min-h-screen bg-slate-50">
      <AviationSubNav locale={locale} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Airport Lounges Directory ({lounges.length})
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Terminal locations, accepted lounge networks, eligible bank cards, and
          amenities across major airports.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {lounges.map((lng) => (
            <article
              key={lng.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-amber-100 px-2.5 py-1 font-mono text-xs font-black text-amber-900">
                    {lng.airportCode}
                  </span>
                  <span className="text-xs font-bold text-slate-600">
                    {lng.city}, {lng.country}
                  </span>
                </div>
                {lng.rating && (
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-extrabold text-emerald-700">
                    ★ {lng.rating}
                  </span>
                )}
              </div>

              <h2 className="mt-2.5 text-lg font-extrabold text-slate-900">
                {lng.loungeName}
              </h2>
              <p className="text-xs font-medium text-slate-500">
                {lng.airportName}
                {lng.terminal ? ` • ${lng.terminal}` : ''}
                {lng.operatingHours ? ` • ${lng.operatingHours}` : ''}
              </p>

              {lng.eligibleCardsNote && (
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  {lng.eligibleCardsNote}
                </p>
              )}

              {lng.accessNetworks.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {lng.accessNetworks.map((net) => (
                    <span
                      key={net}
                      className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700"
                    >
                      {net}
                    </span>
                  ))}
                </div>
              )}

              {lng.amenities.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {lng.amenities.map((am) => (
                    <span
                      key={am}
                      className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                    >
                      {am}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}