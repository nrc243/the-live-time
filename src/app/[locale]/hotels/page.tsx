import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Building2, Calendar, CreditCard, Landmark, Sparkles } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Hotel Chains & Credit Card Transfer Ratios (2026) | The Live Time',
  description:
    'Complete directory of major hotel chains (Marriott Bonvoy, Accor ALL, Hilton Honors, IHG, Hyatt, ITC, Taj) with launch dates, historic milestones, and verified Indian credit card transfer ratios.',
};

interface HotelChainEntry {
  id: string;
  name: string;
  loyaltyProgram: string;
  headquarters: string;
  businessDetails: string;
  flagshipBrands: string[];
  launchDate: string;
  milestones: string[];
  transferOptions: Array<{
    issuerAndCard: string;
    ratio: string;
    note?: string;
  }>;
}

const HOTEL_CHAINS: HotelChainEntry[] = [
  {
    id: 'marriott-bonvoy',
    name: 'Marriott International',
    loyaltyProgram: 'Marriott Bonvoy',
    headquarters: 'Bethesda, Maryland, USA',
    businessDetails:
      "World's largest hotel company by room count (~8,800+ properties across 30+ brands in 140+ countries), spanning luxury resorts to extended-stay and select-service hotels.",
    flagshipBrands: ['The Ritz-Carlton', 'St. Regis', 'JW Marriott', 'W Hotels', 'Westin', 'Sheraton', 'Le Meridien', 'Courtyard', 'Fairfield'],
    launchDate: '1927 (company founded) - 1957 (first hotel) - Feb 2019 (Marriott Bonvoy)',
    milestones: [
      '1927: J. Willard Marriott opened a 9-seat A&W root beer stand in Washington, D.C.',
      '1957: Opened Twin Bridges Motor Hotel in Arlington, Virginia.',
      '1995: Acquired controlling stake in The Ritz-Carlton Hotel Company.',
      '2016-2019: Completed $13B Starwood acquisition and merged SPG, Marriott Rewards, and Ritz-Carlton Rewards into Marriott Bonvoy.',
    ],
    transferOptions: [
      { issuerAndCard: 'Amex India (Platinum, Plat Travel, Gold, MRCC)', ratio: '1 : 1', note: 'Up to 9,00,000 MR/yr; 5th night free on award stays' },
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Near-instant portal transfer' },
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '1 : 1', note: 'Via SmartBuy Miles/Hotel Transfer (check active portal tier)' },
    ],
  },
  {
    id: 'accor-all',
    name: 'Accor S.A.',
    loyaltyProgram: 'ALL - Accor Live Limitless',
    headquarters: 'Issy-les-Moulineaux (Paris), France',
    businessDetails:
      'Largest hospitality group in Europe and a major midscale-to-luxury operator across India and APAC (~5,600+ properties across 45+ brands). Fixed revenue-based redemption (2,000 ALL points = EUR 40).',
    flagshipBrands: ['Raffles', 'Fairmont', 'Sofitel', 'Pullman', 'Swissotel', 'Novotel', 'Grand Mercure', 'Mercure', 'ibis'],
    launchDate: '1967 (Novotel founded) - Dec 2019 (ALL - Accor Live Limitless)',
    milestones: [
      '1967: Paul Dubrule and Gerard Pelisson opened the first Novotel in Lille, France.',
      '1974-1980: Pioneered standardized economy hotels with ibis (1974) and acquired luxury brand Sofitel (1980).',
      '2016: Acquired FRHI Hotels & Resorts (Fairmont, Raffles, Swissotel).',
      'Jul 2026: Launched two-way points conversion between ALL and IndiGo BluChips.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: '~Rs. 1.85 - Rs. 2.00 value per ALL point at Sofitel/Fairmont/Novotel' },
      { issuerAndCard: 'HDFC Bank (Infinia / DCB Metal / Regalia Gold)', ratio: '2 : 1', note: '2 HDFC RP = 1 ALL point via SmartBuy' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus / Magnus for Burgundy)', ratio: '1 : 2 / 5 : 4', note: 'Subject to Travel EDGE Group A caps & active roster' },
    ],
  },
  {
    id: 'hilton-honors',
    name: 'Hilton Worldwide Holdings',
    loyaltyProgram: 'Hilton Honors',
    headquarters: 'McLean, Virginia, USA',
    businessDetails:
      'Leading global hospitality company (~9,600+ properties and ~1.4 million rooms across 28 brands in 144 countries and territories).',
    flagshipBrands: ['Waldorf Astoria', 'Conrad', 'LXR Hotels & Resorts', 'Hilton', 'Curio Collection', 'DoubleTree', 'Embassy Suites', 'Hampton'],
    launchDate: '1919 (first hotel) - 1987 (Hilton Honors)',
    milestones: [
      '1919: Conrad Hilton purchased his first hotel, The Mobley, in Cisco, Texas.',
      '1943: Became the first coast-to-coast hotel chain in the United States.',
      '1959: Invented the modern airport hotel concept with San Francisco Airport Hilton.',
      "2024-2026: Launched the world's first hotel loyalty debit card (UK) and co-branded cards in Canada and China.",
    ],
    transferOptions: [
      { issuerAndCard: 'Amex India (All Membership Rewards Cards)', ratio: '2 : 3', note: '1,000 Amex MR = 1,500 Hilton Honors points (5th night free on points)' },
      { issuerAndCard: 'Axis Bank (Eligible EDGE Cards)', ratio: 'Check Portal', note: 'Listed on Axis Travel EDGE transfer partner roster' },
    ],
  },
  {
    id: 'ihg-one-rewards',
    name: 'IHG Hotels & Resorts',
    loyaltyProgram: 'IHG One Rewards',
    headquarters: 'Windsor, United Kingdom',
    businessDetails:
      'Global hotel operator and franchisor (~6,500+ hotels across 19+ brands) spanning ultra-luxury wellness resorts to high-frequency business hotels.',
    flagshipBrands: ['Six Senses', 'Regent', 'InterContinental', 'Kimpton', 'Vignette Collection', 'Crowne Plaza', 'Holiday Inn', 'Holiday Inn Express'],
    launchDate: '1946 (InterContinental) - 1952 (Holiday Inn) - 2022 (IHG One Rewards)',
    milestones: [
      '1946: Pan American Airways founder Juan Trippe launched InterContinental Hotels.',
      '1952: Kemmons Wilson opened the first Holiday Inn in Memphis, Tennessee.',
      '2019: Acquired luxury wellness operator Six Senses.',
      '2026: Partnered with Air India Maharaja Club for 5:1 points-to-miles transfers.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne)', ratio: '1 : 2', note: 'Premier transfers at 1:1; TravelOne boosts to 1:2' },
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '1 : 1', note: 'Regalia Gold transfers at 2:1' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus)', ratio: '1 : 2 / 5 : 2', note: 'Group B partner on Axis Atlas (1,20,000 EM annual cap)' },
    ],
  },
  {
    id: 'world-of-hyatt',
    name: 'Hyatt Hotels Corporation',
    loyaltyProgram: 'World of Hyatt',
    headquarters: 'Chicago, Illinois, USA',
    businessDetails:
      'High-value global luxury, resort, and lifestyle hospitality company (~1,350+ properties across 30+ brands) with an award chart offering strong per-point redemption value.',
    flagshipBrands: ['Park Hyatt', 'Alila', 'Andaz', 'Miraval', 'Grand Hyatt', 'Hyatt Regency', 'Thompson Hotels', 'Hyatt Centric', 'Hyatt Place'],
    launchDate: '1957 (company founded) - Mar 2017 (World of Hyatt)',
    milestones: [
      '1957: Jay Pritzker purchased the Hyatt House motel adjacent to Los Angeles International Airport.',
      '1967: Debuted the soaring atrium lobby design at Hyatt Regency Atlanta.',
      '2018-2021: Acquired Two Roads Hospitality (Alila, Thompson) and Apple Leisure Group.',
    ],
    transferOptions: [
      { issuerAndCard: 'Indian Bank Cards', ratio: 'No Direct Partner', note: 'Neither Amex India nor HDFC/Axis transfer directly to Hyatt' },
      { issuerAndCard: 'US / Global Cards (Chase Ultimate Rewards / Bilt)', ratio: '1 : 1', note: 'Instant 1:1 transfer for US-issued Chase & Bilt cards' },
    ],
  },
  {
    id: 'club-itc',
    name: 'ITC Hotels Limited',
    loyaltyProgram: 'Club ITC',
    headquarters: 'Kolkata / Gurugram, India',
    businessDetails:
      "India's premier luxury hospitality chain (~140+ properties across 6 brands) renowned for LEED Platinum sustainable luxury hotels and fine-dining destinations.",
    flagshipBrands: ['ITC Hotels', 'Mementos', 'Welcomhotel', 'Storii', 'Fortune', 'WelcomHeritage'],
    launchDate: '1975 (Chola Sheraton, Chennai) - Jan 2025 (Listed Standalone Entity)',
    milestones: [
      '1975: Entered hospitality with Hotel Chola in Chennai.',
      "2011: Became the world's largest chain of LEED Platinum-certified green luxury hotels.",
      'Jan 2025: Demerged from ITC Limited and listed independently on NSE & BSE.',
    ],
    transferOptions: [
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: '1 : 1', note: '1 Club ITC Green Point = Rs. 1 value on stays & dining' },
      { issuerAndCard: 'Axis Bank (Magnus / Reserve / Atlas)', ratio: '5 : 2', note: 'Check Travel EDGE for active partner status' },
    ],
  },
  {
    id: 'ihcl-taj',
    name: 'Indian Hotels Company Limited (IHCL)',
    loyaltyProgram: 'Taj InnerCircle / Tata NeuPass',
    headquarters: 'Mumbai, Maharashtra, India',
    businessDetails:
      "South Asia's largest hospitality company (~340+ hotels in operation and pipeline) spanning iconic palaces, business hotels, homestays, and lean-luxe properties.",
    flagshipBrands: ['Taj', 'SeleQtions', 'Vivanta', 'Gateway', 'Ginger', 'ama Stays & Trails'],
    launchDate: '1902 (incorporated) - Dec 16, 1903 (The Taj Mahal Palace, Mumbai)',
    milestones: [
      "1903: Jamsetji Tata opened The Taj Mahal Palace in Mumbai as India's first international-standard luxury hotel.",
      '1970s-1980s: Expanded across Rajasthan palaces (Lake Palace Udaipur, Rambagh Palace) and international gateways (London, New York).',
      '2022: Integrated Taj InnerCircle into Tata NeuPass (1 NeuCoin = Rs. 1).',
    ],
    transferOptions: [
      { issuerAndCard: 'Tata Neu Infinity / Plus HDFC Credit Cards', ratio: 'Direct Earn (up to 10%)', note: 'NeuCoins redeem 1:1 across Taj, Vivanta, SeleQtions & Ginger' },
      { issuerAndCard: 'HDFC Bank (Infinia / DCB)', ratio: '1 : 1', note: 'Redeemable 1:1 via SmartBuy / Tata NeuPass vouchers' },
    ],
  },
];

