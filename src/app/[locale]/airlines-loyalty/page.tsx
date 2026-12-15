import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Calendar, CreditCard, Landmark, Plane, Sparkles } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Airline Miles & Points Programs (2026) | The Live Time',
  description:
    'Directory of major airline frequent flyer programs and transferable points currencies with launch dates, milestones, alliances, and credit card transfer ratios.',
};

interface AirlineProgramEntry {
  id: string;
  programName: string;
  airlineName: string;
  alliance: string;
  businessDetails: string;
  launchDate: string;
  milestones: string[];
  transferOptions: Array<{
    issuerAndCard: string;
    ratio: string;
    note?: string;
  }>;
}

const AIRLINE_PROGRAMS: AirlineProgramEntry[] = [
  {
    id: 'maharaja-club',
    programName: 'Maharaja Club (formerly Flying Returns)',
    airlineName: 'Air India',
    alliance: 'Star Alliance',
    businessDetails:
      "Flagship frequent flyer program of India's full-service legacy carrier, offering points earn and redemption across Air India, Air India Express, and Star Alliance partner airlines.",
    launchDate: '1993 (Flying Returns launched) - Late 2024 (Rebranded to Maharaja Club)',
    milestones: [
      "1993: Launched Flying Returns as one of India's earliest frequent flyer programs.",
      '2014: Joined Star Alliance, connecting members to 25+ global airline partners.',
      '2024-2026: Modernized under Tata ownership into Maharaja Club with expanded redemption partners.',
    ],
    transferOptions: [
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '1 : 1', note: 'Via SmartBuy Miles Transfer' },
      { issuerAndCard: 'Axis Bank (Atlas / Select EDGE Cards)', ratio: '1 : 2 / 5 : 2', note: 'Check Travel EDGE partner tier and annual cap' },
    ],
  },
  {
    id: 'krisflyer',
    programName: 'KrisFlyer',
    airlineName: 'Singapore Airlines',
    alliance: 'Star Alliance',
    businessDetails:
      "One of Asia-Pacific's premier frequent flyer currencies, widely prized for Saver award availability on Singapore Airlines, Scoot, and Star Alliance long-haul cabins.",
    launchDate: 'Feb 1999 (launched alongside PPS Club)',
    milestones: [
      '1999: Replaced earlier Passages/PPS structures with the unified KrisFlyer program.',
      '2000: Became a founding member of Star Alliance.',
      '2020s: Introduced KrisFlyer miles pooling and dynamic/spontaneous award promotions.',
    ],
    transferOptions: [
      { issuerAndCard: 'Amex India (Membership Rewards Cards)', ratio: '2 : 1', note: '2 Amex MR = 1 KrisFlyer Mile (check transfer caps)' },
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Direct miles transfer option' },
      { issuerAndCard: 'HDFC Bank (Infinia / DCB Metal)', ratio: '2 : 1', note: 'Via SmartBuy Miles Transfer' },
    ],
  },
  {
    id: 'avios',
    programName: 'The British Airways Club / Finnair Plus / Qatar Privilege Club (Avios)',
    airlineName: 'British Airways - Qatar Airways - Finnair - Iberia',
    alliance: 'oneworld',
    businessDetails:
      'Shared points currency across multiple major airlines (BA, Qatar Airways, Finnair, Iberia, Vueling), allowing free 1:1 transfers between linked accounts and distance-based / dynamic award pricing.',
    launchDate: '1998 (BA Executive Club) - Nov 2011 (Avios currency introduced)',
    milestones: [
      '2011: Replaced BA Miles and Iberia Plus points with the unified Avios currency.',
      '2022-2024: Qatar Airways Privilege Club and Finnair Plus adopted Avios with 1:1 account linking.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Direct transfer to Finnair Plus / British Airways Avios' },
      { issuerAndCard: 'Amex India (MR Cards)', ratio: '2 : 1', note: '2 Amex MR = 1 Avios' },
      { issuerAndCard: 'HDFC Bank (Infinia / DCB)', ratio: '2 : 1', note: 'Via SmartBuy Miles Transfer' },
    ],
  },
  {
    id: 'flying-blue',
    programName: 'Flying Blue',
    airlineName: 'Air France & KLM',
    alliance: 'SkyTeam',
    businessDetails:
      'Joint loyalty program of Air France and KLM featuring monthly Promo Rewards (up to 25%-50% off award miles) and wide SkyTeam redemptions.',
    launchDate: 'Jun 2005 (merged Air France Frequence Plus & KLM Flying Dutchman)',
    milestones: [
      '2005: Created after the Air France-KLM merger to unify two legacy programs.',
      '2018-2026: Expanded dynamic award pricing and monthly Promo Rewards across Europe & North America.',
    ],
    transferOptions: [
      { issuerAndCard: 'Amex India (MR Cards)', ratio: '2 : 1', note: '2 Amex MR = 1 Flying Blue Mile' },
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Direct transfer option' },
    ],
  },
  {
    id: 'asia-miles',
    programName: 'Cathay (Asia Miles)',
    airlineName: 'Cathay Pacific',
    alliance: 'oneworld',
    businessDetails:
      'Hong Kong-based travel and lifestyle loyalty program offering award flights across Cathay Pacific and oneworld partners plus lifestyle redemptions.',
    launchDate: 'Feb 1999 (launched as Asia Miles)',
    milestones: [
      '1999: Launched as a multi-partner travel rewards currency in Asia.',
      '2020-2023: Merged Marco Polo Club tiers directly into the unified Cathay membership program.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Direct transfer option' },
      { issuerAndCard: 'Amex India (MR Cards)', ratio: '2 : 1', note: '2 Amex MR = 1 Asia Mile' },
    ],
  },
];

