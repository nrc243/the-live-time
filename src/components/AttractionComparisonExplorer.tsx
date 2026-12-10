'use client';

import Link from 'next/link';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useCurrency } from '@/lib/currency';
import { AdBanner } from './AdBanner';
import { PartnerLogo } from './PartnerLogo';
import {
  ArrowRight,
  CalendarClock,
  Check,
  Copy,
  Flame,
  MapPin,
  Star,
  Tag,
  TrendingUp,
  MousePointerClick,
} from 'lucide-react';

export interface PartnerDealItem {
  id: string;
  offerId: string;
  partnerName: string;
  partnerSlug: string;
  isViatorBenchmark?: boolean;
  isManualOverride?: boolean;
  ticketTierName: string;
  dealPrice: number | null;
  originalPrice?: number | null;
  currency: string;
  couponCode?: string | null;
  dealSummary?: string | null;
  firstSeenAt: string;
  lastVerifiedAt?: string | null;
  expiresAt?: string | null;
  clickCount: number;
}

export interface BankOfferItem {
  id: string;
  partnerSlug: string;
  bankOrNetwork: string;
  offerHeadline: string;
  promoCode?: string | null;
  minSpendNote?: string | null;
  firstSeenAt: string;
}

export interface AttractionCardItem {
  id: string;
  name: string;
  slug: string;
  attractionType: string;
  city: string;
  country: string;
  description?: string | null;
  rating?: string | null;
  ticketRequirements: string[];
  partnerDeals: PartnerDealItem[];
  bankOffers: BankOfferItem[];
}

interface ParsedCouponTicket {
  key: string;
  offerId: string;
  providerName: string;
  providerSlug: string;
  code: string;
  discountLabel: string;
  discountScore: number;
  estimatedPriceInBase: number | null;
  baseCurrency: string;
  conditionNote: string | null;
  expiryLabel: string | null;
  redirectHref: string;
}

const CATEGORY_IDS = [
  'all',
  'theme_park',
  'landmark',
  'museum',
  'nature_mountain',
  'tour',
  'show',
  'pass_transport',
] as const;

const INDIAN_BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'SBI Card',
  'Axis Bank',
  'American Express',
  'IDFC FIRST',
  'AU Bank',
  'IndusInd',
  'RuPay',
];

const USD_DIVISORS: Record<string, number> = {
  USD: 1,
  INR: 93.0,
  EUR: 0.94,
  GBP: 0.79,
  SGD: 1.35,
  AED: 3.67,
  JPY: 155,
  VND: 25450,
  THB: 34.5,
  MYR: 4.45,
};

const INFEED_AD_SLOTS = [
  process.env.NEXT_PUBLIC_ADSENSE_SLOT_INFEED_1 || '8408951865',
  process.env.NEXT_PUBLIC_ADSENSE_SLOT_INFEED_2,
  process.env.NEXT_PUBLIC_ADSENSE_SLOT_INFEED_3,
].filter((slot): slot is string => Boolean(slot));

function decodeText(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/\u00e2\u20ac\u00a2/g, '\u2022')
    .replace(/\u00e2\u20ac\u201c/g, '\u2013')
    .replace(/\u00e2\u20ac\u201d/g, '\u2014')
    .replace(/\u00e2\u201a\u00b9/g, '\u20b9')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&ndash;/gi, '\u2013')
    .replace(/&mdash;/gi, '\u2014')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+-\s+/g, ' \u2022 ')
    .trim();
}

