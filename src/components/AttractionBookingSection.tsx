'use client';

import { useState } from 'react';
import { ArrowRight, Calendar, Check, Copy } from 'lucide-react';
import { PartnerLogo } from '@/components/PartnerLogo';
import type { BankOfferItem, PartnerDealItem } from '@/components/AttractionComparisonExplorer';

interface AttractionBookingSectionProps {
  attractionName: string;
  partnerDeals: PartnerDealItem[];
  bankOffers?: BankOfferItem[];
}

function decodeText(input: string | null | undefined): string {
  if (!input) return '';
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseDiscountScore(
  headline: string,
  promoCode?: string | null
): {
  label: string;
  score: number;
  pct?: number;
  flat?: number;
} {
  const text = `${headline} ${promoCode || ''}`;
  const pctMatch = text.match(/(\d{1,2})\s*%\s*off/i);
  if (pctMatch) {
    const pct = Number(pctMatch[1]);
    return { label: `${pct}% OFF`, score: pct * 100, pct };
  }
  const flatMatch = text.match(
    /(?:flat|save|off)\s*(?:₹|rs\.?|inr|\$|usd|sgd|aed|eur|gbp|thb|jpy)?\s*([\d,]+)/i
  );
  if (flatMatch) {
    const flat = Number(flatMatch[1].replace(/,/g, ''));
    if (flat > 0) {
      return {
        label: `FLAT ${flat.toLocaleString('en-IN')} OFF`,
        score: flat,
        flat,
      };
    }
  }
  return { label: 'PROMO CODE', score: 10 };
}


const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveDirectBookingHref(offerId: string | null | undefined): string | null {
  if (!offerId) return null;
  const trimmed = offerId.trim();
  if (!trimmed || trimmed.startsWith('sa-info-offer-')) return null;
  if (UUID_RE.test(trimmed)) {
    return `/go/${encodeURIComponent(trimmed)}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname.toLowerCase().includes('wikipedia.org')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
function formatPrice(amount: number, currency = 'INR'): string {
  const code = (currency || 'INR').toUpperCase();
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: code === 'JPY' || code === 'VND' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toLocaleString('en-IN')}`;
  }
}
export function AttractionBookingSection({
  attractionName,
  partnerDeals,
  bankOffers = [],
}: AttractionBookingSectionProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => { });
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const directDeals = partnerDeals.filter(
    (d) => Boolean(resolveDirectBookingHref(d.offerId))
  );
  if (directDeals.length === 0 && bankOffers.length === 0) {
    return null;
  }

  const sortedDeals = [...directDeals].sort((a, b) => {
    const aPrice = a.dealPrice ?? Number.POSITIVE_INFINITY;
    const bPrice = b.dealPrice ?? Number.POSITIVE_INFINITY;
    return aPrice - bPrice;
  });

  const viatorOrBestDeal =
    sortedDeals.find(
      (d) =>
        d.isViatorBenchmark &&
        typeof d.dealPrice === 'number' &&
        d.dealPrice > 0
    ) ||
    sortedDeals.find(
      (d) => typeof d.dealPrice === 'number' && d.dealPrice > 0
    ) ||
    sortedDeals[0] ||
    null;

  const benchmarkPrice = viatorOrBestDeal?.dealPrice ?? null;
  const benchmarkCurrency = (viatorOrBestDeal?.currency || 'INR').toUpperCase();
  const fallbackOfferId = viatorOrBestDeal?.offerId || sortedDeals[0]?.offerId || '';

  const partnerNameBySlug = new Map<string, string>();
  const offerIdBySlug = new Map<string, string>();
  for (const deal of sortedDeals) {
    if (!partnerNameBySlug.has(deal.partnerSlug)) {
      partnerNameBySlug.set(deal.partnerSlug, deal.partnerName);
    }
    if (!offerIdBySlug.has(deal.partnerSlug) && deal.offerId) {
      offerIdBySlug.set(deal.partnerSlug, deal.offerId);
    }
  }

  const couponTickets: Array<{
    key: string;
    providerSlug: string;
    providerName: string;
    code: string;
    discountLabel: string;
    discountScore: number;
    estimatedAfterCode: number | null;
    baseCurrency: string;
    expiresLabel: string | null;
    goHref: string | null;
  }> = [];

  const seenCodes = new Set<string>();

  for (const deal of sortedDeals) {
    if (!deal.couponCode) continue;
    const code = deal.couponCode.trim().toUpperCase();
    const dedupeKey = `${deal.partnerSlug}:${code}`;
    if (seenCodes.has(dedupeKey)) continue;
    seenCodes.add(dedupeKey);

    const parsed = parseDiscountScore(deal.dealSummary || '', code);
    let estPrice: number | null =
      typeof deal.dealPrice === 'number' && deal.dealPrice > 0
        ? deal.dealPrice
        : benchmarkPrice;

    if (typeof estPrice === 'number' && estPrice > 0) {
      if (parsed.pct) {
        estPrice = Math.max(
          0,
          Number((estPrice * (1 - parsed.pct / 100)).toFixed(2))
        );
      } else if (parsed.flat) {
        estPrice = Math.max(0, Number((estPrice - parsed.flat).toFixed(2)));
      }
    }

    const expiresLabel = deal.expiresAt
      ? new Date(deal.expiresAt).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })
      : null;

    couponTickets.push({
      key: `deal-${deal.id}-${code}`,
      providerSlug: deal.partnerSlug,
      providerName: deal.partnerName,
      code,
      discountLabel: parsed.label,
      discountScore: parsed.score,
      estimatedAfterCode: estPrice,
      baseCurrency: (deal.currency || benchmarkCurrency).toUpperCase(),
      expiresLabel,
      goHref: resolveDirectBookingHref(deal.offerId),
    });
  }

  for (const bo of bankOffers) {
    if (!bo.promoCode) continue;
    const code = bo.promoCode.trim().toUpperCase();
    const dedupeKey = `${bo.partnerSlug}:${code}`;
    if (seenCodes.has(dedupeKey)) continue;
    seenCodes.add(dedupeKey);

    const basePartnerName =
      partnerNameBySlug.get(bo.partnerSlug) || bo.partnerSlug;
    const targetOfferId =
      offerIdBySlug.get(bo.partnerSlug) || fallbackOfferId;
    const parsed = parseDiscountScore(bo.offerHeadline || '', code);

    let estPrice: number | null = benchmarkPrice;
    if (typeof estPrice === 'number' && estPrice > 0) {
      if (parsed.pct) {
        estPrice = Math.max(
          0,
          Number((estPrice * (1 - parsed.pct / 100)).toFixed(2))
        );
      } else if (parsed.flat) {
        estPrice = Math.max(0, Number((estPrice - parsed.flat).toFixed(2)));
      }
    }

    couponTickets.push({
      key: `bank-${bo.id}-${code}`,
      providerSlug: bo.partnerSlug,
      providerName: `${basePartnerName} (${bo.bankOrNetwork})`,
      code,
      discountLabel: parsed.label,
      discountScore: parsed.score,
      estimatedAfterCode: estPrice,
      baseCurrency: benchmarkCurrency,
      expiresLabel: null,
      goHref: resolveDirectBookingHref(targetOfferId),
    });
  }

  couponTickets.sort((a, b) => b.discountScore - a.discountScore);

  return (
    <div className="mt-4 space-y-4">
      {/* Coupon Codes Strip */}
      {couponTickets.length > 0 && (
        <section
          aria-label={`Promo codes for ${decodeText(attractionName)}`}
          className="rounded-3xl border border-dashed border-orange-300 bg-orange-50/45 p-3.5 sm:p-4"
        >
          <div className="flex flex-nowrap gap-3 overflow-x-auto pb-1">
            {couponTickets.map((ticket) => (
              <div
                key={ticket.key}
                className="flex w-[285px] shrink-0 flex-col justify-between gap-2.5 rounded-2xl border-2 border-dashed border-orange-300 bg-white dark:bg-[#111827] p-3 shadow-2xs sm:w-[325px]"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <PartnerLogo
                      slug={ticket.providerSlug}
                      name={ticket.providerName}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-slate-900 dark:text-[#F8FAFC]">
                        {decodeText(ticket.providerName)}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          {ticket.discountLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(ticket.code)}
                    className="inline-flex max-w-[142px] shrink-0 items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-2 py-1 font-mono text-[11px] font-extrabold text-orange-800 transition hover:bg-orange-100"
                  >
                    {copiedCode === ticket.code ? (
                      <>
                        <Check className="h-3 w-3 shrink-0 text-emerald-600" />
                        <span className="truncate">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 shrink-0" />
                        <span className="truncate">{ticket.code}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-dashed border-slate-200 dark:border-white/10 pt-2 text-[11px]">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {typeof ticket.estimatedAfterCode === 'number' &&
                      ticket.estimatedAfterCode > 0 ? (
                      <span className="font-bold text-slate-800 dark:text-[#F8FAFC] tabular-nums">
                        Est. after code:{' '}
                        <span className="text-emerald-700">
                          {formatPrice(
                            ticket.estimatedAfterCode,
                            ticket.baseCurrency
                          )}
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        Apply code at checkout
                      </span>
                    )}
                    {ticket.expiresLabel && (
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-300">
                        <Calendar className="h-3 w-3 text-slate-500 dark:text-slate-300" />
                        {ticket.expiresLabel}
                      </span>
                    )}
                  </div>

                  {ticket.goHref && (
                    <a
                      href={ticket.goHref}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-orange-600"
                    >
                      <span>Book</span>
                      <ArrowRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Compare & Book Across OTAs */}
      {sortedDeals.length > 0 && (
        <section className="rounded-3xl border border-slate-200/90 bg-slate-50/70 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
              Compare &amp; Book Across OTAs
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-300">
              {sortedDeals.length}{' '}
              {sortedDeals.length === 1 ? 'partner' : 'partners'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {sortedDeals.map((deal) => (
              <div
                key={deal.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white dark:bg-[#111827] px-3.5 py-2.5 shadow-2xs"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <PartnerLogo
                    slug={deal.partnerSlug}
                    name={deal.partnerName}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-slate-900 dark:text-[#F8FAFC]">
                      {decodeText(deal.partnerName)}
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-300 tabular-nums">
                      {typeof deal.dealPrice === 'number' && deal.dealPrice > 0
                        ? formatPrice(deal.dealPrice, deal.currency)
                        : decodeText(deal.dealSummary) ||
                        'Compare packages & live rates'}
                    </div>
                  </div>
                </div>

                {resolveDirectBookingHref(deal.offerId) && (
                  <a
                    href={resolveDirectBookingHref(deal.offerId)!}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-orange-600"
                  >
                    <span>Book</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}