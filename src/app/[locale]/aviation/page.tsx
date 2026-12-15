import type { Metadata } from 'next';
import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';
import { getPublicAviationBundle } from '@/lib/data/aviation';

export const metadata: Metadata = {
  title: 'Aviation Hub — Articles, Aircrafts, Airport Lounges & Airlines | The Live Time',
  description: 'Explore aviation articles, commercial aircraft specifications, airport lounge guides, and country-wise airlines.',
  openGraph: {
    title: 'Aviation Hub — Articles, Aircrafts, Airport Lounges & Airlines | The Live Time',
    description: 'Explore aviation articles, commercial aircraft specifications, airport lounge guides, and country-wise airlines.',
    url: 'https://thelivetime.com/en/aviation',
    siteName: 'The Live Time',
    type: 'website',
    images: [{ url: '/og-preview.png?v3', width: 1200, height: 630, alt: 'The Live Time' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@the_live_time',
    title: 'Aviation Hub — Articles, Aircrafts, Airport Lounges & Airlines | The Live Time',
    description: 'Explore aviation articles, commercial aircraft specifications, airport lounge guides, and country-wise airlines.',
    images: ['/og-preview.png?v3'],
  },
};

export default async function AviationHubPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const data = await getPublicAviationBundle();

  const sections = [
    {
      title: 'Aviation Articles',
      desc: 'In-depth guides on flight routes, lounge rules, miles & points strategies, and aviation news.',
      count: data.articles.length,
      unit: 'articles',
      href: `/${locale}/aviation/articles`,
    },
    {
      title: 'Aircraft Types',
      desc: 'Compare wide-body and narrow-body jets, cabin layouts, range, cruise speed, and operating airlines.',
      count: data.aircrafts.length,
      unit: 'aircrafts',
      href: `/${locale}/aviation/aircrafts`,
    },
    {
      title: 'Airport Lounges',
      desc: 'Airport-by-airport directory of Priority Pass, DreamFolks, and bank card lounges with amenities.',
      count: data.lounges.length,
      unit: 'lounges',
      href: `/${locale}/aviation/lounges`,
    },
    {
      title: 'Country-wise Airlines',
      desc: 'Browse full-service and low-cost carriers by country, alliance, hub airports, and loyalty program.',
      count: data.airlines.length,
      unit: 'airlines',
      href: `/${locale}/aviation/airlines`,
    },
    {
      title: 'Airline Credit Cards',
      desc: 'Compare co-branded airline cards and transferable travel reward cards with lounge & forex perks.',
      count: data.creditCards.length,
      unit: 'cards',
      href: `/${locale}/aviation/credit-cards`,
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">

      <section className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-2xl">
            Aviation Guides, Fleet Specs, Lounges &amp; Airline Cards
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-sm">
            Editorial flight guides, aircraft comparisons, airport lounge access rules, country-wise airlines, and airline reward cards.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        {/* 5 Submenu Directory Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((sec) => (
            <Link
              key={sec.href}
              href={sec.href}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                    {sec.count} {sec.unit}
                  </span>
                  <span className="text-sm font-bold text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600">
                    &rarr;
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white group-hover:text-indigo-600">
                  {sec.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300">
                  {sec.desc}
                </p>
              </div>
              <span className="mt-4 text-xs font-bold text-indigo-600">
                Explore {sec.title} &rarr;
              </span>
            </Link>
          ))}
        </div>

        {/* Latest Featured Articles Preview */}
        {data.articles.length > 0 && (
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                Latest Aviation Articles
              </h2>
              <Link
                href={`/${locale}/aviation/articles`}
                className="text-xs font-bold text-indigo-600 hover:underline"
              >
                View All Articles &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {data.articles.slice(0, 3).map((art) => (
                <Link
                  key={art.id}
                  href={`/${locale}/aviation/articles/${art.slug}`}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-5 shadow-xs transition hover:border-indigo-300"
                >
                  <div>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                      {art.category}
                    </span>
                    <h3 className="mt-2.5 text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                      {art.title}
                    </h3>
                    {art.summary && (
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300">
                        {art.summary}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 text-[11px] font-semibold text-slate-400">
                    {art.readTimeMinutes} min read &bull; Read Article &rarr;
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}