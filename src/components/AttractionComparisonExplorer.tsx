'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useCurrency } from '@/lib/currency';
import { FreshnessBadge } from './FreshnessBadge';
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

    const headlineText = decodeText(bo.offerHeadline);
    const parsed = parseDiscountFromText(headlineText);
    const condition =
      decodeText(bo.minSpendNote) ||
      headlineText.match(/(?:min(?:imum)?\s*(?:spend|order|booking)[^.;,\n]*)/i)?.[0] ||
      null;

    tickets.push({
      key,
      offerId: bo.id,
      providerName: `${bo.partnerSlug.toUpperCase()} (${bo.bankOrNetwork})`,
      providerSlug: bo.partnerSlug,
      code,
      discountLabel: parsed.discountLabel,
      discountScore: parsed.discountScore,
      estimatedPriceInBase: parsed.estimatedPriceInBase,
      baseCurrency: benchmarkCurrency,
      conditionNote: condition,
      expiryLabel: null,
      redirectHref: `/go/${bo.id}?attraction=${encodeURIComponent(attraction.slug)}`,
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
}: {
  items: AttractionCardItem[];
  featuredBankOffers?: Array<BankOfferItem & { partnerName: string }>;
  lastSyncedAt: string;
  activeOfferCount?: number;
  externalCity?: string;
  onCityChange?: (city: string) => void;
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

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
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
      id="compare-feed"
      className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 overflow-x-hidden"
    >
      {/* 1. Live Sync Pulse Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 sm:text-sm">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span className="font-semibold text-slate-900">{t('liveFeed')}</span>
          <span>{'\u2022'}</span>
          <span suppressHydrationWarning>
            {t('verifiedAt', { time: formattedTime })}
          </span>
          {typeof activeOfferCount === 'number' && activeOfferCount > 0 && (
            <>
              <span>{'\u2022'}</span>
              <span className="font-medium text-emerald-700">
                {t('activeCount', { count: activeOfferCount })}
              </span>
            </>
          )}
        </div>
        <span className="text-xs font-medium text-slate-500">
          {t('redirectNotice')}
        </span>
      </div>

      {/* 2. Live Trending Bank & Card Offers Strip */}
      {featuredBankOffers.length > 0 && (
        <div className="mb-5 flex items-center gap-2.5 overflow-x-auto rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-2.5 no-scrollbar">
          <span className="shrink-0 rounded-md bg-indigo-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
            {t('liveBankOffers')}
          </span>
          {featuredBankOffers.map((bo) => (
            <div
              key={bo.id}
              className="flex shrink-0 items-center gap-2 rounded-lg bg-white px-2.5 py-1 text-xs shadow-2xs ring-1 ring-indigo-100"
            >
              <PartnerLogo
                slug={bo.partnerSlug}
                name={bo.partnerName}
                size="sm"
              />
              <span className="font-bold text-slate-900">{bo.partnerName}</span>
              <span className="text-slate-600">
                {decodeText(bo.offerHeadline)}
              </span>
              {bo.promoCode && (
                <button
                  type="button"
                  onClick={() => handleCopy(bo.promoCode!)}
                  className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  {copiedCode === bo.promoCode ? t('copied') : bo.promoCode}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 3. Sticky Category & Destination Pill Bar */}
      <div className="sticky top-0 z-20 -mx-4 mb-6 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur-sm sm:mx-0 sm:rounded-xl sm:border">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          {CATEGORY_IDS.map((catId) => (
            <button
              key={catId}
              type="button"
              onClick={() => setSelectedCategory(catId)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === catId
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              {tCat(catId)}
            </button>
          ))}
        </div>

        <div className="mt-2 flex items-center gap-2 overflow-x-auto pt-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCity('all')}
            className={`shrink-0 rounded-lg px-3 py-1 text-xs font-medium transition ${
              selectedCity === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t('allDestinations', { count: validItems.length })}
          </button>
          {cities.map(([city, count]) => (
            <button
              key={city}
              type="button"
              onClick={() => setSelectedCity(city)}
              className={`shrink-0 rounded-lg px-3 py-1 text-xs font-medium transition ${
                selectedCity === city
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {city} ({count})
            </button>
          ))}
        </div>
      </div>

      {/* 4. 2-Column Layout: Left Filter Sidebar + Right Comparison Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="min-w-0 space-y-5 lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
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
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {bank}
                  </button>
                );
              })}
            </div>
          </div>

          <AdBanner
            slotId={process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR || '5857297371'}
            instanceId="sidebar"
            format="auto"
          />
        </aside>

        {/* Right Comparison Cards Column */}
        <section className="min-w-0 space-y-4 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-sm font-semibold text-slate-800">
              {t('attractionsCount', { count: filteredItems.length })}
            </p>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">{t('sortBy')}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-800"
              >
                <option value="recommended">{t('sortRecommended')}</option>
                <option value="lowest_price">{t('sortLowestPrice')}</option>
                <option value="newest">{t('sortNewest')}</option>
                <option value="top_rated">{t('sortTopRated')}</option>
              </select>
            </div>
          </div>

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
              const isOverridden = Boolean(viatorOrBestDeal?.isManualOverride);
              const showViatorCaption =
                Boolean(viatorOrBestDeal?.isViatorBenchmark) && !isOverridden;

              const lowestPrice = sortedDeals.find(
                (d) => typeof d.dealPrice === 'number' && d.dealPrice > 0
              )?.dealPrice;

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

              const adBatchIndex = Math.floor(index / 10);
              const infeedSlotId =
                INFEED_AD_SLOTS[adBatchIndex % INFEED_AD_SLOTS.length];

              return (
                <Fragment key={attraction.id}>
                  <article className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs transition hover:border-orange-300 hover:shadow-md sm:p-5">
                    {/* Top Metadata, Benchmark Price & Freshness Row */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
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
                          <span
                            title="Overall clicks across booking links for this attraction"
                            className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600"
                          >
                            <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
                            {totalAttractionClicks.toLocaleString('en-IN')}{' '}
                            {totalAttractionClicks === 1 ? 'click' : 'clicks'}
                          </span>
                          {totalClicks >= 5 && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-0.5 font-semibold text-orange-700 ring-1 ring-inset ring-orange-200/70">
                              <Flame className="h-3.5 w-3.5 text-orange-500" />
                              {t('travelersCompared', { count: totalClicks })}
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                          {decodeText(attraction.name)}
                        </h3>

                        {attraction.description && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {decodeText(attraction.description)}
                          </p>
                        )}
                      </div>

                      {/* Base / Benchmark Price Box + Freshness */}
                      <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-start">
                        {typeof benchmarkPrice === 'number' &&
                        benchmarkPrice > 0 ? (
                          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-left sm:text-right">
                            <div className="text-base font-black text-slate-900 tabular-nums sm:text-lg">
                              {formatPrice(benchmarkPrice, benchmarkCurrency)}
                            </div>
                            {currency !== 'USD' && (
                              <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                                ${benchmarkPrice.toFixed(2)} USD
                              </div>
                            )}
                            {showViatorCaption && (
                              <div className="mt-0.5 text-[10px] font-medium text-slate-400">
                                Viator benchmark
                              </div>
                            )}
                          </div>
                        ) : null}

                        {sortedDeals[0] && (
                          <FreshnessBadge
                            firstSeenAt={sortedDeals[0].firstSeenAt}
                            lastVerifiedAt={sortedDeals[0].lastVerifiedAt}
                          />
                        )}
                      </div>
                    </div>

                    {/* Ticket Requirement Checkmark Pills */}
                    {attraction.ticketRequirements.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {attraction.ticketRequirements
                          .slice(0, 3)
                          .map((req, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200/80"
                            >
                              <Check className="h-3 w-3 text-emerald-600" />
                              {decodeText(req)}
                            </span>
                          ))}
                      </div>
                    )}

                    {/* Applicable Coupon Codes Sorted by Max Discount (Ticket Design) */}
                    {couponTickets.length > 0 && (
                      <div className="mt-3.5 rounded-xl border border-dashed border-orange-300 bg-orange-50/45 p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-orange-900">
                            <Tag className="h-3.5 w-3.5 text-orange-600" />
                            Applicable Promo Codes (Highest Savings First)
                          </span>
                          <span className="text-[11px] font-medium text-orange-700">
                            {couponTickets.length} available
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {couponTickets.map((ticket, tIdx) => (
                            <div
                              key={ticket.key}
                              className="relative flex flex-col justify-between gap-2 rounded-xl border-2 border-dashed border-orange-300 bg-white p-3 shadow-2xs"
                            >
                              <div className="flex items-start justify-between gap-2">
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
                                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                        {ticket.discountLabel}
                                      </span>
                                      {tIdx === 0 && ticket.discountScore > 0 && (
                                        <span className="rounded bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                          MAX OFF
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleCopy(ticket.code)}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-2 py-1 font-mono text-xs font-extrabold text-orange-800 transition hover:bg-orange-100"
                                >
                                  {copiedCode === ticket.code ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-600" />
                                      <span>{t('copied')}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      <span>{ticket.code}</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-2 text-[11px]">
                                <div>
                                  {typeof ticket.estimatedPriceInBase ===
                                    'number' &&
                                  ticket.estimatedPriceInBase > 0 ? (
                                    <span className="font-bold text-slate-800">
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
                                  {ticket.conditionNote && (
                                    <div className="text-[10px] text-amber-800">
                                      {ticket.conditionNote}
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-2">
                                  {ticket.expiryLabel && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500">
                                      <CalendarClock className="h-3 w-3" />
                                      Exp: {ticket.expiryLabel}
                                    </span>
                                  )}
                                  <a
                                    href={ticket.redirectHref}
                                    target="_blank"
                                    rel="noopener noreferrer sponsored"
                                    onClick={() => handlePartnerClick(ticket.offerId)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                                  >
                                    <span>Book</span>
                                    <ArrowRight className="h-3 w-3" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Stackable Card Offers Banner */}
                    {attraction.bankOffers.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-xs">
                        <span className="font-bold text-indigo-900">
                          {t('cardOffersLabel')}
                        </span>
                        {attraction.bankOffers.slice(0, 3).map((bo) => (
                          <span
                            key={bo.id}
                            className="flex w-full flex-wrap items-center justify-between gap-1.5 rounded-md bg-white px-2.5 py-1 font-medium text-indigo-800 shadow-2xs ring-1 ring-indigo-200 sm:inline-flex sm:w-auto sm:py-0.5"
                          >
                            <span>
                              {bo.bankOrNetwork}: {decodeText(bo.offerHeadline)}
                            </span>
                            {bo.promoCode && (
                              <button
                                type="button"
                                onClick={() => handleCopy(bo.promoCode!)}
                                className="rounded bg-indigo-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white hover:bg-indigo-700"
                              >
                                {copiedCode === bo.promoCode
                                  ? t('copied')
                                  : bo.promoCode}
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Partner Price Comparison Rows */}
                    <div className="mt-4 divide-y divide-slate-200/70 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40">
                      {sortedDeals.map((deal) => {
                        const hasPrice =
                          typeof deal.dealPrice === 'number' &&
                          deal.dealPrice > 0;
                        const isBest =
                          hasPrice && deal.dealPrice === lowestPrice;
                        const hasDiscount =
                          hasPrice &&
                          typeof deal.originalPrice === 'number' &&
                          deal.originalPrice > deal.dealPrice!;
                        const discountPercent = hasDiscount
                          ? Math.round(
                              ((deal.originalPrice! - deal.dealPrice!) /
                                deal.originalPrice!) *
                                100
                            )
                          : 0;
                        const savingsAmount = hasDiscount
                          ? deal.originalPrice! - deal.dealPrice!
                          : 0;
                        const hoursLeft = deal.expiresAt
                          ? Math.floor(
                              (new Date(deal.expiresAt).getTime() - nowMs) /
                                3_600_000
                            )
                          : null;

                        return (
                          <div
                            key={deal.id}
                            className={`relative flex flex-col gap-3 px-3.5 py-3 transition sm:flex-row sm:items-center sm:justify-between sm:px-4 ${
                              isBest
                                ? 'bg-gradient-to-r from-emerald-50/65 via-white to-orange-50/35'
                                : 'bg-white hover:bg-slate-50/80'
                            }`}
                          >
                            {isBest && (
                              <span
                                className="absolute inset-y-0 left-0 w-1 bg-emerald-500"
                                aria-hidden="true"
                              />
                            )}

                            {/* Partner Logo + Name + Ticket Tier */}
                            <div className="flex w-full min-w-0 flex-1 items-start gap-2.5 sm:w-auto sm:items-center sm:gap-3">
                              <PartnerLogo
                                slug={deal.partnerSlug}
                                name={deal.partnerName}
                              />

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-extrabold text-slate-900">
                                    {deal.partnerName}
                                  </span>
                                  {isBest && (
                                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-2xs">
                                      {t('bestPrice')}
                                    </span>
                                  )}
                                  {hoursLeft !== null &&
                                    hoursLeft >= 0 &&
                                    hoursLeft < 48 && (
                                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                        {t('endsInHours', { hours: hoursLeft })}
                                      </span>
                                    )}
                                  {deal.couponCode && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopy(deal.couponCode!)
                                      }
                                      className="rounded border border-dashed border-orange-400 bg-orange-50 px-2 py-0.5 font-mono text-[11px] font-bold text-orange-700 hover:bg-orange-100"
                                    >
                                      {copiedCode === deal.couponCode
                                        ? t('copied')
                                        : t('codeLabel', {
                                            code: deal.couponCode,
                                          })}
                                    </button>
                                  )}
                                </div>

                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 sm:truncate">
                                  <span className="font-semibold text-slate-700">
                                    {decodeText(deal.ticketTierName)}
                                  </span>
                                  {deal.dealSummary
                                    ? ` \u2022 ${decodeText(deal.dealSummary)}`
                                    : ''}
                                </p>
                              </div>
                            </div>

                            {/* Highlighted Discounted Price + Redirect CTA */}
                            <div className="flex w-full items-center justify-between gap-3 border-t border-slate-100 pt-2.5 sm:w-auto sm:justify-end sm:border-t-0 sm:pt-0">
                              <div className="text-left sm:text-right">
                                {hasDiscount && (
                                  <div className="mb-0.5 flex flex-wrap items-center justify-end gap-1.5">
                                    <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                      {discountPercent > 0
                                        ? `SAVE ${formatPrice(savingsAmount, deal.currency)} \u2022 ${discountPercent}% OFF`
                                        : `SAVE ${formatPrice(savingsAmount, deal.currency)}`}
                                    </span>
                                    <span className="text-xs font-medium text-slate-400 line-through">
                                      {formatPrice(
                                        deal.originalPrice!,
                                        deal.currency
                                      )}
                                    </span>
                                  </div>
                                )}

                                {hasPrice ? (
                                  <>
                                    <div
                                      className={`inline-flex items-baseline rounded-lg px-2 py-0.5 text-lg font-black tracking-tight tabular-nums ${
                                        hasDiscount || isBest
                                          ? 'bg-emerald-50/90 text-emerald-700 ring-1 ring-inset ring-emerald-200/80'
                                          : 'text-slate-900'
                                      }`}
                                    >
                                      {formatPrice(
                                        deal.dealPrice!,
                                        deal.currency
                                      )}
                                    </div>
                                    {deal.currency.toUpperCase() !==
                                      currency && (
                                      <div className="mt-0.5 text-[10px] font-medium text-slate-400">
                                        {deal.currency.toUpperCase()}{' '}
                                        {deal.dealPrice!.toFixed(2)}{' '}
                                        {'\u2022'} Est. {currency}
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  <>
                                    <div className="inline-flex items-center rounded-lg bg-teal-50/90 px-2.5 py-1 text-xs font-extrabold text-teal-800 ring-1 ring-inset ring-teal-200/80">
                                      Check Live Price
                                    </div>
                                    <div className="mt-0.5 text-[10px] font-medium text-slate-400">
                                      Live partner rate
                                    </div>
                                  </>
                                )}
                              </div>
                              <a
                                href={`/go/${deal.offerId}?attraction=${encodeURIComponent(attraction.slug)}`}
                                target="_blank"
                                rel="noopener noreferrer sponsored"
                                onClick={() => handlePartnerClick(deal.offerId)}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:px-4 sm:py-2.5 sm:text-sm"
                              >
                                <span>Compare &amp; Go</span>
                                <ArrowRight className="h-4 w-4" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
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

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/90 px-4 py-3.5 text-xs text-slate-600 sm:px-5 sm:text-sm">
        <div className="flex items-center gap-2 font-medium text-slate-700">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
            <TrendingUp className="h-4 w-4" />
          </span>
          <span>
            Overall{' '}
            <strong className="font-semibold text-slate-900">
              Compare &amp; Go
            </strong>{' '}
            redirects across{' '}
            <strong className="font-semibold text-slate-900">
              {items.length.toLocaleString()}
            </strong>{' '}
            attractions
          </span>
        </div>
        <div className="inline-flex items-baseline gap-1.5 rounded-xl bg-white px-3 py-1.5 font-bold text-slate-900 ring-1 ring-inset ring-slate-200/90 tabular-nums">
          <span className="text-base text-indigo-600 sm:text-lg">
            {totalCompareGoClicks.toLocaleString()}
          </span>
          <span className="text-xs font-medium text-slate-500">
            {totalCompareGoClicks === 1 ? 'click' : 'clicks'}
          </span>
        </div>
      </div>
    </div>
  );
}