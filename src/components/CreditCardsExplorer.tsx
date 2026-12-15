'use client';

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUpRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Gift,
  Globe,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  TrendingUp, Eye } from 'lucide-react';
import type { CreditCardItem } from '@/lib/credit-card-types';
import { CreditCardVisual } from '@/components/CreditCardVisual';

const REQUIREMENT_USE_CASES = [
  'Travel',
  'Fuel Cost',
  'Forex Spends',
  'Govt. Spends',
  'Education Fee',
  'School Fee',
  'Shopping',
  'Cashback',
  'Airline Miles',
  'Reward Points',
  'Hotel Stays',
  'UPI',
];

const COMPLIMENTARY_PERKS = [
  'OTT',
  'SPA',
  'Golf',
  'Insurance',
  'Airport Transfers',
  'Medical Checkups',
  'Airport Lounge',
  'Railway Lounge',
  'Hotel Membership',
];

const SPEND_PRESETS = [100000, 250000, 400000, 600000, 1000000];

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

function decodeTagEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&(apos|#039|#39);/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .trim();
}

function getPrimaryCategoryTags(rawCategory: string): string[] {
  const cleaned = decodeTagEntities(rawCategory || '');
  if (!cleaned) return [];
  const parts = cleaned
    .split(/\s*(?:,|&|\/)\s*/g)
    .map((p) => p.replace(/^\(+|\)+$/g, '').trim())
    .filter(Boolean);

  const unique: string[] = [];
  for (const part of parts) {
    if (!unique.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      unique.push(part);
    }
    if (unique.length === 2) break;
  }
  return unique.length > 0 ? unique : [cleaned];
}
export function CreditCardsExplorer({
  initialCards,
  locale,
}: {
  initialCards: CreditCardItem[];
  locale: string;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUseCase, setSelectedUseCase] = useState('all');
  const [selectedPerk, setSelectedPerk] = useState('all');
  const [selectedBank, setSelectedBank] = useState('all');
  const [onlyLtf, setOnlyLtf] = useState(false);
  const [onlyZeroForex, setOnlyZeroForex] = useState(false);
  const [onlyProfitable, setOnlyProfitable] = useState(false);
  const [plannedAnnualSpend, setPlannedAnnualSpend] = useState<number>(300000);
  const [showSimulator, setShowSimulator] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [detailClicks, setDetailClicks] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('tlt_detail_clicks_v1') || '{}');
      if (saved && typeof saved === 'object') setDetailClicks(saved);
    } catch {
      // ignore
    }
  }, []);

  const recordDetailClick = (key: string) => {
    setDetailClicks((prev) => {
      const next = { ...prev, [key]: (prev[key] || 0) + 1 };
      try {
        localStorage.setItem('tlt_detail_clicks_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [sortBy, setSortBy] = useState<
    'featured' | 'lowestOffset' | 'lowestFee' | 'rating'
  >('featured');

  const banks = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of initialCards) {
      counts.set(c.issuerBank, (counts.get(c.issuerBank) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [initialCards]);

  const profitableCount = useMemo(
    () =>
      initialCards.filter(
        (c) => c.isLifetimeFree || plannedAnnualSpend >= c.feeOffsetSpend
      ).length,
    [initialCards, plannedAnnualSpend]
  );

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = initialCards.filter((c) => {
      if (selectedBank !== 'all' && c.issuerBank !== selectedBank) {
        return false;
      }
      if (
        selectedUseCase !== 'all' &&
        !c.useCases.some(
          (u) => u.toLowerCase() === selectedUseCase.toLowerCase()
        )
      ) {
        return false;
      }
      if (
        selectedPerk !== 'all' &&
        !c.complimentaryBenefits.some(
          (p) => p.toLowerCase() === selectedPerk.toLowerCase()
        )
      ) {
        return false;
      }
      if (onlyLtf && !c.isLifetimeFree) return false;
      if (onlyZeroForex && !c.forexMarkup.startsWith('0%')) return false;
      if (
        onlyProfitable &&
        !c.isLifetimeFree &&
        plannedAnnualSpend < c.feeOffsetSpend
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          c.name,
          c.issuerBank,
          c.cardCategory,
          c.bestUsedFor,
          ...c.useCases,
          ...c.complimentaryBenefits,
          ...c.keyFeatures,
          c.exclusionsNotes || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'lowestOffset') {
      sorted.sort((a, b) => a.feeOffsetSpend - b.feeOffsetSpend);
    } else if (sortBy === 'lowestFee') {
      sorted.sort((a, b) => a.annualFee - b.annualFee);
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating);
    }
    return sorted;
  }, [
    initialCards,
    searchQuery,
    selectedUseCase,
    selectedPerk,
    selectedBank,
    onlyLtf,
    onlyZeroForex,
    onlyProfitable,
    plannedAnnualSpend,
    sortBy,
  ]);

  const latestUpdatedLabel = useMemo(() => {
    if (initialCards.length === 0) return 'December 8, 2026';
    const maxTs = Math.max(
      ...initialCards.map((c) => new Date(c.lastVerifiedAt).getTime() || 0)
    );
    return new Date(maxTs || Date.now()).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [initialCards]);

  const activeFilterCount =
    (selectedUseCase !== 'all' ? 1 : 0) +
    (selectedPerk !== 'all' ? 1 : 0) +
    (selectedBank !== 'all' ? 1 : 0) +
    (onlyLtf ? 1 : 0) +
    (onlyZeroForex ? 1 : 0) +
    (onlyProfitable ? 1 : 0);

  const hasActiveFilters = searchQuery.trim() !== '' || activeFilterCount > 0;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedUseCase('all');
    setSelectedPerk('all');
    setSelectedBank('all');
    setOnlyLtf(false);
    setOnlyZeroForex(false);
    setOnlyProfitable(false);
    setSortBy('featured');
  };

  return (
    <div className="space-y-4">
      {/* Compact Single-Bar Controls so Credit Cards appear immediately above the fold */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-3 shadow-xs sm:p-3.5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-12">
          {/* Search */}
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search card, bank, school fee, golf..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2 pr-3 pl-9 text-xs font-medium text-slate-900 dark:text-[#F8FAFC] placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          {/* Spend Requirement Dropdown */}
          <div className="lg:col-span-3">
            <label htmlFor="card-requirement-select" className="sr-only">
              Spend Requirement
            </label>
            <select
              id="card-requirement-select"
              value={selectedUseCase}
              onChange={(e) => setSelectedUseCase(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] focus:border-indigo-600 focus:bg-white focus:outline-none sm:text-sm"
            >
              <option value="all">Spend Need: All Categories</option>
              {REQUIREMENT_USE_CASES.map((uc) => (
                <option key={uc} value={uc}>
                  Best for: {uc}
                </option>
              ))}
            </select>
          </div>

          {/* Complimentary Perk Dropdown */}
          <div className="lg:col-span-3">
            <label htmlFor="card-perk-select" className="sr-only">
              Complimentary Benefit
            </label>
            <select
              id="card-perk-select"
              value={selectedPerk}
              onChange={(e) => setSelectedPerk(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] focus:border-indigo-600 focus:bg-white focus:outline-none sm:text-sm"
            >
              <option value="all">Complimentary Perk: Any</option>
              {COMPLIMENTARY_PERKS.map((perk) => (
                <option key={perk} value={perk}>
                  Perk: {perk}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Dropdown */}
          <div className="lg:col-span-2">
            <label htmlFor="card-sort-select" className="sr-only">
              Sort Credit Cards
            </label>
            <select
              id="card-sort-select"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | 'featured'
                    | 'lowestOffset'
                    | 'lowestFee'
                    | 'rating'
                )
              }
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] focus:border-indigo-600 focus:bg-white focus:outline-none sm:text-sm"
            >
              <option value="featured">Sort: Featured</option>
              <option value="lowestOffset">Lowest Break-Even</option>
              <option value="lowestFee">Lowest Fee</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {/* Single Horizontal Quick-Action Strip */}
        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 pt-2.5 text-xs no-scrollbar">
          <button
            type="button"
            onClick={() => setShowSimulator((p) => !p)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-bold transition ${
              showSimulator
                ? 'bg-orange-600 text-white'
                : 'bg-orange-50 text-orange-800 ring-1 ring-inset ring-orange-200 hover:bg-orange-100'
            }`}
          >
            <Calculator className="h-3.5 w-3.5" />
            <span>Spend Simulator ({formatInr(plannedAnnualSpend)}/yr)</span>
            {showSimulator ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setOnlyLtf((p) => !p)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold transition ${
              onlyLtf
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Lifetime Free</span>
          </button>

          <button
            type="button"
            onClick={() => setOnlyZeroForex((p) => !p)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold transition ${
              onlyZeroForex
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>0% Forex</span>
          </button>

          <button
            type="button"
            onClick={() => setShowMoreFilters((p) => !p)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold transition ${
              showMoreFilters || selectedBank !== 'all' || onlyProfitable
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Bank &amp; Pills
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto shrink-0 font-bold text-orange-600 hover:underline"
            >
              Reset
            </button>
          )}
        </div>

        {/* Expandable Annual Spend Break-Even Simulator Drawer */}
        {showSimulator && (
          <div className="mt-3 rounded-xl border border-orange-200 dark:border-orange-500/30 bg-orange-50/70 dark:bg-orange-950/45 p-3.5">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-[#F8FAFC] sm:text-sm">
                  Your Annual Card Spend:{' '}
                  <span className="text-orange-600">
                    {formatInr(plannedAnnualSpend)}/yr
                  </span>{' '}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-300">
                    (~{formatInr(plannedAnnualSpend / 12)}/mo)
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                  See which cards recover their annual fee + GST at your spend
                  level without needing high waiver milestones.
                </p>
              </div>

              <div className="flex flex-col gap-2 lg:min-w-[360px]">
                <input
                  type="range"
                  min={50000}
                  max={1200000}
                  step={25000}
                  value={plannedAnnualSpend}
                  onChange={(e) =>
                    setPlannedAnnualSpend(Number(e.target.value))
                  }
                  aria-label="Your planned annual credit card spend"
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-orange-200 accent-orange-600"
                />
                <div className="flex flex-wrap items-center justify-between gap-1">
                  {SPEND_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPlannedAnnualSpend(preset)}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                        plannedAnnualSpend === preset
                          ? 'bg-orange-600 text-white'
                          : 'bg-white dark:bg-[#1E293B] text-slate-700 dark:text-slate-200 ring-1 ring-inset ring-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {formatInr(preset)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-2.5 border-t border-orange-200/70 pt-2.5">
              <button
                type="button"
                onClick={() => setOnlyProfitable((p) => !p)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  onlyProfitable
                    ? 'bg-orange-600 text-white'
                    : 'bg-white dark:bg-[#1E293B] text-orange-900 dark:text-orange-200 ring-1 ring-inset ring-orange-200 hover:bg-orange-100'
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                <span>
                  Show Only Cards That Pay For Themselves at{' '}
                  {formatInr(plannedAnnualSpend)} ({profitableCount})
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Expandable Issuing Bank & Quick Pills Drawer */}
        {showMoreFilters && (
          <div className="mt-3 space-y-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 p-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-600 dark:text-slate-300">Issuing Bank:</span>
              <select
                value={selectedBank}
                onChange={(e) => setSelectedBank(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-2.5 py-1.5 font-bold text-slate-800 dark:text-[#F8FAFC]"
              >
                <option value="all">All Banks ({banks.length})</option>
                {banks.map(([bank, count]) => (
                  <option key={bank} value={bank}>
                    {bank} ({count})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1.5 font-bold text-slate-600 dark:text-slate-300">
                Spend Requirements:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {REQUIREMENT_USE_CASES.map((uc) => (
                  <button
                    key={uc}
                    type="button"
                    onClick={() =>
                      setSelectedUseCase((prev) => (prev === uc ? 'all' : uc))
                    }
                    className={`rounded-full px-2.5 py-1 font-semibold transition ${
                      selectedUseCase === uc
                        ? 'bg-blue-600 text-white'
                        : 'bg-white dark:bg-[#1E293B] text-slate-700 dark:text-slate-200 ring-1 ring-inset ring-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {uc}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center gap-1 font-bold text-slate-600 dark:text-slate-300">
                <Gift className="h-3.5 w-3.5 text-emerald-600" />
                <span>Complimentary Perks:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COMPLIMENTARY_PERKS.map((perk) => (
                  <button
                    key={perk}
                    type="button"
                    onClick={() =>
                      setSelectedPerk((prev) => (prev === perk ? 'all' : perk))
                    }
                    className={`rounded-full px-2.5 py-1 font-semibold transition ${
                      selectedPerk === perk
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 text-emerald-900 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    {perk}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact Results Status Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
        <p className="font-bold text-slate-800 dark:text-[#F8FAFC]">
          Showing {filteredCards.length}{' '}
          {filteredCards.length === 1 ? 'credit card' : 'credit cards'}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-300">
          Click <strong className="text-slate-700">View Details</strong> on any
          card for its interactive Reward Points Spend Calculator
        </p>
      </div>

      {/* Credit Cards Grid — Highlighted Immediately Above the Fold */}
      {filteredCards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] p-12 text-center">
          <p className="text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
            No credit cards match your selected filters
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
            Try resetting your filters or adjusting the annual spend simulator.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredCards.map((card) => {
            const effectiveFeeWithGst = card.isLifetimeFree
              ? 0
              : card.annualFeeWithGst > 0
                ? card.annualFeeWithGst
                : Math.round(card.annualFee * 1.18);
            const baseRatePerRupee =
              card.baseSpendUnit > 0
                ? (card.basePointsPerUnit * card.pointValueInr) / card.baseSpendUnit
                : 0;
            const effectiveOffsetSpend = card.isLifetimeFree
              ? 0
              : card.feeOffsetSpend > 0
                ? card.feeOffsetSpend
                : baseRatePerRupee > 0 && effectiveFeeWithGst > 0
                  ? Math.ceil(effectiveFeeWithGst / baseRatePerRupee)
                  : 0;
            const isFeeWaived =
              card.isLifetimeFree ||
              (card.feeWaiverSpend > 0 && plannedAnnualSpend >= card.feeWaiverSpend);
            const isFeeRecovered =
              isFeeWaived ||
              (effectiveOffsetSpend > 0 && plannedAnnualSpend >= effectiveOffsetSpend);
            const annualRewardValue = plannedAnnualSpend * baseRatePerRupee;
            const effectiveFeeCost = isFeeWaived ? 0 : effectiveFeeWithGst;
            const netValue = Math.round(annualRewardValue - effectiveFeeCost);

            return (
              <article
                key={card.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white dark:bg-[#111827] p-4 shadow-xs transition hover:border-indigo-400 hover:shadow-md sm:p-5 ${
                  card.isFeatured
                    ? 'border-indigo-200 ring-1 ring-indigo-100'
                    : 'border-slate-200'
                }`}
              >
                <div>
                  {/* Category & Rating Header */}
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex flex-nowrap items-center gap-1.5 overflow-hidden">
                      {getPrimaryCategoryTags(card.cardCategory).map((tag) => (
                        <span
                          key={tag}
                          className="whitespace-nowrap shrink-0 rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-extrabold leading-tight text-white"
                        >
                          {tag}
                        </span>
                      ))}
                      {card.isLifetimeFree && (
                        <span className="whitespace-nowrap shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold leading-tight text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          LTF
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md border border-blue-200/80 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-[#60A5FA] dark:border-sky-500/30 dark:bg-sky-950/70 dark:text-sky-300" title="Detail views"><span>{detailClicks[`card:${card.id}`] ?? 0}</span><Eye className="h-3 w-3" /></span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-extrabold text-amber-800 dark:text-amber-200 dark:bg-amber-950/60 dark:text-amber-300">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        <span>{card.rating.toFixed(1)}</span>
                      </span>
                    </div>
                  </div>

                  {/* Clickable Card Visual + Title */}
                  <Link
                    href={`/${locale}/credit-cards/${card.slug}`}
                    onClick={() => recordDetailClick(`card:${card.id}`)}
                    className="group block"
                  >
                    <CreditCardVisual card={card} />

                    <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] group-hover:text-indigo-700 dark:text-indigo-300 sm:text-lg">
                      {card.name}
                    </h3>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">
                      {card.issuerBank} &bull; {card.cardNetwork} &bull; Forex:{' '}
                      {card.forexMarkup}
                    </p>
                  </Link>

                  {/* Prominent "Best used for" Caption */}
                  <div className="mt-2.5 rounded-xl border border-indigo-100 dark:border-indigo-500/25 bg-indigo-50/70 dark:bg-indigo-950/45 dark:bg-indigo-950/45 p-2.5 text-xs">
                    <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                      <Sparkles className="h-3 w-3" />
                      <span>Best used for</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 font-semibold leading-relaxed text-slate-800 dark:text-[#F8FAFC]">
                      {(card.bestUsedFor || '').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")}
                    </p>
                  </div>

                  {/* Break-Even Spend Box (Without Milestone) vs Official Waiver */}
                  <div className="mt-2.5 rounded-xl border border-orange-200 dark:border-orange-500/30 bg-orange-50/70 dark:bg-orange-950/45 p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-orange-900 dark:text-orange-200">
                        Break-Even Spend (No Milestone)
                      </span>
                      <span className="rounded bg-orange-600 px-2 py-0.5 text-[11px] font-black text-white tabular-nums">
                        {card.isLifetimeFree ? '₹0 (LTF)' : effectiveOffsetSpend > 0 ? formatInr(effectiveOffsetSpend) : 'N/A'}
                      </span>
                    </div>

                    <div className="mt-1.5 grid grid-cols-2 gap-2 border-t border-orange-200/70 dark:border-orange-500/25 pt-1.5 text-[11px]">
                      <div>
                        <span className="text-slate-500">Annual Fee:</span>{' '}
                        <strong className="text-slate-900">
                          {card.annualFee === 0
                            ? '₹0'
                            : `₹${card.annualFee.toLocaleString('en-IN')} + GST`}
                        </strong>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500">Waiver Spend:</span>{' '}
                        <strong className="text-slate-900">
                          {card.feeWaiverSpend > 0
                            ? formatInr(card.feeWaiverSpend)
                            : card.isLifetimeFree
                              ? '₹0'
                              : 'N/A'}
                        </strong>
                      </div>
                    </div>

                    {showSimulator && (
                      <div className="mt-1.5 border-t border-orange-200/70 dark:border-orange-500/25 pt-1.5 text-[11px]">
                        {card.isLifetimeFree ? (
                          <span className="font-bold text-emerald-700">
                            ✓ ₹0 Fee • ~+{formatInr(annualRewardValue)}/yr base
                            rewards
                          </span>
                        ) : isFeeWaived ? (
                          <span className="font-bold text-emerald-700">
                            ✓ Fee Waived at {formatInr(plannedAnnualSpend)}
                            {netValue > 0 ? ` (+${formatInr(netValue)}/yr base)` : ''}
                          </span>
                        ) : isFeeRecovered ? (
                          <span className="font-bold text-emerald-700">
                            ✓ Fee Recovered at {formatInr(plannedAnnualSpend)}
                            {netValue > 0 ? ` (+${formatInr(netValue)} net)` : ''}
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            Needs{' '}
                            <strong className="text-slate-900">
                              {formatInr(
                                Math.max(0, effectiveOffsetSpend - plannedAnnualSpend)
                              )}
                            </strong>{' '}
                            more spend to break even
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Complimentary Benefits Chips */}
                  {card.complimentaryBenefits.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {card.complimentaryBenefits.map((perk) => (
                        <span
                          key={perk}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200"
                        >
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          <span>{perk}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Conditional Coupon Code (hidden when empty or not applicable) */}
                {Boolean(card.couponCode && card.couponCode.trim()) && (
                  <div className="mt-2.5 flex items-center justify-between rounded-lg border border-dashed border-amber-300 dark:border-amber-500/35 bg-amber-50/80 dark:bg-amber-950/50 dark:bg-amber-950/50 px-2.5 py-1.5 text-[11px]">
                    <span className="font-semibold text-amber-800 dark:text-amber-200">Promo Code</span>
                    <code className="font-mono font-bold text-amber-950 dark:text-amber-100">{card.couponCode?.trim()}</code>
                  </div>
                )}

                {/* Actions: View Details + Conditional Affiliate/External Link */}
                {(() => {
                  const isAttraction = card.itemType === 'attraction';
                  const detailHref = isAttraction
                    ? `/${locale}/attractions/${card.slug}`
                    : `/${locale}/credit-cards/${card.slug}`;
                  const externalHref = isAttraction
                    ? (card.affiliateUrl || card.officialUrl || null)
                    : `/go/card/${card.id}`;
                  const hasExternal = Boolean(externalHref);
                  return (
                    <div className={`mt-3.5 grid gap-2 border-t border-slate-100 pt-3 ${hasExternal ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <Link
                        href={detailHref}
                        onClick={() => recordDetailClick(`${isAttraction ? 'attraction' : 'card'}:${card.id}`)}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] transition hover:bg-slate-100"
                      >
                        View Details
                      </Link>

                      {hasExternal && externalHref && (
                        <a
                          href={externalHref}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          className="inline-flex items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-blue-700"
                        >
                          <span>{isAttraction ? 'Book / Explore' : 'Apply Now'}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  );
                })()}
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom Verification Timestamp Caption */}
      <div className="border-t border-slate-200 dark:border-white/10 pt-4 text-center text-xs text-slate-500 dark:text-slate-300">
        Card fees, reward rates, milestone rules, and complimentary benefits last
        verified &amp; updated on{' '}
        <strong className="text-slate-700">{latestUpdatedLabel}</strong>.
        Please confirm final terms on the issuing bank&apos;s portal before
        applying.
      </div>
    </div>
  );
}