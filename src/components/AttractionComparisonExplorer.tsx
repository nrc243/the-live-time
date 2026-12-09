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
      className="mx-auto max-w-7xl overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8"
    >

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
);
}