import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';
import { AviationSubNav } from '@/components/AviationSubNav';

export const metadata: Metadata = {
  title: 'Best Airline & Travel Credit Cards Comparison | The Live Time',
  description:
    'Compare airline co-branded credit cards and transferable reward cards for air miles, airport lounge access, and low forex markup.',
};

export default async function AirlineCreditCardsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { creditCards } = await getPublicAviationBundle();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <AviationSubNav locale={locale} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          Airline &amp; Frequent Flyer Credit Cards ({creditCards.length})
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Compare air-mile transfer ratios, complimentary lounge privileges,
          annual fees, and foreign currency markup.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {creditCards.map((card) => (
            <article
              key={card.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white dark:bg-[#0d1528] p-5 shadow-xs ${
                card.isFeatured
                  ? 'border-orange-300 ring-1 ring-orange-100'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-800">
                    {card.issuerBank}
                  </span>
                  {card.badgeText && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      {card.badgeText}
                    </span>
                  )}
                </div>

                <h2 className="mt-2.5 text-lg font-extrabold text-slate-900 dark:text-white">
                  {card.cardName}
                </h2>
                {card.airlinePartner && (
                  <p className="mt-0.5 text-xs font-semibold text-indigo-600">
                    Partners: {card.airlinePartner}
                  </p>
                )}

                <dl className="mt-3 space-y-2 rounded-xl bg-slate-50 dark:bg-[#0b1120] p-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Annual Fee</dt>
                    <dd className="font-bold text-slate-900 dark:text-white">
                      {card.annualFee || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Forex Markup</dt>
                    <dd className="font-bold text-slate-900 dark:text-white">
                      {card.forexMarkup || '—'}
                    </dd>
                  </div>
                  {card.rewardRate && (
                    <div>
                      <dt className="text-slate-500">Rewards</dt>
                      <dd className="font-semibold text-slate-800">
                        {card.rewardRate}
                      </dd>
                    </div>
                  )}
                  {card.loungeBenefit && (
                    <div>
                      <dt className="text-slate-500">Lounge Access</dt>
                      <dd className="font-semibold text-slate-800">
                        {card.loungeBenefit}
                      </dd>
                    </div>
                  )}
                </dl>

                {card.highlights.length > 0 && (
                  <ul className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {card.highlights.map((h) => (
                      <li key={h}>&bull; {h}</li>
                    ))}
                  </ul>
                )}
              </div>

              {card.applyUrl && (
                <a
                  href={card.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="mt-4 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  Check Card Details &rarr;
                </a>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}