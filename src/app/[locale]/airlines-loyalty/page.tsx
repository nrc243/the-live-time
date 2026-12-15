import { mergeDynamicCardTransfers } from '@/lib/loyalty-card-matcher';
import LinkedCreditCardText from '@/components/LinkedCreditCardText';
import { getPublicCreditCards } from '@/lib/data/credit-cards';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Calendar, CreditCard, Landmark, Plane, Sparkles } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Airline Miles & Frequent Flyer Programs (2026) | The Live Time',
  description:
    'Complete directory of 14 major airline loyalty programs (Maharaja Club, IndiGo BluChip, KrisFlyer, British Airways Club, Qatar Privilege Club, Finnair Plus, Asia Miles, Flying Blue, Virgin Atlantic, Aeroplan, United MileagePlus, Turkish Miles&Smiles, Etihad Guest, JAL Mileage Bank) with launch dates, milestones, and verified credit card transfer ratios.',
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
    airlineName: 'Air India & Air India Express',
    alliance: 'Star Alliance',
    businessDetails:
      "Flagship frequent flyer program of India's full-service legacy carrier, offering points earn and award redemptions across Air India, Air India Express, and 25+ Star Alliance partner airlines.",
    launchDate: '1993 (Flying Returns launched) - Late 2024 (Rebranded to Maharaja Club)',
    milestones: [
      "1993: Launched Flying Returns as one of India's earliest frequent flyer programs.",
      '2014: Joined Star Alliance, unlocking global partner redemptions across North America, Europe, and Asia.',
      '2024-2026: Modernized under Tata ownership into Maharaja Club with tiered Silver, Gold, and Platinum status.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: '1 HSBC RP = 1 Maharaja Point (0 to 5 days)' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 4', note: 'Group A partner on Axis Travel EDGE' },
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '2 : 1', note: 'Via SmartBuy Miles Transfer (Regalia Gold transfers at 3:1)' },
    ],
  },
  {
    id: 'indigo-bluchip',
    programName: 'IndiGo BluChip',
    airlineName: 'IndiGo',
    alliance: 'Independent (Codeshare Partners)',
    businessDetails:
      "Loyalty program of India's largest domestic and regional airline by market share, featuring revenue-linked BluChip earning, zero blackout dates on IndiGo flights, and two-way conversion with Accor ALL.",
    launchDate: 'Sep 2024 (Launched)',
    milestones: [
      "Sep 2024: Debuted IndiGo's first dedicated frequent flyer program across domestic and international routes.",
      '2025-2026: Expanded co-branded banking partnerships and launched reciprocal conversion with Accor Live Limitless.',
    ],
    transferOptions: [
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 2', note: 'Group B partner on Axis Travel EDGE' },
      { issuerAndCard: 'RBL Bank / SBI Card Co-branded IndiGo Cards', ratio: 'Direct Earn', note: 'BluChips credit directly to linked IndiGo account' },
    ],
  },
  {
    id: 'krisflyer',
    programName: 'KrisFlyer',
    airlineName: 'Singapore Airlines & Scoot',
    alliance: 'Star Alliance',
    businessDetails:
      "Asia-Pacific's flagship frequent flyer program, widely valued for Saver award space on Singapore Airlines Suites, Business Class, and Star Alliance long-haul routes.",
    launchDate: 'Feb 1999 (Launched alongside PPS Club)',
    milestones: [
      '1999: Replaced earlier Passages/PPS structures with the unified KrisFlyer mileage program.',
      '2000: Became a founding Star Alliance loyalty currency.',
      '2020s: Introduced KrisFlyer miles pooling and monthly Spontaneous Escapes promo awards.',
    ],
    transferOptions: [
      { issuerAndCard: 'HDFC Bank (Infinia / DCB / BizBlack)', ratio: '1 : 1', note: '1 HDFC RP = 1 KrisFlyer Mile (Regalia Gold transfers at 2:1)' },
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Near-instant 1:1 transfer' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 4', note: 'Group A partner on Axis Travel EDGE' },
      { issuerAndCard: 'Amex India (Membership Rewards Cards)', ratio: '2 : 1', note: '800 Amex MR = 400 KrisFlyer miles' },
    ],
  },
  {
    id: 'british-airways-club',
    programName: 'The British Airways Club (Avios)',
    airlineName: 'British Airways',
    alliance: 'oneworld',
    businessDetails:
      'Flagship loyalty program of British Airways using Avios currency, popular for short-haul distance-based redemptions on oneworld partners (Cathay Pacific, JAL, Qantas, American) and free 1:1 Avios transfers to Qatar and Finnair.',
    launchDate: '1998 (BA Executive Club) - Nov 2011 (Avios introduced) - 2025 (Rebranded The British Airways Club)',
    milestones: [
      '2011: Unified BA Miles and Iberia Plus points into the shared Avios currency.',
      '2022-2024: Enabled free 1:1 Avios transfers across British Airways, Qatar Airways, and Finnair.',
      '2025: Rebranded from Executive Club to The British Airways Club.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Direct 1:1 transfer into Avios' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 2', note: 'Group A partner on Axis Travel EDGE' },
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '2 : 1', note: 'Via SmartBuy Miles Transfer' },
      { issuerAndCard: 'Amex India (Membership Rewards Cards)', ratio: '2 : 1', note: '1,200 Amex MR = 600 Avios' },
    ],
  },
  {
    id: 'qatar-privilege-club',
    programName: 'Privilege Club (Avios)',
    airlineName: 'Qatar Airways',
    alliance: 'oneworld',
    businessDetails:
      'Frequent flyer program of Qatar Airways using Avios, prized for Qsuite Business Class awards from India to Doha, Europe, and North America plus 1:1 linking with British Airways Avios.',
    launchDate: '2000 (Privilege Club launched) - Mar 2022 (Adopted Avios)',
    milestones: [
      '2013: Joined the oneworld alliance, expanding partner award access globally.',
      'Mar 2022: Adopted Avios as its official reward currency with instant 1:1 linking to BA Avios.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Direct 1:1 transfer to Qatar Privilege Club Avios' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 2', note: 'Group A partner on Axis Travel EDGE' },
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '2 : 1', note: 'Via SmartBuy Miles Transfer' },
      { issuerAndCard: 'Amex India (Membership Rewards Cards)', ratio: '2 : 1', note: '500 Amex MR = 250 Avios' },
    ],
  },
  {
    id: 'finnair-plus',
    programName: 'Finnair Plus (Avios)',
    airlineName: 'Finnair',
    alliance: 'oneworld',
    businessDetails:
      'Nordic oneworld frequent flyer program that adopted Avios in 2024, giving Indian cardholders a 1:1 HDFC Infinia/DCB gateway into the wider Avios ecosystem (British Airways & Qatar Airways).',
    launchDate: '1992 (Finnair Plus launched) - Mar 2024 (Adopted Avios)',
    milestones: [
      '1992: Launched as one of Northern Europe?s earliest airline loyalty programs.',
      'Mar 2024: Converted award points to Avios and unlocked 1:1 account linking with British Airways.',
    ],
    transferOptions: [
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '1 : 1', note: '1:1 to Finnair Avios, then movable 1:1 to BA/Qatar Avios' },
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Direct 1:1 transfer' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 2', note: 'Group A partner on Axis Travel EDGE' },
    ],
  },
  {
    id: 'asia-miles',
    programName: 'Cathay (Asia Miles)',
    airlineName: 'Cathay Pacific',
    alliance: 'oneworld',
    businessDetails:
      'Hong Kong-based travel and lifestyle loyalty currency offering award flights across Cathay Pacific and oneworld partners (JAL, British Airways, Qatar Airways, Qantas).',
    launchDate: 'Feb 1999 (Launched as Asia Miles)',
    milestones: [
      '1999: Launched as a multi-partner travel rewards currency across Asia-Pacific.',
      '2022: Merged Marco Polo Club elite tiers into the unified Cathay membership program.',
    ],
    transferOptions: [
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '2 : 1', note: 'Via SmartBuy Miles Transfer (Regalia Gold transfers at 3:1)' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 2', note: 'Group A partner on Axis Travel EDGE' },
      { issuerAndCard: 'Amex India (Membership Rewards Cards)', ratio: '2 : 1', note: '800 Amex MR = 400 Asia Miles' },
    ],
  },
  {
    id: 'flying-blue',
    programName: 'Flying Blue',
    airlineName: 'Air France & KLM',
    alliance: 'SkyTeam',
    businessDetails:
      'Joint frequent flyer program of Air France and KLM featuring monthly Promo Rewards (25% to 50% off award tickets) and SkyTeam redemptions across Europe, North America, and Asia.',
    launchDate: 'Jun 2005 (Merged Air France Frequence Plus & KLM Flying Dutchman)',
    milestones: [
      '2005: Created following the Air France-KLM merger to unify both carriers? loyalty programs.',
      '2018-2026: Scaled monthly Promo Rewards and family miles pooling.',
    ],
    transferOptions: [
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '1 : 1', note: '1:1 transfer via SmartBuy (Regalia Gold transfers at 2:1)' },
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Direct 1:1 transfer' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 4', note: 'Group A partner on Axis Travel EDGE' },
    ],
  },
  {
    id: 'virgin-flying-club',
    programName: 'Virgin Atlantic Flying Club',
    airlineName: 'Virgin Atlantic',
    alliance: 'SkyTeam',
    businessDetails:
      'UK-based frequent flyer program known for Upper Class redemptions between India (Delhi, Mumbai, Bengaluru) and London, plus high-value ANA and SkyTeam partner awards.',
    launchDate: '1991 (Launched) - Mar 2023 (Joined SkyTeam)',
    milestones: [
      '1991: Introduced Flying Club with non-expiring Virgin Points.',
      'Mar 2023: Joined SkyTeam, adding KLM, Air France, Delta, and Korean Air award redemptions.',
    ],
    transferOptions: [
      { issuerAndCard: 'Amex India (Membership Rewards Cards)', ratio: '5 : 4 (1 : 0.8)', note: '800 Amex MR = 640 Virgin Points (best airline ratio on Amex India)' },
    ],
  },
  {
    id: 'aeroplan',
    programName: 'Aeroplan',
    airlineName: 'Air Canada',
    alliance: 'Star Alliance',
    businessDetails:
      "North America's most versatile Star Alliance frequent flyer currency, offering distance-based award charts across 45+ partner airlines, stopovers for 5,000 points, and no carrier fuel surcharges.",
    launchDate: 'Jul 1984 (Launched) - Nov 2020 (Relaunched by Air Canada)',
    milestones: [
      '1984: Founded as Air Canada?s loyalty program before spinning off into Aimia in 2008.',
      '2019-2020: Reacquired by Air Canada and relaunched with family sharing and partner stopovers.',
    ],
    transferOptions: [
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '2 : 1', note: 'Via SmartBuy Miles Transfer (Regalia Gold transfers at 3:1)' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 4', note: 'Group A partner on Axis Travel EDGE' },
    ],
  },
  {
    id: 'united-mileageplus',
    programName: 'MileagePlus',
    airlineName: 'United Airlines',
    alliance: 'Star Alliance',
    businessDetails:
      'Frequent flyer program of United Airlines featuring non-expiring miles, zero fuel surcharges on partner awards, and broad Star Alliance coverage across the Americas, Europe, and Asia.',
    launchDate: 'May 1981 (Launched)',
    milestones: [
      '1981: Launched just days after American Airlines AAdvantage as one of the original frequent flyer programs.',
      '2019: Removed expiration dates on all MileagePlus miles.',
    ],
    transferOptions: [
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '2 : 1', note: 'Via SmartBuy Miles Transfer' },
      { issuerAndCard: 'HSBC India (TravelOne)', ratio: '2 : 1', note: '10,000 HSBC RP = 5,000 United miles' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 4', note: 'Group A partner on Axis Travel EDGE' },
    ],
  },
  {
    id: 'miles-and-smiles',
    programName: 'Miles&Smiles',
    airlineName: 'Turkish Airlines',
    alliance: 'Star Alliance',
    businessDetails:
      'Frequent flyer program of Turkish Airlines, connecting Istanbul to more countries than any other airline and offering competitive Star Alliance award pricing.',
    launchDate: '1989 (Frequent Flyer Program) - 2000 (Rebranded Miles&Smiles)',
    milestones: [
      '2000: Rebranded to Miles&Smiles following separation from Swissair Qualiflyer.',
      '2008: Joined Star Alliance, expanding partner awards worldwide.',
    ],
    transferOptions: [
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '2 : 1', note: 'Via SmartBuy Miles Transfer' },
      { issuerAndCard: 'HSBC India (TravelOne)', ratio: '2 : 1', note: '10,000 HSBC RP = 5,000 Miles&Smiles' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 4', note: 'Group A partner on Axis Travel EDGE' },
    ],
  },
  {
    id: 'etihad-guest',
    programName: 'Etihad Guest',
    airlineName: 'Etihad Airways',
    alliance: 'Independent (Global Airline Partners)',
    businessDetails:
      'Loyalty program of Abu Dhabi-based Etihad Airways, offering award seats across Etihad and 20+ bilateral airline partners including American Airlines, ANA, and Air France-KLM.',
    launchDate: 'Aug 2006 (Launched)',
    milestones: [
      '2006: Launched with instant miles-plus-cash redemption flexibility.',
      '2023-2026: Overhauled tier structure and partner award charts.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Direct 1:1 transfer' },
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '2 : 1', note: 'Via SmartBuy Miles Transfer' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 4', note: 'Group A partner on Axis Travel EDGE' },
    ],
  },
  {
    id: 'jal-mileage-bank',
    programName: 'JAL Mileage Bank (JMB)',
    airlineName: 'Japan Airlines',
    alliance: 'oneworld',
    businessDetails:
      'Frequent flyer program of Japan Airlines, renowned for distance-based oneworld award charts and generous award availability on JAL Business and First Class.',
    launchDate: '1983 (Launched)',
    milestones: [
      '1983: Introduced JAL Mileage Bank for international routes.',
      '2007: Joined the oneworld alliance, linking JMB with Cathay Pacific, BA, Qantas, and American Airlines.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: '1:1 transfer (allow up to 7-10 days for posting)' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 4', note: 'Group A partner on Axis Travel EDGE' },
    ],
  },
];