export default async function HotelChainsPage({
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
            href={`/${locale}/airlines-loyalty`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <span>Airline Miles &amp; Programs -&gt;</span>
          </Link>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          <span>2026 Verified Transfer Directory</span>
        </span>
      </div>

      <header className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Building2 className="h-4 w-4 text-slate-700" />
          <span>Transfer Partners - Global &amp; Indian Hospitality Loyalty Guide</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Major Hotel Chains, Historic Milestones &amp; Credit Card Transfer Ratios
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Compare full business profiles, launch dates, key industry milestones, and direct credit card points transfer ratios across Marriott Bonvoy, Accor Live Limitless (ALL), Hilton Honors, IHG One Rewards, World of Hyatt, Club ITC, and IHCL Taj.
        </p>
      </header>

      <div className="space-y-6">
        {HOTEL_CHAINS.map((chain) => (
          <section
            key={chain.id}
            id={chain.id}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900">{chain.name}</h2>
                  <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                    {chain.loyaltyProgram}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500">HQ: {chain.headquarters}</p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200">
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                <span>{chain.launchDate}</span>
              </div>
            </div>

            <div className="mt-4 grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Business Overview &amp; Flagship Brands
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{chain.businessDetails}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {chain.flagshipBrands.map((brand) => (
                      <span
                        key={brand}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {brand}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Landmark className="h-3.5 w-3.5" />
                    <span>Historic Milestones</span>
                  </h3>
                  <ul className="mt-1.5 space-y-1.5 text-sm text-slate-700">
                    {chain.milestones.map((m) => (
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
                  <span>Direct Credit Card Transfer Options</span>
                </h3>
                <div className="mt-3 space-y-2.5">
                  {chain.transferOptions.map((opt) => (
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
