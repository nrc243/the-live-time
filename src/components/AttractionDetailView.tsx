'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Eye,
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Building2,
  Calendar,
  Castle,
  Check,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  History,
  Landmark,
  MapPin,
  Mountain,
  Sparkles,
  Star,
  Ticket,
  Train,
} from 'lucide-react';
import type {
  AttractionCardItem,
  BankOfferItem,
  PartnerDealItem,
} from '@/components/AttractionComparisonExplorer';
import { ShareShortUrlBar } from '@/components/ShareShortUrlBar';
import { DetailVoteButtons } from '@/components/DetailVoteButtons';

export interface AttractionDetailData extends AttractionCardItem {
  address?: string | null;
  openingHours?: string[];
  closures?: string[];
  publicTransport?: Array<{
    mode: string;
    stationOrStop: string;
    walkOrRideTime?: string | null;
  }>;
  platformRatings?: Array<{
    source: string;
    score: string;
  }>;
  aboutDetails?: {
    history?: string;
    locatedIn?: string;
    opened?: string;
    area?: string;
    suggestedDuration?: string;
    whatToExpect?: string;
    tips?: string[];
    trivia?: string[];
    ratingSource?: string;
  };
}
function formatPrice(amount: number | string, currency = 'INR'): string {
  const numeric = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(numeric)) return String(amount);
  const code = (currency || 'INR').toUpperCase();
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: code === 'JPY' || code === 'VND' ? 0 : 2,
    }).format(numeric);
  } catch {
    return `${code} ${numeric.toLocaleString('en-IN')}`;
  }
}
export interface AttractionDetailViewProps {
  attraction: AttractionDetailData;
  initialCount?: number;
  locale: string;
  slug: string;
  shortUrl: string;
  imageUrl?: string | null;
}

const ATTRACTION_TYPE_LABELS: Record<string, string> = {
  theme_park: 'Theme Park',
  landmark: 'Landmark',
  museum: 'Museum & Culture',
  nature_mountain: 'Nature & Outdoors',
  pass_transport: 'Pass & Transport',
  tour: 'Guided Tour',
  show: 'Show & Entertainment',
};

function formatAttractionType(rawType: string): string {
  const normalized = (rawType || '').trim().toLowerCase();
  if (ATTRACTION_TYPE_LABELS[normalized]) {
    return ATTRACTION_TYPE_LABELS[normalized];
  }
  return normalized
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ') || 'Attraction';
}

function CategoryFallbackIcon({
  attractionType,
  className = 'h-9 w-9',
}: {
  attractionType: string;
  className?: string;
}) {
  const t = (attractionType || '').toLowerCase();
  if (t.includes('museum') || t.includes('culture')) {
    return <Building2 className={className} />;
  }
  if (t.includes('theme') || t.includes('park') || t.includes('castle')) {
    return <Castle className={className} />;
  }
  if (t.includes('nature') || t.includes('mountain') || t.includes('outdoor')) {
    return <Mountain className={className} />;
  }
  if (t.includes('landmark') || t.includes('show') || t.includes('tour')) {
    return <Landmark className={className} />;
  }
  return <Compass className={className} />;
}

function getBookingHref(deal: PartnerDealItem, attractionSlug: string): string {
  if (deal.offerId) {
    return `/go/${encodeURIComponent(deal.offerId)}?attraction=${encodeURIComponent(attractionSlug)}`;
  }
  return `/attractions/${encodeURIComponent(attractionSlug)}`;
}