function buildCouponTickets(
  attraction: AttractionCardItem,
  benchmarkPrice: number | null,
  benchmarkCurrency: string,
  locale: string
): ParsedCouponTicket[] {
  const tickets: ParsedCouponTicket[] = [];
  const seenCodes = new Set<string>();

  const dealByPartnerSlug = new Map<string, PartnerDealItem>();
  for (const d of attraction.partnerDeals) {
    if (!dealByPartnerSlug.has(d.partnerSlug)) {
      dealByPartnerSlug.set(d.partnerSlug, d);
    }
  }
  const fallbackDeal = attraction.partnerDeals[0] ?? null;

  const parseDiscountFromText = (text: string) => {
    const pctMatch = text.match(/(\d{1,2}(?:\.\d+)?)\s*%/);
    if (pctMatch) {
      const pct = Number(pctMatch[1]);
      const est =
        typeof benchmarkPrice === 'number' && benchmarkPrice > 0
          ? Math.max(0, Number((benchmarkPrice * (1 - pct / 100)).toFixed(2)))
          : null;
      const savings =
        typeof benchmarkPrice === 'number' && benchmarkPrice > 0 && est !== null
          ? benchmarkPrice - est
          : pct;
      return {
        discountLabel: `${pct}% OFF`,
        discountScore: savings,
        estimatedPriceInBase: est,
      };
    }

    const flatMatch = text.match(
      /(?:flat|save|off)?\s*(?:₹|rs\.?|inr|\$|usd|eur|€|gbp|£|sgd|aed)?\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:off|flat)?/i
    );
    if (flatMatch) {
      const flatVal = Number(flatMatch[1].replace(/,/g, ''));
      if (Number.isFinite(flatVal) && flatVal > 0 && flatVal < 500000) {
        const est =
          typeof benchmarkPrice === 'number' && benchmarkPrice > 0
            ? Math.max(0, Number((benchmarkPrice - flatVal).toFixed(2)))
            : null;
        return {
          discountLabel: `FLAT ${flatVal.toLocaleString('en-IN')} OFF`,
          discountScore: flatVal,
          estimatedPriceInBase: est,
        };
      }
    }

    return {
      discountLabel: 'PROMO CODE',
      discountScore: 0,
      estimatedPriceInBase: benchmarkPrice,
    };
  };

  for (const deal of attraction.partnerDeals) {
    if (!deal.couponCode) continue;
    const code = deal.couponCode.trim().toUpperCase();
    const key = `${deal.partnerSlug}:${code}`;
    if (seenCodes.has(key)) continue;
    seenCodes.add(key);

    const summaryText = decodeText(deal.dealSummary || deal.ticketTierName);
    const parsed = parseDiscountFromText(summaryText);
    const minMatch = summaryText.match(
      /(?:min(?:imum)?\s*(?:spend|order|booking|cart)[^.;,\n]*)/i
    );

    tickets.push({
      key,
      offerId: deal.offerId,
      providerName: deal.partnerName,
      providerSlug: deal.partnerSlug,
      code,
      discountLabel: parsed.discountLabel,
      discountScore: parsed.discountScore,
      estimatedPriceInBase: parsed.estimatedPriceInBase,
      baseCurrency: benchmarkCurrency,
      conditionNote: minMatch ? minMatch[0].trim() : null,
      expiryLabel: deal.expiresAt
        ? new Date(deal.expiresAt).toLocaleDateString(locale, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : null,
      redirectHref: `/go/${deal.offerId}?attraction=${encodeURIComponent(attraction.slug)}`,
    });
  }

  for (const bo of attraction.bankOffers) {
    if (!bo.promoCode) continue;
    const code = bo.promoCode.trim().toUpperCase();
    const key = `${bo.partnerSlug}:${code}`;
    if (seenCodes.has(key)) continue;
    seenCodes.add(key);

    const targetDeal =
      dealByPartnerSlug.get(bo.partnerSlug) ?? fallbackDeal;
    if (!targetDeal) continue;

    const headlineText = decodeText(bo.offerHeadline);
    const parsed = parseDiscountFromText(headlineText);
    const condition =
      decodeText(bo.minSpendNote) ||
      headlineText.match(
        /(?:min(?:imum)?\s*(?:spend|order|booking)[^.;,\n]*)/i
      )?.[0] ||
      null;

    tickets.push({
      key,
      offerId: targetDeal.offerId,
      providerName: `${targetDeal.partnerName} (${bo.bankOrNetwork})`,
      providerSlug: bo.partnerSlug,
      code,
      discountLabel: parsed.discountLabel,
      discountScore: parsed.discountScore,
      estimatedPriceInBase: parsed.estimatedPriceInBase,
      baseCurrency: benchmarkCurrency,
      conditionNote: condition,
      expiryLabel: null,
      redirectHref: `/go/${targetDeal.offerId}?attraction=${encodeURIComponent(attraction.slug)}`,
    });
  }

  return tickets.sort((a, b) => b.discountScore - a.discountScore);
}