export default async function AirlinesLoyaltyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const allCards = await getPublicCreditCards();
  const cardSlugs = allCards.map((c) => ({ name: c.name, slug: c.slug }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/${locale}/credit-cards`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Credit Cards</span>
          </Link>
          <Link
            href={`/${locale}/hotels`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50"
          >
            <span>Hotel Chains &amp; Ratios -&gt;</span>
          </Link>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 border border-sky-200">
          <Sparkles className="h-3.5 w-3.5" />
          <span>14 Airline Loyalty Programs (2026)</span>
        </span>
      </div>

      <header className="mb-8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
          <Plane className="h-4 w-4 text-slate-700 dark:text-slate-200" />
          <span>Transfer Partners - Airline Miles &amp; Points Programs</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] sm:text-3xl">
          Airline Miles &amp; Frequent Flyer Programs
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Explore individual airline loyalty programs, alliances, launch dates, key milestones, and verified Indian credit card transfer ratios.
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
          {AIRLINE_PROGRAMS.map((prog) => (
            <a
              key={prog.id}
              href={`#${prog.id}`}
              className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:border-slate-300 hover:bg-slate-100"
            >
              {prog.programName.split(' (')[0]}
            </a>
          ))}
        </div>
      </header>

      <div className="space-y-6">
        {AIRLINE_PROGRAMS.map((prog) => (
          <section
            key={prog.id}
            id={prog.id}
            className="scroll-mt-20 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">{prog.programName}</h2>
                  <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                    {prog.alliance}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-300">Airline(s): {prog.airlineName}</p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 dark:bg-[#090D16] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10">
                <Calendar className="h-3.5 w-3.5 text-slate-500 dark:text-slate-300" />
                <span>{prog.launchDate}</span>
              </div>
            </div>

            <div className="mt-4 grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                    Program Overview
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{prog.businessDetails}</p>
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                    <Landmark className="h-3.5 w-3.5" />
                    <span>Key Milestones</span>
                  </h3>
                  <ul className="mt-1.5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
                    {prog.milestones.map((m) => (
                      <li key={m} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 p-4 lg:col-span-5">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-[#F8FAFC]">
                  <CreditCard className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200" />
                  <span>Credit Card Transfer Options</span>
                </h3>
                <div className="mt-3 space-y-2.5">
                  {mergeDynamicCardTransfers(prog.id, prog.transferOptions, allCards).map((opt) => (
                    <div
                      key={opt.issuerAndCard}
                      className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-[#F8FAFC]"><LinkedCreditCardText text={opt.issuerAndCard} cards={cardSlugs} locale={locale} /></span>
                        <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-extrabold text-emerald-700 border border-emerald-200">
                          {opt.ratio}
                        </span>
                      </div>
                      {opt.note && (
                        <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-300"><LinkedCreditCardText text={opt.note} cards={cardSlugs} locale={locale} /></p>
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
