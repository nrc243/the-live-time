'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  CreditCard,
  ExternalLink,
  Plane,
  Search,
  Sparkles,
  Sun,
  Moon,
  Ticket,
  Check,
  Copy,
  MapPin,
  Clock,
} from 'lucide-react';
import type { CreditCardItem } from '@/lib/credit-card-types';
import type {
  AviationAircraftItem,
  AviationArticleItem,
  AviationLoungeItem,
} from '@/lib/aviation-types';
import type { AttractionCardItem } from '@/components/AttractionComparisonExplorer';
import { useCurrency } from '@/lib/currency';

export interface HomeEditorialLandingProps {
  locale: string;
  creditCards: CreditCardItem[];
  articles: AviationArticleItem[];
  aircrafts: AviationAircraftItem[];
  lounges: AviationLoungeItem[];
  attractions: AttractionCardItem[];
  activeOfferCount: number;
}

const FALLBACK_BRIEFS: Array<{
  id: string;
  category: string;
  title: string;
  summary: string;
  slug: string;
  readTimeMinutes: number;
  coverImageUrl: string | null;
}> = [
  {
    id: 'brief-1',
    category: 'AVIATION INSIGHTS',
    title: 'Air India A350-1000: The Fleet Strategy Shaping Indian Skies',
    summary:
      'High-end cabin architecture, long-haul route economics, and what next-generation widebodies mean for Indian premium flyers.',
    slug: '',
    readTimeMinutes: 6,
    coverImageUrl: null,
  },
  {
    id: 'brief-2',
    category: 'BANKING',
    title: "How RBI's New Mandates Reshape Credit Card Rewards",
    summary:
      'Billing cycle flexibility, network portability, and reward valuation rules cardholders should watch.',
    slug: '',
    readTimeMinutes: 4,
    coverImageUrl: null,
  },
  {
    id: 'brief-3',
    category: 'LOUNGES',
    title: 'Inside Delhi T3 Encalm Privé: Access Criteria & Experience',
    summary:
      'Eligible super-premium cards, dining upgrades, spa access, and peak-hour crowd benchmarks.',
    slug: '',
    readTimeMinutes: 5,
    coverImageUrl: null,
  },
  {
    id: 'brief-4',
    category: 'FLEET REVIEW',
    title: "A350 vs Dreamliner: India's Long-Haul Battle",
    summary:
      'Cabin pressure, seat pitch, business class suites, and range comparison across international corridors.',
    slug: '',
    readTimeMinutes: 5,
    coverImageUrl: null,
  },
  {
    id: 'brief-5',
    category: 'MILES GUIDE',
    title: 'The Ultimate Credit Card Combo for Free Air Travel',
    summary:
      'Pairing milestone travel cards with accelerated online cashback cards for maximum transfer value.',
    slug: '',
    readTimeMinutes: 7,
    coverImageUrl: null,
  },
];

const X_LIVE_POSTS = [
  {
    id: 'x-1',
    handle: '@the_live_time',
    tag: 'AVIATION',
    time: '2h',
    text: 'Air India welcoming the first A350-1000 widebody configuration — full breakdown of business suites, premium economy pitch, and initial long-haul routes.',
    url: 'https://x.com/the_live_time',
  },
  {
    id: 'x-2',
    handle: '@the_live_time',
    tag: 'CREDIT CARDS',
    time: '5h',
    text: 'RBI & issuer update: major Indian banks are tightening spend-based airport lounge thresholds. Here is the updated card-by-card access tracker.',
    url: 'https://x.com/the_live_time',
  },
  {
    id: 'x-3',
    handle: '@the_live_time',
    tag: 'LOUNGE & FOREX',
    time: '1d',
    text: 'Quick guide: Best zero-forex & lounge-enabled credit cards for Mumbai T2 & Delhi T3 international departures right now.',
    url: 'https://x.com/the_live_time',
  },
];

