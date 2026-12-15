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
  CheckCircle2,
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
    coverImageUrl: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'brief-2',
    category: 'BANKING',
    title: "How RBI's New Mandates Reshape Credit Card Rewards",
    summary:
      'Billing cycle flexibility, network portability, and reward valuation rules cardholders should watch.',
    slug: '',
    readTimeMinutes: 4,
    coverImageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80',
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
    coverImageUrl: 'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'brief-5',
    category: 'MILES GUIDE',
    title: 'The Ultimate Credit Card Combo for Free Air Travel',
    summary:
      'Pairing milestone travel cards with accelerated online cashback cards for maximum transfer value.',
    slug: '',
    readTimeMinutes: 7,
    coverImageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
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

const R2_CARD_BASE = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  'https://pub-2cc7e62dac4e483f99ea3ee1009b49a7.r2.dev'
).replace(/\/+$/, '');

function resolveCardArtworkUrl(card?: { slug?: string; imageUrl?: string | null } | null): string | null {
  const direct = card?.imageUrl?.trim();
  if (direct) return direct;
  const slug = card?.slug?.trim();
  if (slug && R2_CARD_BASE) return `${R2_CARD_BASE}/cards/${slug}.png`;
  return null;
}

function SpotlightCardArtwork({
  card,
  className = 'mx-auto max-h-44 w-full object-contain transition duration-300 group-hover:scale-[1.02]',
  frameClassName = 'flex min-h-40 w-full items-center justify-center rounded-xl p-2',
  fallbackTitle,
  fallbackSubtitle,
}: {
  card?: {
    name?: string;
    slug?: string;
    imageUrl?: string | null;
    issuerBank?: string;
    cardNetwork?: string;
    bestUsedFor?: string;
  } | null;
  className?: string;
  frameClassName?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}) {
  const [failed, setFailed] = useState(false);
  const url = resolveCardArtworkUrl(card);

  if (url && !failed) {
    return (
      <div className={frameClassName}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={card?.name || fallbackTitle || 'Featured Credit Card'}
          loading="eager"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={className}
        />
      </div>
    );
  }

  return (
    <div className="flex h-40 flex-col justify-between rounded-xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800 p-4 text-white shadow-md ring-1 ring-white/15">
      <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-slate-300 uppercase">
        <span>{card?.issuerBank || 'HDFC Bank'}</span>
        <span>{card?.cardNetwork || 'Visa'}</span>
      </div>
      <div className="h-6 w-9 rounded bg-gradient-to-tr from-amber-300 to-yellow-100 opacity-90" />
      <div>
        <p className="text-sm font-extrabold">
          {card?.name || fallbackTitle || 'HDFC Regalia Gold Credit Card'}
        </p>
        <p className="text-[11px] text-slate-300">
          {card?.bestUsedFor || fallbackSubtitle || 'Travel, Lounges & Lifestyle'}
        </p>
      </div>
    </div>
  );
}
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
        document.documentElement.classList.toggle('dark', saved === 'dark');
      }
    } catch {
      // ignore storage access issues
    }
    const onThemeEvent = (e: Event) => {
      const detail = (e as CustomEvent<'light' | 'dark'>).detail;
      if (detail === 'dark' || detail === 'light') {
        setTheme(detail);
      }
    };
    window.addEventListener('tlt:theme-change', onThemeEvent);
    return () => window.removeEventListener('tlt:theme-change', onThemeEvent);
  }, []);

  const toggleTheme = (next: 'light' | 'dark') => {
    setTheme(next);
    if (typeof document !== 'undefined') document.documentElement.classList.toggle('dark', next === 'dark');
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

  const heroCard = useMemo(() => {
    const flagged = creditCards.find((c) => Boolean(c.isHeroFeatured));
    return flagged ?? featuredCards[0] ?? null;
  }, [creditCards, featuredCards]);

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
        coverImageUrl: a.coverImageUrl || [
          'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1540339832862-474599807836?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
        ][articles.indexOf(a) % 5],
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
        isDark ? 'bg-[#090D16] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >


      <section
        className={`relative overflow-hidden border-b ${
          isDark
            ? 'border-white/10 bg-[#090D16]'
            : 'border-[#E2E8F0] bg-[#F8FAFC]'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-[440px] w-[440px] rounded-full blur-3xl"
          style={{
            background: isDark
              ? 'radial-gradient(circle, rgba(30,41,59,0.8) 0%, rgba(9,13,22,0) 72%)'
              : 'radial-gradient(circle, rgba(239,246,255,1) 0%, rgba(248,250,252,0) 72%)',
          }}
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-14">
          {/* Left Column: Option A Analytical Positioning (No Search Dropdowns) */}
          <div className="lg:col-span-7">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-bold tracking-wider uppercase ${
                isDark
                  ? 'border-sky-400/25 bg-[#111827] text-[#60A5FA]'
                  : 'border-blue-200 bg-white text-[#1D4ED8]'
              }`}
            >
              INDIA&apos;S CREDIT CARD, LOUNGE &amp; AVIATION INTELLIGENCE
            </span>

            <h1
              className={`mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl lg:leading-[1.12] ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              Decode Rewards.{' '}
              <span className={isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'}>
                Elevate Every Mile.
              </span>
            </h1>

            <p
              className={`mt-4 max-w-2xl text-sm leading-relaxed sm:text-base ${
                isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
              }`}
            >
              Unbiased reward rate math, verified Indian airport lounge access
              rules, and deep-dive commercial fleet guides?built for smarter
              spenders and frequent flyers.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={`/${locale}/credit-cards`}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-bold text-white shadow-sm transition sm:text-sm ${
                  isDark
                    ? 'bg-[#3B82F6] hover:bg-[#2563EB]'
                    : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                }`}
              >
                <span>Explore 250+ Credit Cards</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href={`/${locale}/aviation/lounges`}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition sm:text-sm ${
                  isDark
                    ? 'border-white/15 bg-[#111827] text-[#F8FAFC] hover:border-white/25'
                    : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50'
                }`}
              >
                <span>Check Lounge Access</span>
              </Link>
            </div>

            <div
              className={`mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold ${
                isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'}`}
                />
                <span>Real Reward Math</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'}`}
                />
                <span>Verified Lounge Rules</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'}`}
                />
                <span>Fleet &amp; Seat Guides</span>
              </span>
            </div>
          </div>

          {/* Right Column: Trending card Spotlight */}
          <div className="lg:col-span-5">
            <style jsx>{`
              @keyframes tltWaveRing {
                0% {
                  transform: scale(0.985);
                  opacity: 0.65;
                }
                50% {
                  transform: scale(1.02);
                  opacity: 0.25;
                }
                100% {
                  transform: scale(1.045);
                  opacity: 0;
                }
              }
              @keyframes tltWaveSweep {
                0% {
                  transform: translateX(-120%) skewX(-18deg);
                }
                100% {
                  transform: translateX(220%) skewX(-18deg);
                }
              }
              .tlt-wave-pulse {
                animation: tltWaveRing 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
              }
              .tlt-wave-pulse-delayed {
                animation: tltWaveRing 2.8s cubic-bezier(0.22, 1, 0.36, 1) 1.4s infinite;
              }
              .tlt-wave-sweep {
                animation: tltWaveSweep 3.6s ease-in-out infinite;
              }
            `}</style>

            <div className="relative">
              {/* Continuous outward wave ripples */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -inset-1.5 rounded-[28px] border-2 tlt-wave-pulse ${
                  isDark ? 'border-sky-400/45' : 'border-blue-500/35'
                }`}
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -inset-2.5 rounded-[32px] border tlt-wave-pulse-delayed ${
                  isDark ? 'border-amber-300/35' : 'border-indigo-400/30'
                }`}
              />

              <div
                className={`group relative overflow-hidden rounded-3xl border p-5 transition duration-300 sm:p-6 ${
                  isDark
                    ? 'border-sky-400/30 bg-[#111827] shadow-2xl shadow-sky-950/60'
                    : 'border-blue-200/90 bg-white shadow-xl shadow-blue-500/10'
                }`}
              >
                {/* Continuous moving wave sheen across the spotlight card */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 tlt-wave-sweep ${
                    isDark
                      ? 'bg-gradient-to-r from-transparent via-sky-400/12 to-transparent'
                      : 'bg-gradient-to-r from-transparent via-blue-400/15 to-transparent'
                  }`}
                />

                <div className="relative flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold tracking-wider uppercase ${
                      isDark
                        ? 'bg-amber-400/15 text-amber-300 ring-1 ring-amber-300/25'
                        : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                    }`}
                  >
                    <span>★</span>
                    <span>{heroCard?.heroBadge || "EDITOR'S PICK"}</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                      isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                    }`}
                  >
                    <span className="h-2 w-2 animate-ping rounded-full bg-blue-500" />
                    <span>Trending card</span>
                  </span>
                </div>

                {/* Card Artwork Pedestal */}
                <div
                  className={`relative mt-4 overflow-hidden rounded-2xl p-3.5 transition duration-300 group-hover:-translate-y-0.5 ${
                    isDark
                      ? 'bg-[#090D16]/85 ring-1 ring-sky-400/20'
                      : 'bg-[#F1F5F9] ring-1 ring-blue-200/80'
                  }`}
                >
                  <SpotlightCardArtwork
                    card={heroCard}
                    frameClassName="flex h-44 w-full items-center justify-center rounded-xl p-1.5"
                    className="max-h-full max-w-full rounded-xl object-contain shadow-md transition duration-300 group-hover:scale-[1.02]"
                  />
                </div>

                <div className="relative mt-4">
                  <h2
                    className={`text-base font-extrabold ${
                      isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                    }`}
                  >
                    {heroCard?.name || 'HDFC Regalia Gold Credit Card'}
                  </h2>
                  <p
                    className={`mt-0.5 text-xs ${
                      isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                    }`}
                  >
                    {heroCard?.issuerBank || 'HDFC Bank'} •{' '}
                    {heroCard?.cardCategory || 'Travel & Lifestyle'}
                  </p>
                </div>

                {/* 3 Micro-Pillars */}
                <div className="relative mt-3.5 grid grid-cols-3 gap-2 text-center">
                  {[
                    heroCard?.acceleratedEarnLabel || heroCard?.baseEarnLabel || '4X-5X Reward Rate',
                    heroCard?.complimentaryBenefits?.[0] || '12 Complimentary Lounges',
                    heroCard
                      ? heroCard.isLifetimeFree
                        ? 'Lifetime Free'
                        : `₹${Number(heroCard.annualFee || 0).toLocaleString('en-IN')} Annual Fee`
                      : '₹2,500 Annual Fee',
                  ].map((pillar, i) => (
                    <div
                      key={i}
                      className={`rounded-xl border px-2 py-2 text-[11px] font-bold leading-tight ${
                        isDark
                          ? 'border-white/10 bg-[#090D16]/70 text-[#F8FAFC]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]'
                      }`}
                    >
                      <span className="line-clamp-2">{pillar}</span>
                    </div>
                  ))}
                </div>

                {/* Action Row */}
                <div className="relative mt-4 flex flex-col gap-2">
                  {(heroCard?.affiliateUrl || heroCard?.officialUrl) ? (
                    <a
                      href={(heroCard.affiliateUrl || heroCard.officialUrl)!}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition ${
                        isDark
                          ? 'bg-[#3B82F6] hover:bg-[#2563EB]'
                          : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                      }`}
                    >
                      <span>Apply Now</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <Link
                      href={heroCard ? `/${locale}/credit-cards/${heroCard.slug}` : `/${locale}/credit-cards`}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition ${
                        isDark
                          ? 'bg-[#3B82F6] hover:bg-[#2563EB]'
                          : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                      }`}
                    >
                      <span>Apply Now</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}

                  {heroCard && (
                    <Link
                      href={`/${locale}/credit-cards/${heroCard.slug}`}
                      className={`text-center text-xs font-bold transition hover:underline ${
                        isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'
                      }`}
                    >
                      View Full Breakdown
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div
          className={`grid grid-cols-1 gap-3 rounded-2xl border p-3 sm:grid-cols-2 lg:grid-cols-4 ${
            isDark
              ? 'border-white/10 bg-[#111827]'
              : 'border-[#E2E8F0] bg-white shadow-xs'
          }`}
        >
          <Link
            href={`/${locale}/credit-cards`}
            className={`flex items-start gap-3 rounded-xl p-3 transition ${
              isDark ? 'hover:bg-slate-800/80' : 'hover:bg-slate-50'
            }`}
          >
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-[#1D4ED8]">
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
                ? 'text-[#60A5FA] hover:text-sky-300'
                : 'text-[#1D4ED8] hover:text-blue-700'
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
                ? 'border-white/10 bg-[#111827]'
                : 'border-[#E2E8F0] bg-white shadow-xs'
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
                  ? 'border-white/10 bg-[#111827] hover:border-slate-700'
                  : 'border-[#E2E8F0] bg-white shadow-xs hover:shadow-md'
              }`}
            >
              <div>
                <div className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-xl bg-slate-100/90 p-2 dark:bg-slate-900/70">
                  <SpotlightCardArtwork
                    card={card}
                    frameClassName="flex h-full w-full items-center justify-center"
                    className="max-h-full max-w-full rounded-lg object-contain transition duration-300 hover:scale-[1.02]"
                  />
                </div>

                <h3 className="mt-3 text-sm font-extrabold">{card.name}</h3>
                <p
                  className={`mt-1 line-clamp-1 text-xs ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                  title={(card.shortDescription || card.bestUsedFor || card.baseEarnLabel || '').replace(/&amp;/gi, '&')}
                >
                  {(card.shortDescription || card.bestUsedFor || card.baseEarnLabel || '').replace(/&amp;/gi, '&')}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200/60 pt-3 dark:border-white/10">
                <Link
                  href={`/${locale}/credit-cards/${card.slug}`}
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    isDark
                      ? 'text-[#60A5FA] hover:text-sky-300'
                      : 'text-[#1D4ED8] hover:text-blue-700'
                  }`}
                >
                  <span>Apply / Details</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {card.isLifetimeFree || Number(card.annualFee || 0) === 0 ? (
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      isDark
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    Lifetime Free
                  </span>
                ) : (
                  <span
                    className={`text-[11px] font-bold ${
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    ₹{Number(card.annualFee).toLocaleString('en-IN')} + GST
                  </span>
                )}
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
                ? 'text-[#60A5FA] hover:text-sky-300'
                : 'text-[#1D4ED8] hover:text-blue-700'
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
                ? 'border-white/10 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950'
                : 'border-[#E2E8F0] bg-gradient-to-br from-sky-100 via-white to-blue-50 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-blue-600/15 px-3 py-1 text-[10px] font-bold tracking-wider text-[#1D4ED8] uppercase dark:text-sky-300">
                Widebody Flagship
              </span>
              <Plane className="h-8 w-8 text-[#1D4ED8]/80 transition group-hover:translate-x-1 dark:text-[#60A5FA]" />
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
                  ? 'border-white/10 bg-[#111827] hover:border-slate-700'
                  : 'border-[#E2E8F0] bg-white shadow-xs hover:shadow-sm'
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
                  ? 'border-white/10 bg-[#111827] hover:border-slate-700'
                  : 'border-[#E2E8F0] bg-white shadow-xs hover:shadow-sm'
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
              ? 'border-white/10 bg-[#111827]'
              : 'border-[#E2E8F0] bg-white shadow-xs'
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
                    ? 'text-[#60A5FA] hover:text-sky-300'
                    : 'text-[#1D4ED8] hover:text-blue-700'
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
                        ? 'border-white/10 bg-slate-950/70'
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
                          isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'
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
                ? 'text-[#60A5FA] hover:text-sky-300'
                : 'text-[#1D4ED8] hover:text-blue-700'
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
                  ? 'border-white/10 bg-[#111827] hover:border-slate-700'
                  : 'border-[#E2E8F0] bg-white shadow-xs hover:shadow-md'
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