export function AttractionComparisonExplorer({
  items,
  featuredBankOffers = [],
  lastSyncedAt,
  activeOfferCount,
  externalCity,
  onCityChange,
  externalCategory,
  onCategoryChange,
}: {
  items: AttractionCardItem[];
  featuredBankOffers?: Array<BankOfferItem & { partnerName: string }>;
  lastSyncedAt: string;
  activeOfferCount?: number;
  externalCity?: string;
  onCityChange?: (city: string) => void;
  externalCategory?: string;
  onCategoryChange?: (category: string) => void;
}) {
  const t = useTranslations('Explorer');
  const tCat = useTranslations('Categories');
  const locale = useLocale();
  const { currency, formatPrice } = useCurrency();
  const [internalCity, setInternalCity] = useState<string>('all');
  const selectedCity = externalCity ?? internalCity;
  const setSelectedCity = (city: string) => {
    setInternalCity(city);
    onCityChange?.(city);
  };
  const [localClicks, setLocalClicks] = useState<Record<string, number>>({});
  const getPartnerClicks = (deal: PartnerDealItem) =>
    (deal.clickCount ?? 0) + (localClicks[deal.offerId] ?? 0);

  const handlePartnerClick = (offerId: string) => {
    setLocalClicks((prev) => ({
      ...prev,
      [offerId]: (prev[offerId] ?? 0) + 1,
    }));
  };

  const totalCompareGoClicks = useMemo(() => {
    const baseByOffer = new Map<string, number>();
    for (const item of items) {
      for (const deal of item.partnerDeals) {
        if (!baseByOffer.has(deal.offerId)) {
          baseByOffer.set(deal.offerId, Number(deal.clickCount ?? 0));
        }
      }
    }
    let total = 0;
    for (const count of baseByOffer.values()) {
      total += count;
    }
    for (const extra of Object.values(localClicks)) {
      total += extra;
    }
    return total;
  }, [items, localClicks]);

  const [internalCategory, setInternalCategory] = useState<string>('all');
  const selectedCategory = externalCategory ?? internalCategory;
  const setSelectedCategory = (cat: string) => {
    setInternalCategory(cat);
    onCategoryChange?.(cat);
  };
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBanks, setSelectedBanks] = useState<string[]>([]);
  const [onlyWithPromo, setOnlyWithPromo] = useState(false);
  const [onlyNewToday, setOnlyNewToday] = useState(false);
  const [onlyExpiringSoon, setOnlyExpiringSoon] = useState(false);
  const [freeCancellationOnly, setFreeCancellationOnly] = useState(false);
  const [instantVoucherOnly, setInstantVoucherOnly] = useState(false);
  const [sortBy, setSortBy] = useState<
    'recommended' | 'lowest_price' | 'newest' | 'top_rated'
  >('recommended');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() =>
    new Date(lastSyncedAt).getTime()
  );

  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const validItems = useMemo(() => {
    return items
      .map((item) => ({
        ...item,
        partnerDeals: item.partnerDeals.filter(
          (d) => !d.expiresAt || new Date(d.expiresAt).getTime() > nowMs
        ),
      }))
      .filter((item) => item.partnerDeals.length > 0);
  }, [items, nowMs]);

  const cities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of validItems) {
      counts.set(item.city, (counts.get(item.city) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [validItems]);

  const filteredItems = useMemo(() => {
    const oneDayMs = 24 * 60 * 60 * 1000;
    const twoDaysMs = 48 * 60 * 60 * 1000;

    return validItems
      .filter((item) => {
        if (selectedCity !== 'all' && item.city !== selectedCity) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          const hay = `${item.name} ${item.city} ${item.country} ${item.description || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (
          selectedCategory !== 'all' &&
          item.attractionType !== selectedCategory
        ) {
          return false;
        }

        if (onlyWithPromo) {
          const hasPromo =
            item.partnerDeals.some((d) => Boolean(d.couponCode)) ||
            item.bankOffers.length > 0;
          if (!hasPromo) return false;
        }

        if (onlyNewToday) {
          const hasFresh = item.partnerDeals.some(
            (d) => nowMs - new Date(d.firstSeenAt).getTime() < oneDayMs
          );
          if (!hasFresh) return false;
        }

        if (onlyExpiringSoon) {
          const hasExpiring = item.partnerDeals.some(
            (d) =>
              d.expiresAt &&
              new Date(d.expiresAt).getTime() - nowMs < twoDaysMs
          );
          if (!hasExpiring) return false;
        }

        if (selectedBanks.length > 0) {
          const matchesBank = item.bankOffers.some((b) =>
            selectedBanks.some((sb) =>
              b.bankOrNetwork.toLowerCase().includes(sb.toLowerCase())
            )
          );
          if (!matchesBank) return false;
        }

        const reqBlob =
          `${item.ticketRequirements.join(' ')} ${item.partnerDeals.map((d) => d.dealSummary || '').join(' ')}`.toLowerCase();
        if (freeCancellationOnly && !reqBlob.includes('free cancellation')) {
          return false;
        }
        if (instantVoucherOnly && !reqBlob.includes('instant')) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const minA = Math.min(
          ...a.partnerDeals.map((d) => d.dealPrice ?? Number.POSITIVE_INFINITY)
        );
        const minB = Math.min(
          ...b.partnerDeals.map((d) => d.dealPrice ?? Number.POSITIVE_INFINITY)
        );

        if (sortBy === 'lowest_price') {
          if (minA === minB) return 0;
          return minA - minB;
        }
        if (sortBy === 'top_rated') {
          return Number(b.rating || 0) - Number(a.rating || 0);
        }
        if (sortBy === 'newest') {
          const latestA = Math.max(
            ...a.partnerDeals.map((d) => new Date(d.firstSeenAt).getTime())
          );
          const latestB = Math.max(
            ...b.partnerDeals.map((d) => new Date(d.firstSeenAt).getTime())
          );
          return latestB - latestA;
        }
        const clicksA = a.partnerDeals.reduce(
          (sum, d) => sum + Number(d.clickCount || 0),
          0
        );
        const clicksB = b.partnerDeals.reduce(
          (sum, d) => sum + Number(d.clickCount || 0),
          0
        );

        if (clicksB !== clicksA) {
          return clicksB - clicksA;
        }

        const scoreA =
          a.partnerDeals.length * 10 +
          a.bankOffers.length * 5 +
          Number(a.rating || 0);
        const scoreB =
          b.partnerDeals.length * 10 +
          b.bankOffers.length * 5 +
          Number(b.rating || 0);
        return scoreB - scoreA;
      });
  }, [
    validItems,
    selectedCity,
    selectedCategory,
    searchQuery,
    selectedBanks,
    onlyWithPromo,
    onlyNewToday,
    onlyExpiringSoon,
    freeCancellationOnly,
    instantVoucherOnly,
    sortBy,
    nowMs,
  ]);

  const toggleBank = (bank: string) => {
    setSelectedBanks((prev) =>
      prev.includes(bank) ? prev.filter((b) => b !== bank) : [...prev, bank]
    );
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const formattedTime = new Date(lastSyncedAt).toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      id="compare-feed" className="mx-auto max-w-7xl scroll-mt-0 overflow-x-hidden px-4 pt-0 pb-6 sm:px-6 lg:px-8"
    >

      {/* 3. Responsive Layout: Attractions first on mobile; Left Filter Sidebar on desktop */}
      <div className="grid grid-cols-1 gap-4 pt-2 lg:grid-cols-12">
        <aside className="order-2 min-w-0 space-y-4 lg:order-1 lg:col-span-3">
          <details className="group rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#0d1528] lg:open" open>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-t-2xl px-4 py-3 text-sm font-bold text-slate-900 select-none transition hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800/70 [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2">
                <span>{t('quickFilters')}</span>
                {(selectedBanks.length > 0 ||
                  selectedCity !== 'all' ||
                  selectedCategory !== 'all' ||
                  searchQuery.trim().length > 0 ||
                  onlyWithPromo ||
                  onlyNewToday ||
                  onlyExpiringSoon ||
                  freeCancellationOnly ||
                  instantVoucherOnly) && (
                  <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-[11px] font-bold text-orange-700 dark:bg-orange-400/20 dark:text-orange-300">
                    Active
                  </span>
                )}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span className="group-open:hidden">Show</span>
                <span className="hidden group-open:inline">Hide</span>
                <svg
                  className="h-4 w-4 text-slate-500 transition-transform duration-200 group-open:rotate-180 dark:text-slate-300"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
            </summary>

            <div className="space-y-4 border-t border-slate-100 p-4 pt-3 dark:border-slate-800">
              {/* Total Count & Sort */}
              <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  {selectedCategory !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('all')}
                      className="text-[11px] font-semibold text-orange-600 hover:underline"
                    >
                      {tCat('all')}
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="shrink-0 text-slate-500">{t('sortBy')}</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                  >
                    <option value="recommended">{t('sortRecommended')}</option>
                    <option value="lowest_price">{t('sortLowestPrice')}</option>
                    <option value="newest">{t('sortNewest')}</option>
                    <option value="top_rated">{t('sortTopRated')}</option>
                  </select>
                </div>
              </div>

              {/* Search Input */}
              <div>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search attraction or city..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:outline-none"
                />
              </div>

              {/* All Destinations Filter */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Destinations
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCity('all')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      selectedCity === 'all'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t('allDestinations', { count: validItems.length })}
                  </button>
                  {cities.map(([city, count]) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setSelectedCity(city)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        selectedCity === city
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {city} ({count})
                    </button>
                  ))}
                </div>
              </div>

              <hr className="border-slate-100" />

              <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {t('quickFilters')}
              </h2>
              {(selectedBanks.length > 0 ||
                onlyWithPromo ||
                onlyNewToday ||
                onlyExpiringSoon ||
                freeCancellationOnly ||
                instantVoucherOnly) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBanks([]);
                    setOnlyWithPromo(false);
                    setOnlyNewToday(false);
                    setOnlyExpiringSoon(false);
                    setFreeCancellationOnly(false);
                    setInstantVoucherOnly(false);
                    setSearchQuery('');
                    setSelectedCity('all');
                    setSelectedCategory('all');
                  }}
                  className="text-xs font-semibold text-orange-600 hover:underline"
                >
                  {t('reset')}
                </button>
              )}
            </div>
            <div className="space-y-2.5 text-xs text-slate-700">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={onlyWithPromo}
                  onChange={(e) => setOnlyWithPromo(e.target.checked)}
                  className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                />
                <span>{t('filterPromoAvailable')}</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={onlyNewToday}
                  onChange={(e) => setOnlyNewToday(e.target.checked)}
                  className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                />
                <span>{t('filterSpotted24h')}</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={onlyExpiringSoon}
                  onChange={(e) => setOnlyExpiringSoon(e.target.checked)}
                  className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                />
                <span>{t('filterEnding48h')}</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={freeCancellationOnly}
                  onChange={(e) => setFreeCancellationOnly(e.target.checked)}
                  className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                />
                <span>{t('filterFreeCancellation')}</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={instantVoucherOnly}
                  onChange={(e) => setInstantVoucherOnly(e.target.checked)}
                  className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                />
                <span>{t('filterInstantTicket')}</span>
              </label>
            </div>

            <hr className="my-4 border-slate-100" />

            <h3 className="mb-2.5 text-sm font-bold text-slate-900">
              {t('stackableBankCard')}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {INDIAN_BANKS.map((bank) => {
                const active = selectedBanks.includes(bank);
                return (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => toggleBank(bank)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {bank}
                  </button>
                );
              })}
            </div>
          </div>
          </details>

          {/* Live Trending Bank & Card Offers (Left Sidebar) */}
          {featuredBankOffers.length > 0 && (
            <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#0d1528]">
              <div className="mb-3 flex items-center justify-between">
                <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                  {t('liveBankOffers')}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {featuredBankOffers.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {featuredBankOffers.map((bo) => (
                  <div
                    key={bo.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs transition hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <PartnerLogo
                          slug={bo.partnerSlug}
                          name={bo.partnerName}
                          size="sm"
                        />
                        <span className="truncate font-bold text-slate-900 dark:text-white">
                          {bo.partnerName}
                        </span>
                      </div>
                      {bo.promoCode && (
                        <button
                          type="button"
                          onClick={() => handleCopy(bo.promoCode!)}
                          className="shrink-0 rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700 ring-1 ring-inset ring-blue-600/20 hover:bg-blue-100 dark:bg-blue-950 dark:text-sky-300 dark:ring-blue-500/30"
                        >
                          {copiedCode === bo.promoCode ? t('copied') : bo.promoCode}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 leading-snug text-slate-600 dark:text-slate-300">
                      {decodeText(bo.offerHeadline)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <AdBanner
            slotId={process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR || '5857297371'}
            instanceId="sidebar"
            format="auto"
          />
        </aside>

        {/* Right / Mobile-First Comparison Cards Column */}
        <section className="order-1 min-w-0 space-y-4 lg:order-2 lg:col-span-9">

          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-800">
                {t('emptyTitle')}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {t('emptySubtitle')}
              </p>
            </div>
          ) : (
            filteredItems.map((attraction, index) => {
              const sortedDeals = [...attraction.partnerDeals].sort(
                (a, b) =>
                  (a.dealPrice ?? Number.POSITIVE_INFINITY) -
                  (b.dealPrice ?? Number.POSITIVE_INFINITY)
              );

              const viatorOrBestDeal =
                sortedDeals.find(
                  (d) =>
                    d.isViatorBenchmark &&
                    typeof d.dealPrice === 'number' &&
                    d.dealPrice > 0
                ) ??
                sortedDeals.find(
                  (d) => typeof d.dealPrice === 'number' && d.dealPrice > 0
                ) ??
                null;

              const benchmarkPrice = viatorOrBestDeal?.dealPrice ?? null;
              const benchmarkCurrency = (
                viatorOrBestDeal?.currency || 'USD'
              ).toUpperCase();
              const rawUsdBenchmark =
                typeof benchmarkPrice === 'number' && benchmarkPrice > 0
                  ? benchmarkPrice / (USD_DIVISORS[benchmarkCurrency] ?? 1)
                  : null;
              const isOverridden = Boolean(viatorOrBestDeal?.isManualOverride);
              const showViatorCaption =
                Boolean(viatorOrBestDeal?.isViatorBenchmark) && !isOverridden;

              const totalClicks = sortedDeals.reduce(
                (sum, d) => sum + (d.clickCount || 0),
                0
              );
              const totalAttractionClicks = attraction.partnerDeals.reduce(
                (sum, deal) => sum + getPartnerClicks(deal),
                0
              );

              const couponTickets = buildCouponTickets(
                attraction,
                benchmarkPrice,
                benchmarkCurrency,
                locale
              );

              const updatedIso =
                viatorOrBestDeal?.lastVerifiedAt ||
                sortedDeals[0]?.lastVerifiedAt ||
                sortedDeals[0]?.firstSeenAt ||
                lastSyncedAt;
              const updatedAtLabel = new Date(updatedIso).toLocaleDateString(
                locale,
                {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                }
              );

              const primaryRedirectDeal =
                viatorOrBestDeal ?? sortedDeals[0] ?? null;

              const isIndiaAttraction =
                attraction.country.trim().toLowerCase() === 'india';
              const seenOtaSlugs = new Set<string>();
              const otaOptions: PartnerDealItem[] = [];
              for (const deal of sortedDeals) {
                const slugLower = deal.partnerSlug.toLowerCase();
                const isIndianOta = [
                  'yatra',
                  'makemytrip',
                  'mmt',
                  'goibibo',
                  'cleartrip',
                  'easemytrip',
                ].some((ota) => slugLower.includes(ota));
                if (isIndianOta && !isIndiaAttraction) continue;
                if (seenOtaSlugs.has(deal.partnerSlug)) continue;
                seenOtaSlugs.add(deal.partnerSlug);
                otaOptions.push(deal);
              }

              const adBatchIndex = Math.floor(index / 10);
              const infeedSlotId =
                INFEED_AD_SLOTS[adBatchIndex % INFEED_AD_SLOTS.length];

              return (
                <Fragment key={attraction.id}>
                  <article className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs transition hover:border-orange-300 hover:shadow-md sm:p-5">
                    {/* Top Metadata, Benchmark Price & Micro Updated Caption */}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                            <MapPin className="h-3.5 w-3.5 text-orange-500" />
                            {attraction.city}, {attraction.country}
                          </span>
                          {attraction.rating && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-bold text-amber-700 ring-1 ring-inset ring-amber-200/80">
                              <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                              {attraction.rating}
                            </span>
                          )}

                          {totalClicks >= 5 && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200/70 bg-slate-100/70 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                              <Flame className="h-3 w-3 text-slate-400" />
                              {t('travelersCompared', { count: totalClicks })}
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                          <Link
                            href={`/${locale}/attractions/${encodeURIComponent(attraction.slug)}`}
                            className="transition hover:text-orange-600 hover:underline hover:underline-offset-4"
                          >
                            {decodeText(attraction.name)}
                          </Link>
                        </h3>

                        {attraction.description && (
                          <p className="mt-1 line-clamp-2 text-xs leading-snug text-slate-600 mb-0">
                            {decodeText(attraction.description)}
                          </p>
                        )}
                      </div>

                      {/* Base / Benchmark Price Box + Micro Updated Caption */}
                      <div className="flex shrink-0 flex-row items-center justify-between gap-2 sm:flex-col sm:items-end sm:justify-start sm:gap-1.5">
                        {typeof benchmarkPrice === 'number' &&
                        benchmarkPrice > 0 ? (
                          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-left sm:text-right">
                            <div className="text-base font-black text-slate-900 tabular-nums sm:text-lg">
                              {formatPrice(benchmarkPrice, benchmarkCurrency)}
                            </div>
                            {currency !== 'USD' && rawUsdBenchmark !== null && (
                              <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                                ${rawUsdBenchmark.toFixed(2)} USD
                              </div>
                            )}
                            {showViatorCaption && (
                              <div className="mt-0.5 text-[10px] font-medium text-slate-400">
                                Viator benchmark
                              </div>
                            )}
                          </div>
                        ) : null}

                        <span
                          suppressHydrationWarning
                          className="text-[11px] font-medium text-slate-400"
                        >
                          Updated at: {updatedAtLabel}
                        </span>
                      </div>
                    </div>

                    {/* Applicable Coupon Codes Sorted by Max Discount (Ticket Design) */}
                    {couponTickets.length > 0 ? (
                      <div className="mt-2 rounded-xl border border-dashed border-orange-300 bg-orange-50/45 p-2 sm:p-2.5">

                        <div className="flex flex-nowrap gap-2.5 overflow-x-auto pb-1">
                          {couponTickets.map((ticket, tIdx) => {
                            const normalizedCondition = ticket.conditionNote
                              ? decodeText(ticket.conditionNote)
                                  .replace(/([.!?])([A-Za-z])/g, '$1 $2')
                                  .replace(/\s+/g, ' ')
                                  .trim()
                              : '';
                            const titleLower = (attraction.name || '').toLowerCase();
                            const mentionsOtherAttraction =
                              /universal studios/i.test(normalizedCondition) &&
                              !titleLower.includes('universal');
                            const safeCondition = mentionsOtherAttraction
                              ? ''
                              : normalizedCondition;

                            return (
                              <div
                                key={ticket.key}
                                className="flex w-[272px] shrink-0 flex-col justify-between gap-2 rounded-xl border-2 border-dashed border-orange-300 bg-white p-2.5 shadow-2xs sm:w-[312px]"
                              >
                                <div className="flex items-start justify-between gap-2.5">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <PartnerLogo
                                      slug={ticket.providerSlug}
                                      name={ticket.providerName}
                                      size="sm"
                                    />
                                    <div className="min-w-0">
                                      <div className="truncate text-xs font-bold text-slate-900">
                                        {ticket.providerName}
                                      </div>
                                      <div className="mt-0.5 flex flex-nowrap items-center gap-1">
                                        <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                          {ticket.discountLabel}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleCopy(ticket.code)}
                                    className="inline-flex max-w-[126px] shrink-0 items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-2 py-1 font-mono text-[11px] font-extrabold text-orange-800 transition hover:bg-orange-100 sm:max-w-[138px]"
                                  >
                                    {copiedCode === ticket.code ? (
                                      <>
                                        <Check className="h-3 w-3 text-emerald-600" />
                                        <span>{t('copied')}</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3 w-3" />
                                        <span className="truncate">{ticket.code}</span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                <div className="flex items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-1.5 text-[11px]">
                                  <div className="min-w-0">
                                    {typeof ticket.estimatedPriceInBase ===
                                      'number' &&
                                    ticket.estimatedPriceInBase > 0 ? (
                                      <span className="font-bold text-slate-800 tabular-nums">
                                        Est. after code:{' '}
                                        <span className="text-emerald-700">
                                          {formatPrice(
                                            ticket.estimatedPriceInBase,
                                            ticket.baseCurrency
                                          )}
                                        </span>
                                      </span>
                                    ) : (
                                      <span className="font-medium text-slate-500">
                                        Apply code at checkout
                                      </span>
                                    )}
                                    {safeCondition && (
                                      <div className="line-clamp-1 text-[10px] text-amber-800">
                                        {safeCondition}
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex shrink-0 items-center gap-1.5">
                                    {ticket.expiryLabel && (
                                      <span className="hidden items-center gap-0.5 text-[10px] font-medium text-slate-500 sm:inline-flex">
                                        <CalendarClock className="h-3 w-3" />
                                        {ticket.expiryLabel}
                                      </span>
                                    )}
                                    <a
                                      href={ticket.redirectHref}
                                      target="_blank"
                                      rel="noopener noreferrer sponsored"
                                      onClick={() =>
                                        handlePartnerClick(ticket.offerId)
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                                    >
                                      <span>Book</span>
                                      <ArrowRight className="h-3 w-3" />
                                    </a>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    {otaOptions.length > 0 && (
                      <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">
                            Compare &amp; Book Across OTAs
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">
                            {otaOptions.length}{' '}
                            {otaOptions.length === 1 ? 'partner' : 'partners'}
                          </span>
                        </div>
                        <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1">
                          {otaOptions.map((deal) => {
                            const rawSummary = decodeText(
                              deal.dealSummary ||
                                deal.ticketTierName ||
                                'Check live rate'
                            )
                              .replace(/([.!?])([A-Za-z])/g, '$1 $2')
                              .replace(/\s+/g, ' ')
                              .trim();
                            const titleLower = (attraction.name || '').toLowerCase();
                            const isUnrelatedCopy =
                              /universal studios/i.test(rawSummary) &&
                              !titleLower.includes('universal');
                            const fallbackLabel = isUnrelatedCopy
                              ? 'Compare packages & live rate'
                              : rawSummary;

                            return (
                              <div
                                key={deal.id}
                                className="flex w-[250px] shrink-0 items-center justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 shadow-2xs sm:w-[270px]"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <PartnerLogo
                                    slug={deal.partnerSlug}
                                    name={deal.partnerName}
                                    size="sm"
                                  />
                                  <div className="min-w-0">
                                    <div className="truncate text-xs font-bold text-slate-900">
                                      {deal.partnerName}
                                    </div>
                                    <div className="line-clamp-1 text-[11px] font-semibold text-slate-600 tabular-nums">
                                      {typeof deal.dealPrice === 'number' &&
                                      deal.dealPrice > 0
                                        ? `${formatPrice(
                                            deal.dealPrice,
                                            (deal.currency || 'USD').toUpperCase()
                                          )} ${(deal.currency || 'USD').toUpperCase()}`
                                        : fallbackLabel}
                                    </div>
                                  </div>
                                </div>
                                <a
                                  href={`/go/${deal.offerId}?attraction=${encodeURIComponent(attraction.slug)}`}
                                  target="_blank"
                                  rel="noopener noreferrer sponsored"
                                  onClick={() => handlePartnerClick(deal.offerId)}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-slate-800"
                                >
                                  <span>Book</span>
                                  <ArrowRight className="h-3 w-3" />
                                </a>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </article>

                  {(index + 1) % 10 === 0 && (
                    <AdBanner
                      slotId={infeedSlotId}
                      instanceId={`infeed-${index}`}
                      format="auto"
                    />
                  )}
                </Fragment>
              );
            })
          )}
        </section>
      </div>

</div>
  );
}