export function AttractionDetailView({
  attraction,
  initialCount,
  locale,
  slug,
  shortUrl,
  imageUrl,
}: AttractionDetailViewProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem('tlt_shortlisted_attractions');
        if (!raw) return;
        const list = JSON.parse(raw) as string[];
        if (Array.isArray(list) && list.includes(attraction.slug)) {
          setSaved(true);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
  }, [attraction.slug]);

  const toggleShortlist = () => {
    try {
      const raw = window.localStorage.getItem('tlt_shortlisted_attractions');
      const existing = raw ? (JSON.parse(raw) as string[]) : [];
      const set = new Set(Array.isArray(existing) ? existing : []);
      if (set.has(attraction.slug)) {
        set.delete(attraction.slug);
        setSaved(false);
      } else {
        set.add(attraction.slug);
        setSaved(true);
      }
      window.localStorage.setItem(
        'tlt_shortlisted_attractions',
        JSON.stringify(Array.from(set))
      );
    } catch {
      setSaved((prev) => !prev);
    }
  };

  const handleCopyCode = async (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) return;
    try {
      await navigator.clipboard.writeText(trimmed);
      setCopiedCode(trimmed);
      window.setTimeout(() => setCopiedCode((prev) => (prev === trimmed ? null : prev)), 2000);
    } catch {
      setCopiedCode(trimmed);
    }
  };

  const formattedType = formatAttractionType(attraction.attractionType);
  const aboutDetails = attraction.aboutDetails || {};

  const primaryRating =
    attraction.rating || attraction.platformRatings?.[0]?.score || null;
  const ratingSource =
    aboutDetails.ratingSource ||
    attraction.platformRatings?.[0]?.source ||
    'Google';

  const baseCount = useMemo(() => {
    if (typeof initialCount === 'number' && initialCount >= 0) {
      return initialCount;
    }
    return (attraction.partnerDeals || []).reduce(
      (sum: number, d: PartnerDealItem) => sum + (Number(d.clickCount) || 0),
      0
    );
  }, [initialCount, attraction.partnerDeals]);

  const [displayCount, setDisplayCount] = useState<number>(baseCount);

  useEffect(() => {
    window.setTimeout(() => {
      setDisplayCount(baseCount + 1);
      fetch(`/api/attractions/${encodeURIComponent(slug)}/view`, {
        method: 'POST',
        keepalive: true,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { ok?: boolean; count?: number } | null) => {
          if (data?.ok && typeof data.count === 'number') {
            setDisplayCount((prev) => Math.max(prev, data.count!));
          }
        })
        .catch(() => null);
    }, 0);
  }, [slug, baseCount]);

  const validDeals = useMemo(() => {
    const deals = [...(attraction.partnerDeals || [])];
    return deals.sort((a, b) => {
      const pa = typeof a.dealPrice === 'number' && a.dealPrice > 0 ? a.dealPrice : Number.POSITIVE_INFINITY;
      const pb = typeof b.dealPrice === 'number' && b.dealPrice > 0 ? b.dealPrice : Number.POSITIVE_INFINITY;
      return pa - pb;
    });
  }, [attraction.partnerDeals]);

  const pricedDeals = validDeals.filter(
    (d) => typeof d.dealPrice === 'number' && d.dealPrice >= 0
  );
  const viatorDeal =
    pricedDeals.find((d) => d.isViatorBenchmark && typeof d.dealPrice === 'number' && d.dealPrice > 0) ||
    pricedDeals.find((d) => d.isViatorBenchmark) ||
    null;
  const lowestDeal =
    pricedDeals.find((d) => typeof d.dealPrice === 'number' && d.dealPrice > 0) ||
    pricedDeals[0] ||
    null;

  const benchmarkDeal = viatorDeal || lowestDeal || null;
  const startingDeal = lowestDeal || benchmarkDeal || null;

  const formatDealAmount = (deal: PartnerDealItem | null): string | null => {
    if (!deal || deal.dealPrice === null || deal.dealPrice === undefined) {
      return null;
    }
    if (Number(deal.dealPrice) === 0) {
      return 'Free';
    }
    return formatPrice(Number(deal.dealPrice), (deal.currency || 'USD').toUpperCase());
  };

  const startingPriceLabel = formatDealAmount(startingDeal);
  const benchmarkPriceLabel = formatDealAmount(benchmarkDeal);
  const hasViatorBenchmark = Boolean(
    benchmarkDeal?.isViatorBenchmark && !benchmarkDeal?.isManualOverride
  );

  const hoursSummary =
    attraction.openingHours && attraction.openingHours.length > 0
      ? attraction.openingHours.join(' • ')
      : null;

  const locationLine = [
    attraction.address,
    [attraction.city, attraction.country].filter(Boolean).join(', '),
    hoursSummary,
  ]
    .filter(Boolean)
    .join(' • ');

  const primaryTransport = attraction.publicTransport?.[0] || null;
  const primaryTip = aboutDetails.tips?.[0] || null;

  const promoCodes = useMemo(() => {
    const items: Array<{ code: string; label: string }> = [];
    const seen = new Set<string>();

    for (const deal of validDeals) {
      const code = (deal.couponCode || '').trim();
      if (code && !seen.has(code)) {
        seen.add(code);
        items.push({ code, label: deal.partnerName });
      }
    }

    for (const bo of (attraction.bankOffers || []) as BankOfferItem[]) {
      const code = (bo.promoCode || '').trim();
      if (code && !seen.has(code)) {
        seen.add(code);
        items.push({ code, label: bo.bankOrNetwork });
      }
    }

    return items;
  }, [validDeals, attraction.bankOffers]);

  const primaryBookingHref = startingDeal
    ? getBookingHref(startingDeal, attraction.slug)
    : '#ota-comparison';

  return (
    <main className="mx-auto max-w-6xl bg-[#F8FAFC] px-4 py-6 text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC] sm:px-6">
      {/* Top Bar: Back + Share/Shortlist */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${locale}/attractions`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#475569] transition hover:border-[#1D4ED8]/50 hover:text-[#1D4ED8] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8] dark:hover:border-sky-400/50 dark:hover:text-[#60A5FA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Attractions</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <DetailVoteButtons entityType="attraction" slug={slug} compact />
          <ShareShortUrlBar
            title={attraction.name}
            shortUrl={shortUrl}
            entityType="attraction"
            slug={slug}
            canonicalPath={`/${locale}/attractions/${encodeURIComponent(slug)}`}
          />
          <button
            type="button"
            onClick={toggleShortlist}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${saved
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#1D4ED8]/50 dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#F8FAFC] dark:hover:border-sky-400/50'
              }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>{saved ? 'Saved in Shortlist' : 'Save to Shortlist'}</span>
          </button>
        </div>
      </div>

      {/* Main Hero & Highlights Card */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs dark:border-[#1E293B] dark:bg-[#111827] sm:p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Badges, Title, Visual, Primary Actions */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {primaryRating && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/60 dark:text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    <span>{primaryRating}</span>
                    <span className="font-semibold opacity-80">• {ratingSource}</span>
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#475569] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8]">
                  <span>{formattedType}</span>
                </span>

                {displayCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-bold text-[#475569] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8]">
                    <Eye className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                    <span>{displayCount.toLocaleString('en-IN')}</span>
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-2xl font-black tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
                {attraction.name}
              </h1>

              {locationLine && (
                <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  <span>{locationLine}</span>
                </p>
              )}
            </div>

            {/* Visual Box (Real image if available, otherwise category icon fallback) */}
            <div className="flex h-48 w-full items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#090D16]">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={attraction.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-[#1D4ED8] dark:text-[#60A5FA]">
                  <CategoryFallbackIcon
                    attractionType={attraction.attractionType}
                    className="h-10 w-10"
                  />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    {formattedType}
                  </span>
                </div>
              )}
            </div>

            {/* Primary CTA Buttons */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {startingDeal ? (
                <a
                  href={primaryBookingHref}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                  onClick={() => setDisplayCount((prev) => prev + 1)}>
                  <span>
                    Compare &amp; Book{startingPriceLabel ? ` · ${startingPriceLabel}` : ''}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <a
                  href="#ota-comparison"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                >
                  <span>View Ticket Options</span>
                </a>
              )}

              <button
                type="button"
                onClick={toggleShortlist}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs font-bold text-[#0F172A] transition hover:border-[#1D4ED8]/50 dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC] dark:hover:border-sky-400/50"
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>{saved ? 'Shortlisted' : '+ Add to Shortlist'}</span>
              </button>
            </div>
          </div>

          {/* Right Column: Experience Highlights & Key Info (Only real populated fields) */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-[#1E293B] dark:bg-[#090D16] lg:col-span-6 sm:p-5">
            <h2 className="text-sm font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Experience Highlights &amp; Key Info
            </h2>

            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {startingPriceLabel && (
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#1E293B] dark:bg-[#111827]">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                    Starting From
                  </div>
                  <div className="mt-1 text-lg font-black text-[#1D4ED8] dark:text-[#60A5FA]">
                    {startingPriceLabel}
                  </div>
                  {benchmarkPriceLabel && benchmarkPriceLabel !== startingPriceLabel && (
                    <div className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {hasViatorBenchmark ? 'Viator Benchmark: ' : 'Benchmark: '}
                      <span className="line-through">{benchmarkPriceLabel}</span>
                    </div>
                  )}
                </div>
              )}

              {attraction.ticketRequirements && attraction.ticketRequirements.length > 0 && (
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#1E293B] dark:bg-[#111827]">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                    <Ticket className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                    <span>Ticket Info</span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {attraction.ticketRequirements[0]}
                  </div>
                </div>
              )}

              {aboutDetails.suggestedDuration && (
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#1E293B] dark:bg-[#111827]">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                    <Clock className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                    <span>Suggested Duration</span>
                  </div>
                  <div className="mt-1 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    {aboutDetails.suggestedDuration}
                  </div>
                </div>
              )}

              {primaryTransport && (
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#1E293B] dark:bg-[#111827]">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                    <Train className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                    <span>Transit Access</span>
                  </div>
                  <div className="mt-1 text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    {primaryTransport.stationOrStop}
                  </div>
                  {primaryTransport.walkOrRideTime && (
                    <div className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {primaryTransport.mode} • {primaryTransport.walkOrRideTime}
                    </div>
                  )}
                </div>
              )}
            </div>

            {hoursSummary && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#475569] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]" />
                <span>{hoursSummary}</span>
              </div>
            )}

            {primaryTip && (
              <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs text-[#475569] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]">
                <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">Tip: </span>
                {primaryTip}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Experience Overview, What to Expect & Tips */}
      {(attraction.description ||
        aboutDetails.whatToExpect ||
        (aboutDetails.tips && aboutDetails.tips.length > 0)) && (
          <section className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs dark:border-[#1E293B] dark:bg-[#111827] sm:p-6">
            <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Experience Overview
            </h2>

            {attraction.description && (
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                {attraction.description}
              </p>
            )}

            {aboutDetails.whatToExpect && (
              <div className="mt-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-[#F8FAFC]">
                  What to Expect
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  {aboutDetails.whatToExpect}
                </p>
              </div>
            )}

            {aboutDetails.tips && aboutDetails.tips.length > 0 && (
              <div className="mt-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-[#F8FAFC]">
                  Visitor Tips
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#475569] dark:text-[#94A3B8]">
                  {aboutDetails.tips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

      {/* History, Good to Know & Closure Alerts */}
      {(aboutDetails.history ||
        (aboutDetails.trivia && aboutDetails.trivia.length > 0) ||
        (attraction.closures && attraction.closures.length > 0)) && (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {(aboutDetails.history || (aboutDetails.trivia && aboutDetails.trivia.length > 0)) && (
              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs dark:border-[#1E293B] dark:bg-[#111827] sm:p-6">
                {aboutDetails.history && (
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                      <History className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                      <span>History &amp; Background</span>
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8] sm:text-sm">
                      {aboutDetails.history}
                    </p>
                  </div>
                )}

                {aboutDetails.trivia && aboutDetails.trivia.length > 0 && (
                  <div className={aboutDetails.history ? 'mt-4' : ''}>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-[#F8FAFC]">
                      Good to Know
                    </h3>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#475569] dark:text-[#94A3B8] sm:text-sm">
                      {aboutDetails.trivia.map((fact, idx) => (
                        <li key={idx}>{fact}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {attraction.closures && attraction.closures.length > 0 && (
              <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-xs dark:border-amber-500/30 dark:bg-amber-950/30 sm:p-6">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span>Closure Days &amp; Alerts</span>
                </h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs text-amber-900/90 dark:text-amber-200/90 sm:text-sm">
                  {attraction.closures.map((closure, idx) => (
                    <li key={idx}>{closure}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

      {/* Nearby Public Transport */}
      {attraction.publicTransport && attraction.publicTransport.length > 0 && (
        <section className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs dark:border-[#1E293B] dark:bg-[#111827] sm:p-6">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
            <Train className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <span>Nearby Public Transport</span>
          </h2>

          <ul className="mt-3 space-y-2 text-xs">
            {attraction.publicTransport.map((pt, idx) => (
              <li
                key={idx}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 dark:border-[#1E293B] dark:bg-[#090D16]"
              >
                <div>
                  <span className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    {pt.mode}:{' '}
                  </span>
                  <span className="text-[#475569] dark:text-[#94A3B8]">
                    {pt.stationOrStop}
                  </span>
                </div>
                {pt.walkOrRideTime && (
                  <span className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#475569] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]">
                    {pt.walkOrRideTime}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Compact Promo Codes & OTA Booking Sections at Bottom */}
      <div className="mt-4 flex flex-col items-start gap-3">
        {/* Active Promo Codes (When Available) */}
        {promoCodes.length > 0 && (
          <section className="w-fit max-w-full rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-xs dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                <h2 className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  Available Promo &amp; Offer Codes
                </h2>
              </div>
              <span className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                (Click to copy)
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {promoCodes.map((item) => {
                const isCopied = copiedCode === item.code;
                return (
                  <button
                    key={`${item.label}-${item.code}`}
                    type="button"
                    onClick={() => handleCopyCode(item.code)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/80 px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] transition hover:bg-blue-100 dark:border-sky-400/30 dark:bg-sky-950/60 dark:text-[#60A5FA]"
                  >
                    <span className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                      {item.label}:
                    </span>
                    <span className="font-mono font-extrabold">{item.code}</span>
                    {isCopied ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Compare & Book Across OTAs */}
        <section
          id="ota-comparison"
          className="w-fit max-w-full rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs dark:border-[#1E293B] dark:bg-[#111827]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Compare &amp; Book Across OTAs
              </h2>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                Live partner rates and direct booking links
              </p>
            </div>
            {validDeals.length > 0 && (
              <span className="shrink-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-extrabold text-[#1D4ED8] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#60A5FA]">
                {validDeals.length} {validDeals.length === 1 ? 'Partner' : 'Partners'}
              </span>
            )}
          </div>

          {validDeals.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {validDeals.map((deal) => {
                const priceText = formatDealAmount(deal);
                const href = getBookingHref(deal, attraction.slug);
                return (
                  <div
                    key={deal.id}
                    className="flex min-w-[210px] max-w-[260px] flex-col justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-3 dark:border-[#1E293B] dark:bg-[#090D16]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                          {deal.partnerName}
                        </span>
                        {deal.isViatorBenchmark && (
                          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[9px] font-bold text-[#475569] dark:bg-[#111827] dark:text-[#94A3B8]">
                            Benchmark
                          </span>
                        )}
                        {deal.couponCode && (
                          <button
                            type="button"
                            onClick={() => handleCopyCode(deal.couponCode!)}
                            className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#1D4ED8] dark:border-sky-400/30 dark:bg-sky-950/70 dark:text-[#60A5FA]"
                          >
                            <span>{deal.couponCode}</span>
                            {copiedCode === deal.couponCode ? (
                              <Check className="h-2.5 w-2.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-2.5 w-2.5" />
                            )}
                          </button>
                        )}
                      </div>
                      {priceText && (
                        <div className="mt-1 text-sm font-black text-emerald-700 dark:text-emerald-400">
                          {priceText}
                        </div>
                      )}
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        {deal.ticketTierName || deal.dealSummary || 'Standard Admission'}
                      </p>
                    </div>

                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      onClick={() => setDisplayCount((prev) => prev + 1)}
                      className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                    >
                      <span>Book</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[11px] text-[#475569] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8]">
              No active partner ticket deals are currently listed for {attraction.name}.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

