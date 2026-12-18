'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Search,
  Copy,
  Check,
  ExternalLink,
  MapPin,
  Star,
  Lock,
  ClipboardList,
  CreditCard,
  Building2,
  Handshake,
  Sparkles,
  Info,
  Globe2,
  Layers,
  Ticket,
} from 'lucide-react';
import { Navbar, SUBCATEGORY_ITEMS } from './Navbar';
export interface PartnerDealOption {
  id: string;
  offerId: string;
  partnerName: string;
  partnerSlug: string;
  partnerType: 'direct' | 'affiliate';
  ticketTierName: string;
  originalPrice: string | null;
  dealPrice: string;
  currency: string;
  couponCode: string | null;
  dealSummary: string | null;
  isCardSpecific: boolean;
  cardExclusiveNote: string | null;
  isSample?: boolean;
}

export interface StackableCardOffer {
  id: string;
  partnerSlug: string | null;
  bankOrNetwork: string;
  cardType: string;
  offerHeadline: string;
  promoCode: string | null;
  minSpendAmount: number | null;
  minSpendCurrency: string;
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
export interface AttractionComparisonItem {
  id: string;
  name: string;
  attractionType: string;
  city: string;
  country: string;
  description: string | null;
  rating: string | null;
  ticketRequirements: string[];
  partnerDeals: PartnerDealOption[];
}

export function LandingClient({
  attractions,
  stackableCardOffers,
}: {
  attractions: AttractionComparisonItem[];
  stackableCardOffers: StackableCardOffer[];
}) {
  const tHero = useTranslations('Hero');
  const tFilters = useTranslations('Filters');
  const tAttr = useTranslations('Attraction');
  const tFooter = useTranslations('Footer');

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [promoOnly, setPromoOnly] = useState<boolean>(false);
  const [groupByCountry, setGroupByCountry] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Build available country list with counts
  const countryStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of attractions) {
      counts.set(item.country, (counts.get(item.country) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => a.country.localeCompare(b.country));
  }, [attractions]);