export default async function AirlinesLoyaltyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/${locale}/credit-cards`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Credit Cards</span>
          </Link>
          <Link
            href={`/${locale}/hotels`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <span>Hotel Chains &amp; Ratios -&gt;</span>
          </Link>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 border border-sky-200">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Airline Miles &amp; Transfer Partners</span>
        </span>
      </div>

      <header className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Plane className="h-4 w-4 text-slate-700" />
          <span>Transfer Partners - Airline Miles &amp; Points Programs</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Airline Miles &amp; Frequent Flyer Programs
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Explore major airline loyalty currencies, global alliances, launch dates, milestones, and credit card transfer ratios.
        </p>
      </header>

      <div className="space-y-6">
        {AIRLINE_PROGRAMS.map((prog) => (
          <section
            key={prog.id}
            id={prog.id}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900">{prog.programName}</h2>
                  <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                    {prog.alliance}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500">Airline(s): {prog.airlineName}</p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200">
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                <span>{prog.launchDate}</span>
              </div>
            </div>

            <div className="mt-4 grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Program Overview
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{prog.businessDetails}</p>
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Landmark className="h-3.5 w-3.5" />
                    <span>Key Milestones</span>
                  </h3>
                  <ul className="mt-1.5 space-y-1.5 text-sm text-slate-700">
                    {prog.milestones.map((m) => (
                      <li key={m} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800">
                  <CreditCard className="h-3.5 w-3.5 text-slate-700" />
                  <span>Credit Card Transfer Options</span>
                </h3>
                <div className="mt-3 space-y-2.5">
                  {prog.transferOptions.map((opt) => (
                    <div
                      key={opt.issuerAndCard}
                      className="rounded-lg border border-slate-200 bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{opt.issuerAndCard}</span>
                        <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-extrabold text-emerald-700 border border-emerald-200">
                          {opt.ratio}
                        </span>
                      </div>
                      {opt.note && (
                        <p className="mt-1 text-[11px] leading-snug text-slate-600">{opt.note}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