const CARD_GRADIENTS = [
  'from-slate-900 via-slate-800 to-amber-900/90',
  'from-amber-950 via-stone-900 to-yellow-800/90',
  'from-slate-700 via-zinc-700 to-slate-900',
  'from-blue-900 via-indigo-800 to-sky-700',
];

export function HomeEditorialLanding({
  locale,
  creditCards,
  articles,
  aircrafts,
  lounges,
  attractions,
  activeOfferCount,
}: HomeEditorialLandingProps) {
  const router = useRouter();
  const { formatPrice } = useCurrency();

  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [selectedAirport, setSelectedAirport] = useState<string>('');
  const [selectedBank, setSelectedBank] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('tlt_home_theme');
      if (saved === 'dark' || saved === 'light') {
        setTheme(saved);
      }
    } catch {
      // ignore storage access issues
    }
  }, []);

  const toggleTheme = (next: 'light' | 'dark') => {
    setTheme(next);
    try {
      localStorage.setItem('tlt_home_theme', next);
    } catch {
      // ignore
    }
  };

  const isDark = theme === 'dark';

  const airportOptions = useMemo(() => {
    const map = new Map<string, string>();
    lounges.forEach((l) => {
      const key = `${l.city} (${l.airportCode})${l.terminal ? ` ${l.terminal}` : ''}`;
      if (!map.has(key)) map.set(key, l.airportCode || l.city);
    });
    if (map.size === 0) {
      map.set('Mumbai T2 (BOM)', 'BOM');
      map.set('Delhi T3 (DEL)', 'DEL');
      map.set('Bengaluru T2 (BLR)', 'BLR');
      map.set('Ahmedabad T2 (AMD)', 'AMD');
    }
    return Array.from(map.entries());
  }, [lounges]);

  const bankOptions = useMemo(() => {
    const set = new Set<string>();
    creditCards.forEach((c) => {
      if (c.issuerBank) set.add(c.issuerBank);
    });
    if (set.size === 0) {
      ['HDFC Bank', 'Axis Bank', 'American Express', 'SBI Card', 'ICICI Bank', 'IDFC FIRST Bank'].forEach((b) =>
        set.add(b)
      );
    }
    return Array.from(set).sort();
  }, [creditCards]);

  const featuredCards = useMemo(() => {
    const sorted = [...creditCards].sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
    return sorted.slice(0, 4);
  }, [creditCards]);

  const heroCard = featuredCards[0] ?? null;

  const briefItems = useMemo(() => {
    if (articles.length > 0) {
      return articles.slice(0, 5).map((a) => ({
        id: a.id,
        category: (a.category || 'AVIATION INSIGHTS').toUpperCase(),
        title: a.title,
        summary:
          a.summary ||
          'Detailed editorial breakdown, route strategy, and card-linked travel insights.',
        slug: a.slug,
        readTimeMinutes: a.readTimeMinutes || 5,
        coverImageUrl: a.coverImageUrl,
      }));
    }
    return FALLBACK_BRIEFS;
  }, [articles]);

  const leadBrief = briefItems[0];
  const sideBriefs = briefItems.slice(1, 5);

  const featuredAircraft = aircrafts[0] ?? null;
  const secondaryAircraft = aircrafts[1] ?? null;

  const trendingAttractions = useMemo(() => {
    return attractions.slice(0, 3);
  }, [attractions]);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      router.push(`/${locale}/credit-cards`);
      return;
    }
    const lower = q.toLowerCase();
    if (lower.includes('lounge') || lower.includes('terminal') || lower.includes('airport')) {
      router.push(`/${locale}/aviation/lounges`);
    } else if (
      lower.includes('a350') ||
      lower.includes('787') ||
      lower.includes('boeing') ||
      lower.includes('airbus') ||
      lower.includes('aircraft')
    ) {
      router.push(`/${locale}/aviation/aircrafts`);
    } else if (
      lower.includes('park') ||
      lower.includes('ticket') ||
      lower.includes('dubai') ||
      lower.includes('singapore') ||
      lower.includes('attraction')
    ) {
      router.push(`/${locale}/attractions`);
    } else {
      router.push(`/${locale}/credit-cards`);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f8fafc] text-slate-900'
      }`}
    >
      <div
        className={`border-b transition-colors ${
          isDark
            ? 'border-slate-800/90 bg-[#0d1528]/95'
            : 'border-slate-200/80 bg-white/90 backdrop-blur'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <Link
              href={`/${locale}/credit-cards`}
              className={`rounded-lg px-2.5 py-1 transition ${
                isDark
                  ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Credit Cards
            </Link>
            <Link
              href={`/${locale}/aviation/lounges`}
              className={`rounded-lg px-2.5 py-1 transition ${
                isDark
                  ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Lounge Finder
            </Link>
            <Link
              href={`/${locale}/aviation`}
              className={`rounded-lg px-2.5 py-1 transition ${
                isDark
                  ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Aviation
            </Link>
            <Link
              href={`/${locale}/attractions`}
              className={`rounded-lg px-2.5 py-1 transition ${
                isDark
                  ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Attractions &amp; Deals
            </Link>
            <Link
              href={`/${locale}/aviation/articles`}
              className={`rounded-lg px-2.5 py-1 transition ${
                isDark
                  ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Guides
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <form onSubmit={handleGlobalSearch} className="relative hidden sm:block">
              <Search
                className={`pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 ${
                  isDark ? 'text-slate-400' : 'text-slate-400'
                }`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search credit cards, lounges, aircraft..."
                className={`w-64 rounded-full border py-1.5 pr-3 pl-8 text-xs transition focus:outline-none ${
                  isDark
                    ? 'border-slate-700/80 bg-slate-900/90 text-slate-200 placeholder:text-slate-500 focus:border-indigo-500'
                    : 'border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white'
                }`}
              />
            </form>

            <div
              role="group"
              aria-label="Theme mode switch"
              className={`inline-flex items-center rounded-full border p-0.5 text-xs font-semibold ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-300'
                  : 'border-slate-200 bg-slate-100 text-slate-600'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleTheme('light')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                  !isDark
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sun className="h-3.5 w-3.5 text-amber-500" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => toggleTheme('dark')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                  isDark
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Dark</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <section
        className={`relative overflow-hidden border-b ${
          isDark
            ? 'border-slate-800/80 bg-gradient-to-br from-[#0b1120] via-[#111c38] to-[#172554]'
            : 'border-slate-200/80 bg-gradient-to-br from-[#eef4ff] via-[#f8fafc] to-[#fff4eb]'
        }`}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-14">
          <div className="lg:col-span-7">
            <h1
              className={`text-3xl font-extrabold tracking-tight sm:text-5xl lg:leading-[1.12] ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              Smart Credit Cards.
              <br />
              Seamless Travel.
              <br />
              <span className={isDark ? 'text-sky-400' : 'text-blue-700'}>
                Live Aviation Insights.
              </span>
            </h1>

            <p
              className={`mt-4 max-w-xl text-sm leading-relaxed sm:text-base ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              Your definitive hub for Indian credit card rewards, airport lounge
              access, fleet analysis, and curated travel deals.
            </p>

            <div
              className={`mt-7 grid grid-cols-1 gap-4 rounded-2xl border p-4 sm:grid-cols-2 ${
                isDark
                  ? 'border-slate-700/80 bg-slate-900/75 shadow-xl shadow-black/20 backdrop-blur'
                  : 'border-slate-200/90 bg-white/95 shadow-lg shadow-slate-200/60 backdrop-blur'
              }`}
            >
              <div>
                <label
                  className={`block text-xs font-bold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Quick Lounge Check
                </label>
                <select
                  value={selectedAirport}
                  onChange={(e) => setSelectedAirport(e.target.value)}
                  className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-xs font-medium focus:outline-none ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-100'
                      : 'border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  <option value="">Select Airport (e.g. Mumbai T2)</option>
                  {airportOptions.map(([label, code]) => (
                    <option key={label} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
                <Link
                  href={`/${locale}/aviation/lounges`}
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700"
                >
                  <span>Check Lounges</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div>
                <label
                  className={`block text-xs font-bold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Card Finder
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-xs font-medium focus:outline-none ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-100'
                      : 'border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  <option value="">Select Bank</option>
                  {bankOptions.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
                <Link
                  href={`/${locale}/credit-cards`}
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  <span>Explore Bank Cards</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div
              className={`relative rounded-3xl border p-6 ${
                isDark
                  ? 'border-indigo-500/20 bg-gradient-to-br from-slate-900/90 via-indigo-950/70 to-slate-900/90 shadow-2xl shadow-indigo-950/50'
                  : 'border-white/90 bg-white/80 shadow-xl shadow-blue-900/10 backdrop-blur'
              }`}
            >
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800 p-5 text-white shadow-xl ring-1 ring-white/15">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-orange-500 text-[10px] font-black text-white">
                      TLT
                    </span>
                    <span className="text-xs font-bold tracking-wide text-slate-200">
                      TheLiveTime
                    </span>
                  </div>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                    Elite
                  </span>
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <div className="h-7 w-10 rounded-md bg-gradient-to-tr from-amber-300 to-yellow-100 opacity-90" />
                  <Plane className="h-8 w-8 -rotate-12 text-sky-300/90" />
                </div>

                <div className="mt-5">
                  <p className="text-sm font-bold text-white">
                    {heroCard ? heroCard.name : 'Regalia Gold / Atlas Travel'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    {heroCard
                      ? `${heroCard.issuerBank} • ${heroCard.forexMarkup || 'Low Forex'}`
                      : '5X Travel Rewards • Airport Lounge Access'}
                  </p>
                </div>
              </div>

              <div
                className={`mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                <span>5X Rewards</span>
                <span>•</span>
                <span>Lounge Access</span>
                <span>•</span>
                <span>Zero Forex</span>
              </div>

              <Link
                href={
                  heroCard
                    ? `/${locale}/credit-cards/${heroCard.slug}`
                    : `/${locale}/credit-cards`
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                <span>Apply for Preferred Card</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div
          className={`grid grid-cols-1 gap-3 rounded-2xl border p-3 sm:grid-cols-2 lg:grid-cols-4 ${
            isDark
              ? 'border-slate-800 bg-slate-900/80'
              : 'border-slate-200/90 bg-white shadow-xs'
          }`}
        >
          <Link
            href={`/${locale}/credit-cards`}
            className={`flex items-start gap-3 rounded-xl p-3 transition ${
              isDark ? 'hover:bg-slate-800/80' : 'hover:bg-slate-50'
            }`}
          >
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
              <CreditCard className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-extrabold">Credit Cards</p>
              <p
                className={`mt-0.5 text-[11px] ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {creditCards.length > 0 ? `${creditCards.length}+` : '85+'} Cards
                reviewed, rewards &amp; fees
              </p>
            </div>
          </Link>

          <Link
            href={`/${locale}/aviation/lounges`}
            className={`flex items-start gap-3 rounded-xl p-3 transition ${
              isDark ? 'hover:bg-slate-800/80' : 'hover:bg-slate-50'
            }`}
          >
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
              <Building2 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-extrabold">Lounge Database</p>
              <p
                className={`mt-0.5 text-[11px] ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {lounges.length > 0 ? `${lounges.length}+` : '140+'} Lounges,
                access criteria
              </p>
            </div>
          </Link>

          <Link
            href={`/${locale}/aviation`}
            className={`flex items-start gap-3 rounded-xl p-3 transition ${
              isDark ? 'hover:bg-slate-800/80' : 'hover:bg-slate-50'
            }`}
          >
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600">
              <Plane className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-extrabold">Aviation Hub</p>
              <p
                className={`mt-0.5 text-[11px] ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Fleet guides, seat maps &amp; news
              </p>
            </div>
          </Link>

          <Link
            href={`/${locale}/attractions`}
            className={`flex items-start gap-3 rounded-xl p-3 transition ${
              isDark ? 'hover:bg-slate-800/80' : 'hover:bg-slate-50'
            }`}
          >
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <Ticket className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-extrabold">Deals &amp; Coupons</p>
              <p
                className={`mt-0.5 text-[11px] ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {activeOfferCount > 0 ? `${activeOfferCount}+` : '180+'} Live
                attraction rates &amp; promo codes
              </p>
            </div>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
            The Live Brief — Editorial &amp; Aviation Feature
          </h2>
          <Link
            href={`/${locale}/aviation/articles`}
            className={`inline-flex items-center gap-1 text-xs font-bold ${
              isDark
                ? 'text-sky-400 hover:text-sky-300'
                : 'text-blue-600 hover:text-blue-700'
            }`}
          >
            <span>All Briefs</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div
            className={`overflow-hidden rounded-2xl border lg:col-span-6 ${
              isDark
                ? 'border-slate-800 bg-slate-900/90'
                : 'border-slate-200/90 bg-white shadow-xs'
            }`}
          >
            <div className="relative flex h-56 items-center justify-center overflow-hidden bg-gradient-to-br from-sky-700 via-blue-800 to-indigo-950 p-6 text-white">
              {leadBrief.coverImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={leadBrief.coverImageUrl}
                  alt={leadBrief.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="text-center">
                  <Plane className="mx-auto h-14 w-14 text-sky-200/90" />
                  <p className="mt-2 text-xs font-bold tracking-widest text-sky-200 uppercase">
                    Widebody Fleet &amp; Cabin Analysis
                  </p>
                </div>
              )}
              <span className="absolute top-3 left-3 rounded-full bg-slate-950/75 px-3 py-1 text-[10px] font-bold tracking-wider text-sky-300 uppercase backdrop-blur">
                {leadBrief.category} • {leadBrief.readTimeMinutes} MIN READ
              </span>
            </div>

            <div className="p-5">
              <Link
                href={
                  leadBrief.slug
                    ? `/${locale}/aviation/articles/${leadBrief.slug}`
                    : `/${locale}/aviation/articles`
                }
                className="text-base font-extrabold leading-snug hover:underline sm:text-lg"
              >
                {leadBrief.title}
              </Link>
              <p
                className={`mt-2 text-xs leading-relaxed sm:text-sm ${
                  isDark ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {leadBrief.summary}
              </p>
              <div
                className={`mt-4 flex items-center gap-2 text-xs font-medium ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{leadBrief.readTimeMinutes} min read</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between divide-y divide-slate-200/70 dark:divide-slate-800 lg:col-span-6">
            {sideBriefs.map((item, idx) => (
              <Link
                key={item.id}
                href={
                  item.slug
                    ? `/${locale}/aviation/articles/${item.slug}`
                    : `/${locale}/aviation/articles`
                }
                className={`group flex items-start gap-4 py-3.5 first:pt-0 last:pb-0 transition ${
                  isDark ? 'hover:text-sky-300' : 'hover:text-blue-700'
                }`}
              >
                <span
                  className={`text-xl font-black tabular-nums ${
                    isDark ? 'text-slate-600' : 'text-slate-300'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div>
                  <span
                    className={`block text-[10px] font-bold tracking-wider uppercase ${
                      isDark ? 'text-indigo-400' : 'text-indigo-600'
                    }`}
                  >
                    {item.category}
                  </span>
                  <h3 className="mt-0.5 text-sm font-extrabold leading-snug">
                    {item.title}
                  </h3>
                  <p
                    className={`mt-1 line-clamp-1 text-xs ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {item.summary}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
              The Live List: Featured Credit Cards
            </h2>
            <p
              className={`text-xs ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Handpicked Indian rewards, travel &amp; cashback cards verified for
              current fees and perks
            </p>
          </div>
          <Link
            href={`/${locale}/credit-cards`}
            className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
              isDark
                ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>Compare Cards Side-by-Side</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featuredCards.map((card, idx) => (
            <div
              key={card.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                isDark
                  ? 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                  : 'border-slate-200/90 bg-white shadow-xs hover:shadow-md'
              }`}
            >
              <div>
                <div
                  className={`relative h-36 overflow-hidden rounded-xl bg-gradient-to-br ${
                    CARD_GRADIENTS[idx % CARD_GRADIENTS.length]
                  } p-4 text-white shadow-inner`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase opacity-90">
                    <span>{card.issuerBank}</span>
                    <span>{card.cardNetwork}</span>
                  </div>
                  <div className="mt-8">
                    <p className="line-clamp-1 text-sm font-extrabold">
                      {card.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-white/80">
                      {card.isLifetimeFree
                        ? 'Lifetime Free'
                        : `Fee: ₹${card.annualFee.toLocaleString()}`}
                    </p>
                  </div>
                </div>

                <h3 className="mt-3 text-sm font-extrabold">{card.name}</h3>
                <p
                  className={`mt-1 line-clamp-2 text-xs ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {card.bestUsedFor || card.baseEarnLabel}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200/60 pt-3 dark:border-slate-800">
                <Link
                  href={`/${locale}/credit-cards/${card.slug}`}
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    isDark
                      ? 'text-sky-400 hover:text-sky-300'
                      : 'text-blue-600 hover:text-blue-700'
                  }`}
                >
                  <span>Apply / Details</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <span
                  className={`text-[11px] font-semibold ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {card.forexMarkup || '3.5% Forex'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
            Aviation &amp; Aircraft Guides
          </h2>
          <Link
            href={`/${locale}/aviation/aircrafts`}
            className={`inline-flex items-center gap-1 text-xs font-bold ${
              isDark
                ? 'text-sky-400 hover:text-sky-300'
                : 'text-blue-600 hover:text-blue-700'
            }`}
          >
            <span>Explore Fleet</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Link
            href={`/${locale}/aviation/aircrafts`}
            className={`group relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-2xl border p-5 lg:col-span-6 ${
              isDark
                ? 'border-slate-800 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950'
                : 'border-slate-200/90 bg-gradient-to-br from-sky-100 via-white to-blue-50 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-blue-600/15 px-3 py-1 text-[10px] font-bold tracking-wider text-blue-600 uppercase dark:text-sky-300">
                Widebody Flagship
              </span>
              <Plane className="h-8 w-8 text-blue-600/80 transition group-hover:translate-x-1 dark:text-sky-400" />
            </div>

            <div className="mt-8">
              <h3 className="text-lg font-extrabold">
                {featuredAircraft
                  ? `${featuredAircraft.manufacturer} ${featuredAircraft.modelName}`
                  : 'Airbus A350-1000'}
              </h3>
              <p
                className={`mt-1 text-xs ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {featuredAircraft
                  ? `Range: ${featuredAircraft.rangeKm ? `${featuredAircraft.rangeKm.toLocaleString()} km` : '16,100 km'} • ${featuredAircraft.typicalSeats || '3-Class Cabin'}`
                  : 'Range: 16,100 km • 3-Class Seating • Air India & Global Carriers'}
              </p>
            </div>
          </Link>

          <div className="flex flex-col gap-4 lg:col-span-6">
            <Link
              href={`/${locale}/aviation/aircrafts`}
              className={`flex items-center justify-between rounded-2xl border p-4 transition ${
                isDark
                  ? 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                  : 'border-slate-200/90 bg-white shadow-xs hover:shadow-sm'
              }`}
            >
              <div>
                <h3 className="text-sm font-extrabold">
                  {secondaryAircraft
                    ? `${secondaryAircraft.manufacturer} ${secondaryAircraft.modelName}`
                    : 'Boeing 787-9 Dreamliner'}
                </h3>
                <p
                  className={`mt-1 text-xs ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {secondaryAircraft?.cabinHighlights ||
                    'Long-haul cabin specs, seat pitch & airline configurations'}
                </p>
              </div>
              <Plane className="h-6 w-6 shrink-0 text-indigo-500" />
            </Link>

            <Link
              href={`/${locale}/aviation/lounges`}
              className={`flex items-center justify-between rounded-2xl border p-4 transition ${
                isDark
                  ? 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                  : 'border-slate-200/90 bg-white shadow-xs hover:shadow-sm'
              }`}
            >
              <div>
                <h3 className="text-sm font-extrabold">
                  Airport Lounge &amp; Terminal Guides
                </h3>
                <p
                  className={`mt-1 text-xs ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  Check eligible domestic &amp; international credit cards by
                  terminal
                </p>
              </div>
              <MapPin className="h-6 w-6 shrink-0 text-amber-500" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div
          className={`rounded-2xl border p-5 ${
            isDark
              ? 'border-slate-800 bg-slate-900/80'
              : 'border-slate-200/90 bg-white shadow-xs'
          }`}
        >
          <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <h2 className="text-base font-extrabold">
                Attractions &amp; Deals
              </h2>
              <p
                className={`mt-1 text-xs ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Verified partner offers &amp; live ticket comparison across{' '}
                {attractions.length || 127} attractions
              </p>
              <Link
                href={`/${locale}/attractions`}
                className={`mt-2.5 inline-flex items-center gap-1 text-xs font-bold ${
                  isDark
                    ? 'text-sky-400 hover:text-sky-300'
                    : 'text-blue-600 hover:text-blue-700'
                }`}
              >
                <span>Explore {attractions.length || 127} Attractions</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-9">
              {trendingAttractions.map((item) => {
                const topDeal = item.partnerDeals[0];
                const topBank = item.bankOffers[0];
                const promo = topDeal?.couponCode || topBank?.promoCode || 'LIVE2026';
                const hasNumericPrice = typeof topDeal?.dealPrice === 'number';
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                      isDark
                        ? 'border-slate-800 bg-slate-950/70'
                        : 'border-slate-200/80 bg-slate-50/70'
                    }`}
                  >
                    <div>
                      <p className="line-clamp-1 text-xs font-extrabold">
                        {item.name}
                      </p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          isDark ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {item.city}
                        {hasNumericPrice
                          ? ` • From ${formatPrice(topDeal!.dealPrice!)}`
                          : topDeal?.partnerName
                          ? ` • ${topDeal.partnerName}`
                          : ''}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(promo)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                          isDark
                            ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-600'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {copiedCode === promo ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>{promo}</span>
                          </>
                        )}
                      </button>

                      <Link
                        href={`/${locale}/attractions/${item.slug}`}
                        className={`text-[11px] font-bold ${
                          isDark ? 'text-sky-400' : 'text-blue-600'
                        }`}
                      >
                        Compare →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-4 pb-12 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
              Live on X (@the_live_time)
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/10 px-2.5 py-0.5 text-[10px] font-bold text-orange-600 dark:text-orange-400">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
              LIVE UPDATE
            </span>
          </div>
          <a
            href="https://x.com/the_live_time"
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1 text-xs font-bold ${
              isDark
                ? 'text-sky-400 hover:text-sky-300'
                : 'text-blue-600 hover:text-blue-700'
            }`}
          >
            <span>Join the Conversation on X</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {X_LIVE_POSTS.map((post) => (
            <a
              key={post.id}
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                isDark
                  ? 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                  : 'border-slate-200/90 bg-white shadow-xs hover:shadow-md'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-[10px] font-black text-white ring-1 ring-white/15">
                      TLT
                    </span>
                    <div>
                      <p className="text-xs font-extrabold">{post.handle}</p>
                      <p
                        className={`text-[10px] ${
                          isDark ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {post.tag} • {post.time}
                      </p>
                    </div>
                  </div>
                  <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                </div>

                <p
                  className={`mt-3 text-xs leading-relaxed ${
                    isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {post.text}
                </p>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}