  // Filter attractions by subcategory, country, promo-only, and search text
  const filteredAttractions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attractions.filter((item) => {
      const matchesCategory =
        selectedCategory === 'all' || item.attractionType === selectedCategory;

      const matchesCountry =
        selectedCountry === 'all' || item.country === selectedCountry;

      const matchesPromo =
        !promoOnly || item.partnerDeals.some((p) => Boolean(p.couponCode));

      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.country.toLowerCase().includes(q) ||
        item.partnerDeals.some(
          (p) =>
            p.partnerName.toLowerCase().includes(q) ||
            (p.couponCode && p.couponCode.toLowerCase().includes(q))
        );

      return matchesCategory && matchesCountry && matchesPromo && matchesSearch;
    });
  }, [
    attractions,
    selectedCategory,
    selectedCountry,
    promoOnly,
    searchQuery,
  ]);

  // Group filtered attractions by country
  const groupedByCountry = useMemo(() => {
    const groups = new Map<
      string,
      { country: string; cities: Set<string>; items: AttractionComparisonItem[] }
    >();

    for (const item of filteredAttractions) {
      if (!groups.has(item.country)) {
        groups.set(item.country, {
          country: item.country,
          cities: new Set(),
          items: [],
        });
      }
      const entry = groups.get(item.country)!;
      entry.cities.add(item.city);
      entry.items.push(item);
    }

    return Array.from(groups.values());
  }, [filteredAttractions]);

  const copyToClipboard = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const renderAttractionCard = (attraction: AttractionComparisonItem) => {
    const generalPartnerSlugs = attraction.partnerDeals
      .filter((p) => !p.isCardSpecific)
      .map((p) => p.partnerSlug);

    const matchingCardOffers =
      generalPartnerSlugs.length > 0
        ? stackableCardOffers.filter(
          (c) =>
            c.partnerSlug === null ||
            generalPartnerSlugs.includes(c.partnerSlug)
        )
        : [];

    const visibleDeals = promoOnly
      ? attraction.partnerDeals.filter((d) => Boolean(d.couponCode))
      : attraction.partnerDeals;

    const categoryLabel = SUBCATEGORY_ITEMS.some(
      (s) => s.key === attraction.attractionType
    )
      ? tFilters(attraction.attractionType)
      : attraction.attractionType.replace('_', ' ');

    return (
      <article
        key={attraction.id}
        className="overflow-hidden rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] shadow-xs"
      >
        {/* Header & Ticket Requirements */}
        <div className="border-b border-slate-100 bg-slate-50/60 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 text-indigo-600">
              <MapPin className="h-3.5 w-3.5" />
              {attraction.city}, {attraction.country}
            </span>
            <span className="text-slate-300">•</span>
            <span className="rounded-md bg-white dark:bg-[#111827] px-2.5 py-0.5 text-slate-700 dark:text-slate-200 ring-1 ring-slate-200">
              {categoryLabel}
            </span>
            {attraction.rating && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-amber-700 ring-1 ring-amber-200">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {attraction.rating}
              </span>
            )}
          </div>

          <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-[#F8FAFC] sm:text-2xl">
            {attraction.name}
          </h3>
          {attraction.description && (
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {attraction.description}
            </p>
          )}

          {/* Ticket Requirements Box */}
          {attraction.ticketRequirements.length > 0 && (
            <div className="mt-5 rounded-2xl border border-slate-200/80 bg-white dark:bg-[#111827] p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                <ClipboardList className="h-4 w-4 text-indigo-600" />
                {tAttr('requirementsTitle')}
              </div>
              <ul className="mt-2.5 grid grid-cols-1 gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:grid-cols-2 lg:grid-cols-3">
                {attraction.ticketRequirements.map((req, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Multi-Partner Comparison Rows */}
        <div className="divide-y divide-slate-100 px-6 sm:px-8">
          {visibleDeals.map((deal) => {
            const convertedDeal = formatPrice(Number(deal.dealPrice), deal.currency);
            const convertedOriginal = deal.originalPrice
              ? formatPrice(Number(deal.originalPrice), deal.currency)
              : null;

            return (
              <div
                key={deal.id}
                className="flex flex-col justify-between gap-4 py-5 lg:flex-row lg:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
                      {deal.partnerName}
                    </span>
                    {deal.partnerType === 'direct' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20">
                        <Building2 className="h-3 w-3" />
                        {tAttr('directBadge')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 ring-1 ring-inset ring-purple-600/20">
                        <Handshake className="h-3 w-3" />
                        {tAttr('affiliateBadge')}
                      </span>
                    )}
                    {deal.isCardSpecific && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20">
                        {tAttr('cardSpecificBadge')}
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300">
                    {deal.ticketTierName}
                    {deal.dealSummary ? ` — ${deal.dealSummary}` : ''}
                  </p>

                  {deal.isCardSpecific && deal.cardExclusiveNote && (
                    <p className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                      <Info className="h-3.5 w-3.5 shrink-0" />
                      {deal.cardExclusiveNote} {tAttr('cannotStackNote')}
                    </p>
                  )}
                </div>

                {/* Coupon Code + Converted Price + Outbound Redirect */}
                <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                  {deal.couponCode && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(deal.couponCode!)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/70 px-3 py-1.5 font-mono text-xs font-bold text-indigo-900 transition hover:bg-indigo-100"
                    >
                      {deal.couponCode}
                      {copiedCode === deal.couponCode ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-indigo-600" />
                      )}
                    </button>
                  )}

                  <div className="text-right">
                    {convertedOriginal && (
                      <span className="block font-mono text-xs text-slate-500 dark:text-slate-300 line-through">
                        {convertedOriginal}
                      </span>
                    )}
                    <span className="font-mono text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                      {Number(convertedDeal)}
                    </span>
                    {convertedDeal && (
                      <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-300">
                        {tAttr('billedIn', {
                          currency: deal.currency,
                          amount: deal.dealPrice,
                        })}
                      </span>
                    )}
                  </div>

                  {deal.isSample ? (
                    <span className="rounded-xl bg-slate-100 dark:bg-[#1E293B] px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {tAttr('previewLink')}
                    </span>
                  ) : (
                    <a
                      href={`/go/${deal.offerId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-600"
                    >
                      {tAttr('continueTo', { partner: deal.partnerName })}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Stackable Credit / Debit Card Offers */}
        {matchingCardOffers.length > 0 && (
          <div className="border-t border-emerald-100 bg-emerald-50/50 px-6 py-4 sm:px-8">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
              <CreditCard className="h-4 w-4 shrink-0 text-emerald-600" />
              {tAttr('stackableTitle')}
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {matchingCardOffers.map((cardOffer) => {
                const convertedMinSpend = cardOffer.minSpendAmount
                  ? formatPrice(
                    cardOffer.minSpendAmount,
                    cardOffer.minSpendCurrency
                  )
                  : null;

                return (
                  <div
                    key={cardOffer.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-white dark:bg-[#111827] px-3.5 py-2.5 text-xs"
                  >
                    <div className="leading-relaxed">
                      <span className="font-bold text-slate-900 dark:text-[#F8FAFC]">
                        {cardOffer.bankOrNetwork}:{' '}
                      </span>
                      <span className="text-slate-700">
                        {cardOffer.offerHeadline}
                      </span>
                      {convertedMinSpend && (
                        <span className="ml-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-300">
                          ({tAttr('minSpend', { amount: convertedMinSpend })})
                        </span>
                      )}
                    </div>

                    {cardOffer.promoCode && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(cardOffer.promoCode!)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
                      >
                        {cardOffer.promoCode}
                        {copiedCode === cardOffer.promoCode ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onSelectPromoOnly={setPromoOnly}
      />

      {/* HERO BANNER */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white dark:bg-[#111827]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px] opacity-60" />
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold leading-relaxed text-indigo-700">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {tHero('badge')}
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] sm:text-5xl">
              {tHero('titleStart')}{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-sky-600 bg-clip-text text-transparent">
                {tHero('titleHighlight')}
              </span>
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              {tHero('subtitle')}
            </p>

            {/* Search Input */}
            <div className="mx-auto mt-7 max-w-2xl">
              <div className="flex items-center rounded-2xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] p-2 shadow-md shadow-slate-200/50 focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10">
                <Search className="ml-3 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-300" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tHero('searchPlaceholder')}
                  className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 dark:text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="mr-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 dark:text-slate-300 hover:bg-slate-100"
                  >
                    {tHero('clear')}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN COMPARISON LISTINGS */}
      <main
        id="deals"
        className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
      >
        {/* Row 1: Subcategory Filter Pills */}
        <div className="space-y-4 border-b border-slate-200 dark:border-white/10 pb-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`rounded-full px-4 py-2 text-xs font-semibold leading-relaxed transition ${selectedCategory === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
            >
              {tFilters('all')}
            </button>

            {SUBCATEGORY_ITEMS.map(({ key, icon: Icon }) => {
              const active = selectedCategory === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategory(key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold leading-relaxed transition ${active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:border-indigo-300 hover:text-indigo-700'
                    }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {tFilters(key)}
                </button>
              );
            })}
          </div>

          {/* Row 2: Country Grouping Pills + View Controls */}
          <div className="flex flex-col justify-between gap-3 pt-1 lg:flex-row lg:items-center">
            {/* Country Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-300">
                <Globe2 className="h-3.5 w-3.5 text-indigo-600" />
              </span>
              <button
                type="button"
                onClick={() => setSelectedCountry('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${selectedCountry === 'all'
                  ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                  : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 ring-1 ring-slate-200 hover:bg-slate-50'
                  }`}
              >
                {tFilters('allCountries')} ({attractions.length})
              </button>

              {countryStats.map(({ country, count }) => {
                const active = selectedCountry === country;
                return (
                  <button
                    key={country}
                    type="button"
                    onClick={() => setSelectedCountry(country)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${active
                      ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                      : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 ring-1 ring-slate-200 hover:bg-slate-50'
                      }`}
                  >
                    {country} ({count})
                  </button>
                );
              })}
            </div>

            {/* Right Controls: Promo Codes Toggle, Group-by-Country Toggle & Count */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPromoOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${promoOnly
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                  }`}
              >
                <Ticket className="h-3.5 w-3.5" />
                {tFilters('promoOnly')}
              </button>

              {selectedCountry === 'all' && (
                <button
                  type="button"
                  onClick={() => setGroupByCountry((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${groupByCountry
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                    }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  {tFilters('groupByCountry')}
                </button>
              )}

              <span className="text-xs font-medium text-slate-500 dark:text-slate-300">
                {tFilters('showingCount', { count: filteredAttractions.length })}
              </span>
            </div>
          </div>
        </div>

        {/* Attraction Listings: Empty State / Country-Grouped / Flat */}
        {filteredAttractions.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] p-12 text-center">
            <p className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
              {tFilters('showingCount', { count: 0 })}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedCountry('all');
                setPromoOnly(false);
                setSearchQuery('');
              }}
              className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {tFilters('resetFilters')}
            </button>
          </div>
        ) : groupByCountry && selectedCountry === 'all' ? (
          <div className="mt-8 space-y-12">
            {groupedByCountry.map((group) => (
              <section key={group.country} className="space-y-5">
                {/* Country Group Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-5 py-3.5 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Globe2 className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                        {group.country}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-300">
                        {Array.from(group.cities).join(' • ')}
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full bg-slate-100 dark:bg-[#1E293B] px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {tFilters('countryExperiences', {
                      count: group.items.length,
                    })}
                  </span>
                </div>

                {/* Cards inside this Country */}
                <div className="space-y-6">
                  {group.items.map((item) => renderAttractionCard(item))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {filteredAttractions.map((item) => renderAttractionCard(item))}
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 dark:text-slate-300 sm:flex-row sm:px-6 lg:px-8">
          <div>
            <span className="font-bold text-slate-900 dark:text-[#F8FAFC]">The Live Time</span> —{' '}
            {tFooter('tagline')}
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              {tFooter('allowlisted')}
            </span>
            <span>© 2026 thelivetime.com</span>
          </div>
        </div>
      </footer>
    </div>
  );
}