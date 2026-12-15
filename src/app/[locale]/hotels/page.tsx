import { mergeDynamicCardTransfers } from '@/lib/loyalty-card-matcher';
import LinkedCreditCardText from '@/components/LinkedCreditCardText';
import { getPublicCreditCards } from '@/lib/data/credit-cards';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Building2, Calendar, CreditCard, Landmark, Sparkles } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Hotel Loyalty Programs & Credit Card Transfer Ratios (2026) | The Live Time',
  description:
    'Complete directory of 12 major hotel loyalty programs (Marriott Bonvoy, Accor ALL, Hilton Honors, IHG One Rewards, World of Hyatt, Club ITC, Taj NeuPass, Wyndham Rewards, Radisson Rewards, Choice Privileges, GHA DISCOVERY, Shangri-La Circle) with launch dates, milestones, and transfer options.',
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
      "World's largest hotel company by room count (~8,800+ properties across 30+ brands in 140+ countries), offering 5th night free on award stays and transfers to dozens of airlines.",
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
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Direct portal transfer option' },
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black)', ratio: 'Check Portal', note: 'Verify active SmartBuy / transfer tier' },
    ],
  },
  {
    id: 'accor-all',
    name: 'Accor S.A.',
    loyaltyProgram: 'ALL - Accor Live Limitless',
    headquarters: 'Issy-les-Moulineaux (Paris), France',
    businessDetails:
      'Largest hospitality group in Europe and a major midscale-to-luxury operator across India and APAC (~5,600+ properties across 45+ brands) with fixed points-to-euro stay value.',
    flagshipBrands: ['Raffles', 'Fairmont', 'Sofitel', 'Pullman', 'Swissotel', 'Novotel', 'Grand Mercure', 'Mercure', 'ibis'],
    launchDate: '1967 (Novotel founded) - Dec 2019 (ALL - Accor Live Limitless)',
    milestones: [
      '1967: Paul Dubrule and Gerard Pelisson opened the first Novotel in Lille, France.',
      '1974-1980: Pioneered standardized economy hotels with ibis (1974) and acquired luxury brand Sofitel (1980).',
      '2016: Acquired FRHI Hotels & Resorts (Fairmont, Raffles, Swissotel).',
      'Jul 2026: Launched two-way points conversion between ALL and IndiGo BluChips.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne / Premier)', ratio: '1 : 1', note: 'Strong value on Sofitel, Fairmont, Pullman & Novotel stays' },
      { issuerAndCard: 'HDFC Bank (Infinia / DCB Metal / Regalia Gold)', ratio: '2 : 1 / 3 : 1', note: 'Via SmartBuy according to card tier' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus / Burgundy)', ratio: 'Group A', note: 'Check Axis Travel EDGE Group A ratio & annual cap' },
    ],
  },
  {
    id: 'hilton-honors',
    name: 'Hilton Worldwide Holdings',
    loyaltyProgram: 'Hilton Honors',
    headquarters: 'McLean, Virginia, USA',
    businessDetails:
      'Global hospitality company (~9,600+ properties and ~1.4 million rooms across 28 brands in 144 countries and territories) offering 5th night free on standard award stays for Silver and above.',
    flagshipBrands: ['Waldorf Astoria', 'Conrad', 'LXR Hotels & Resorts', 'Hilton', 'Curio Collection', 'DoubleTree', 'Embassy Suites', 'Hampton'],
    launchDate: '1919 (first hotel) - 1987 (Hilton Honors)',
    milestones: [
      '1919: Conrad Hilton purchased his first hotel, The Mobley, in Cisco, Texas.',
      '1943: Became the first coast-to-coast hotel chain in the United States.',
      '1959: Invented the modern airport hotel concept with San Francisco Airport Hilton.',
      "2024-2026: Launched the world's first hotel loyalty debit card (UK) and expanded global co-brands.",
    ],
    transferOptions: [
      { issuerAndCard: 'Amex India (All Membership Rewards Cards)', ratio: '2 : 3', note: '1,000 Amex MR = 1,500 Hilton Honors points (5th night free on points)' },
      { issuerAndCard: 'Axis Bank (Eligible EDGE Cards)', ratio: 'Group B', note: 'Listed on Axis Travel EDGE partner roster' },
    ],
  },
  {
    id: 'ihg-one-rewards',
    name: 'IHG Hotels & Resorts',
    loyaltyProgram: 'IHG One Rewards',
    headquarters: 'Windsor, United Kingdom',
    businessDetails:
      'Global hotel operator and franchisor (~6,500+ hotels across 19+ brands) featuring Milestone Rewards (lounge passes, bonus points, suite upgrades) and dynamic reward nights.',
    flagshipBrands: ['Six Senses', 'Regent', 'InterContinental', 'Kimpton', 'Vignette Collection', 'Crowne Plaza', 'Holiday Inn', 'Holiday Inn Express'],
    launchDate: '1946 (InterContinental) - 1952 (Holiday Inn) - 2022 (IHG One Rewards)',
    milestones: [
      '1946: Pan American Airways founder Juan Trippe launched InterContinental Hotels.',
      '1952: Kemmons Wilson opened the first Holiday Inn in Memphis, Tennessee.',
      '2019: Acquired luxury wellness operator Six Senses.',
      '2026: Expanded airline transfer partnerships including Air India Maharaja Club.',
    ],
    transferOptions: [
      { issuerAndCard: 'HSBC India (TravelOne)', ratio: '1 : 2', note: 'Boosted transfer option on HSBC TravelOne' },
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black / Regalia Gold)', ratio: '2 : 1 / 3 : 1', note: 'Via SmartBuy according to card tier' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus)', ratio: 'Group B', note: 'Check Axis Travel EDGE Group B ratio & annual cap' },
    ],
  },
  {
    id: 'world-of-hyatt',
    name: 'Hyatt Hotels Corporation',
    loyaltyProgram: 'World of Hyatt',
    headquarters: 'Chicago, Illinois, USA',
    businessDetails:
      'Luxury, resort, and lifestyle hospitality company (~1,350+ properties across 30+ brands) with a published award chart (8 categories, 5 price levels from May 2026).',
    flagshipBrands: ['Park Hyatt', 'Alila', 'Andaz', 'Miraval', 'Grand Hyatt', 'Hyatt Regency', 'Thompson Hotels', 'Hyatt Centric', 'Hyatt Place'],
    launchDate: '1957 (company founded) - Mar 2017 (World of Hyatt)',
    milestones: [
      '1957: Jay Pritzker purchased the Hyatt House motel adjacent to Los Angeles International Airport.',
      '1967: Debuted the soaring atrium lobby design at Hyatt Regency Atlanta.',
      '2018-2021: Acquired Two Roads Hospitality (Alila, Thompson) and Apple Leisure Group.',
    ],
    transferOptions: [
      { issuerAndCard: 'Indian Bank Cards', ratio: 'No Direct Partner', note: 'Not a direct transfer partner on Amex India, HDFC, or Axis' },
      { issuerAndCard: 'US / Global Cards (Chase Ultimate Rewards / Bilt)', ratio: '1 : 1', note: 'Direct 1:1 transfer for eligible US Chase & Bilt cards' },
    ],
  },
  {
    id: 'club-itc',
    name: 'ITC Hotels Limited',
    loyaltyProgram: 'Club ITC',
    headquarters: 'Kolkata / Gurugram, India',
    businessDetails:
      "India's premier luxury hospitality chain (~140+ properties across 6 brands) known for LEED Platinum sustainable luxury hotels and fine dining.",
    flagshipBrands: ['ITC Hotels', 'Mementos', 'Welcomhotel', 'Storii', 'Fortune', 'WelcomHeritage'],
    launchDate: '1975 (Chola Sheraton, Chennai) - Jan 2025 (Listed Standalone Entity)',
    milestones: [
      '1975: Entered hospitality with Hotel Chola in Chennai.',
      "2011: Became the world's largest chain of LEED Platinum-certified green luxury hotels.",
      'Jan 2025: Demerged from ITC Limited and listed independently on NSE & BSE.',
    ],
    transferOptions: [
      { issuerAndCard: 'HDFC Bank (Infinia / Diners Club Black / Regalia Gold)', ratio: 'Check Portal', note: 'Check active HDFC SmartBuy / transfer availability' },
      { issuerAndCard: 'Axis Bank (Atlas / Magnus)', ratio: 'Check Portal', note: 'Verify active Travel EDGE partner status' },
    ],
  },
  {
    id: 'ihcl-taj',
    name: 'Indian Hotels Company Limited (IHCL)',
    loyaltyProgram: 'Taj InnerCircle / Tata NeuPass',
    headquarters: 'Mumbai, Maharashtra, India',
    businessDetails:
      "South Asia's largest hospitality company (~340+ hotels in operation and pipeline) spanning iconic palaces, Taj, SeleQtions, Vivanta, and Ginger under Tata NeuPass (1 NeuCoin = Rs. 1).",
    flagshipBrands: ['Taj', 'SeleQtions', 'Vivanta', 'Gateway', 'Ginger', 'ama Stays & Trails'],
    launchDate: '1902 (incorporated) - Dec 16, 1903 (The Taj Mahal Palace, Mumbai)',
    milestones: [
      "1903: Jamsetji Tata opened The Taj Mahal Palace in Mumbai as India's first international-standard luxury hotel.",
      '1970s-1980s: Expanded across Rajasthan palaces and international gateways.',
      '2022: Integrated Taj InnerCircle into Tata NeuPass (1 NeuCoin = Rs. 1).',
    ],
    transferOptions: [
      { issuerAndCard: 'Tata Neu Infinity / Plus HDFC Credit Cards', ratio: 'Direct Earn', note: 'Earn NeuCoins and redeem 1:1 across Taj, Vivanta, SeleQtions & Ginger' },
      { issuerAndCard: 'HDFC Bank (Infinia / DCB)', ratio: '1 : 1', note: 'Redeemable via SmartBuy / Tata NeuPass ecosystem' },
    ],
  },
  {
    id: 'wyndham-rewards',
    name: 'Wyndham Hotels & Resorts',
    loyaltyProgram: 'Wyndham Rewards',
    headquarters: 'Parsippany, New Jersey, USA',
    businessDetails:
      "World's largest hotel franchisor by property count (~9,200+ hotels across 25 brands in 95+ countries), offering flat-rate free nights starting at 5,000 points across economy and midscale stays.",
    flagshipBrands: ['Wyndham Grand', 'Dolce', 'La Quinta', 'Ramada', 'Days Inn', 'Super 8', 'Howard Johnson', 'Travelodge'],
    launchDate: '1981 (Wyndham founded) - 2018 (Spun off as Wyndham Hotels & Resorts)',
    milestones: [
      '1981: Trammell Crow founded Wyndham Hotels in Dallas, Texas.',
      '2005: Cendant acquired Wyndham and later spun off Wyndham Worldwide (2006) and Wyndham Hotels & Resorts (2018).',
      '2015-2026: Introduced flat-rate award tiers starting at 5,000 points per night and expanded global franchise footprint.',
    ],
    transferOptions: [
      { issuerAndCard: 'Axis Bank (Eligible EDGE Cards)', ratio: 'Group A', note: 'Listed on Axis Travel EDGE Group A transfer partner roster' },
      { issuerAndCard: 'US / Global Cards (Chase, Capital One, Citi, Bilt)', ratio: '1 : 1', note: 'Direct 1:1 points-to-Wyndham transfers on major US programs' },
    ],
  },
  {
    id: 'radisson-rewards',
    name: 'Radisson Hotel Group',
    loyaltyProgram: 'Radisson Rewards',
    headquarters: 'Brussels, Belgium / Singapore (International)',
    businessDetails:
      'International hotel group (~1,350+ properties in operation and development across EMEA and APAC) with extensive coverage across Indian metro and tier-2 cities.',
    flagshipBrands: ['Radisson Collection', 'Radisson Blu', 'Radisson', 'Radisson RED', 'Park Plaza', 'Park Inn by Radisson', 'Country Inn & Suites'],
    launchDate: '1909 (First Radisson Hotel in Minneapolis) - 2018-2022 (Jin Jiang & International split)',
    milestones: [
      '1909: Opened the original Radisson Hotel in Minneapolis, Minnesota.',
      '2018-2022: Acquired by Jin Jiang International; Radisson Hotels Americas was subsequently acquired by Choice Hotels (2022).',
      '2010s-2026: Scaled Radisson Blu, Park Inn, and Country Inn properties across major Indian business and leisure hubs.',
    ],
    transferOptions: [
      { issuerAndCard: 'Axis Bank (Eligible EDGE Cards)', ratio: 'Group B', note: 'Listed on Axis Travel EDGE Group B transfer partner roster' },
      { issuerAndCard: 'Direct Hotel Stays & Co-Brand / OTA Offers', ratio: 'Program Earn', note: 'Earn and redeem Radisson Rewards points on direct bookings' },
    ],
  },
  {
    id: 'choice-privileges',
    name: 'Choice Hotels International',
    loyaltyProgram: 'Choice Privileges',
    headquarters: 'North Bethesda, Maryland, USA',
    businessDetails:
      'Major hospitality franchisor focused on midscale, extended-stay, and upper-midscale hotels, with RewardSaver nights from 6,000 points and half-point discounts for Titanium members.',
    flagshipBrands: ['Cambria Hotels', 'Ascend Hotel Collection', 'Quality Inn', 'Comfort Inn', 'Clarion', 'Econo Lodge', 'WoodSpring Suites'],
    launchDate: '1939 (Quality Courts United) - 1996 (Choice Hotels International)',
    milestones: [
      '1939: Founded as Quality Courts United, one of the earliest US hotel referral networks.',
      '2022-2023: Acquired Radisson Hotels Americas to expand its midscale and upscale footprint.',
    ],
    transferOptions: [
      { issuerAndCard: 'US / Global Cards (Citi ThankYou / Wells Fargo)', ratio: 'Transferable', note: 'Available via select international/US bank transfer rosters' },
      { issuerAndCard: 'Direct Choice Privileges Bookings', ratio: 'Program Earn', note: 'Earn points on direct stays and redeem RewardSaver / standard nights' },
    ],
  },
  {
    id: 'gha-discovery',
    name: 'Global Hotel Alliance (GHA)',
    loyaltyProgram: 'GHA DISCOVERY',
    headquarters: 'Dubai, UAE',
    businessDetails:
      'Alliance of independent and luxury hotel brands offering Discovery Dollars (D$1 = US$1) that can be spent like cash on stays, dining, and spa experiences across member properties.',
    flagshipBrands: ['Anantara', 'Capella', 'Kempinski', 'Pan Pacific', 'PARKROYAL COLLECTION', 'NH Collection', 'Tivoli', 'Ultratravel Collection'],
    launchDate: '2004 (GHA founded) - 2010 (DISCOVERY launched)',
    milestones: [
      '2004: Established as a collaborative loyalty alliance for independent and regional luxury hotel groups.',
      '2021-2026: Overhauled into D$ (Discovery Dollars) currency with member-only Experiences and tier perks.',
    ],
    transferOptions: [
      { issuerAndCard: 'Direct GHA DISCOVERY Member Stays', ratio: 'D$1 = US$1', note: 'Redeem earned Discovery Dollars directly on eligible member bookings' },
    ],
  },
  {
    id: 'shangri-la-circle',
    name: 'Shangri-La Group',
    loyaltyProgram: 'Shangri-La Circle',
    headquarters: 'Hong Kong',
    businessDetails:
      'Asian luxury hospitality operator known for signature Asian service across luxury hotels, resorts, and family-friendly properties across Asia, Europe, and the Middle East.',
    flagshipBrands: ['Shangri-La Hotels & Resorts', 'Kerry Hotels', 'JEN by Shangri-La', 'Traders Hotels'],
    launchDate: '1971 (First hotel in Singapore) - 2022 (Rebranded to Shangri-La Circle)',
    milestones: [
      '1971: Opened Shangri-La Singapore, its flagship luxury property.',
      '2022: Relaunched Golden Circle as Shangri-La Circle with flexible points usage for stays and dining.',
    ],
    transferOptions: [
      { issuerAndCard: 'Direct Shangri-La Circle & Partner Conversions', ratio: 'Program Earn', note: 'Earn points on stays/dining and convert between select airline/hotel partners' },
    ],
  },
];

export default async function HotelChainsPage({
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
            href={`/${locale}/airlines-loyalty`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50"
          >
            <span>Airline Miles &amp; Programs -&gt;</span>
          </Link>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          <span>12 Hotel Loyalty Programs (2026)</span>
        </span>
      </div>

      <header className="mb-8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
          <Building2 className="h-4 w-4 text-slate-700 dark:text-slate-200" />
          <span>Transfer Partners - Global &amp; Indian Hotel Loyalty Directory</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] sm:text-3xl">
          Hotel Loyalty Programs, Milestones &amp; Transfer Options
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Explore individual hotel loyalty programs, flagship brands, launch dates, historic milestones, and credit card transfer options.
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
          {HOTEL_CHAINS.map((chain) => (
            <a
              key={chain.id}
              href={`#${chain.id}`}
              className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:border-slate-300 hover:bg-slate-100"
            >
              {chain.loyaltyProgram}
            </a>
          ))}
        </div>
      </header>

      <div className="space-y-6">
        {HOTEL_CHAINS.map((chain) => (
          <section
            key={chain.id}
            id={chain.id}
            className="scroll-mt-20 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">{chain.loyaltyProgram}</h2>
                  <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                    {chain.name}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-300">HQ: {chain.headquarters}</p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 dark:bg-[#090D16] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10">
                <Calendar className="h-3.5 w-3.5 text-slate-500 dark:text-slate-300" />
                <span>{chain.launchDate}</span>
              </div>
            </div>

            <div className="mt-4 grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                    Program Overview &amp; Flagship Brands
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{chain.businessDetails}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {chain.flagshipBrands.map((brand) => (
                      <span
                        key={brand}
                        className="rounded-md border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-200"
                      >
                        {brand}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                    <Landmark className="h-3.5 w-3.5" />
                    <span>Historic Milestones</span>
                  </h3>
                  <ul className="mt-1.5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
                    {chain.milestones.map((m) => (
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
                  <span>Direct Credit Card Transfer Options</span>
                </h3>
                <div className="mt-3 space-y-2.5">
                  {mergeDynamicCardTransfers(chain.id, chain.transferOptions, allCards).map((opt) => (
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
