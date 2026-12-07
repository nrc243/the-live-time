'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Award,
  Calculator,
  CheckCircle2,
  CreditCard,
  Gift,
  Globe,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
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

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedUseCase !== 'all' ||
    selectedPerk !== 'all' ||
    selectedBank !== 'all' ||
    onlyLtf ||
    onlyZeroForex ||
    onlyProfitable;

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
    <div className="space-y-6">
      {/* Interactive Annual Spend Break-Even Simulator */}
      <div className="rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50/90 via-white to-indigo-50/70 p-4 shadow-xs sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
              <Calculator className="h-3.5 w-3.5" />
              <span>Smart Fee-Recovery Math &bull; No Milestone Needed</span>
            </span>
            <h2 className="mt-1.5 text-base font-extrabold text-slate-900 sm:text-lg">
              Test Your Annual Spend:{' '}
              <span className="text-orange-600">
                {formatInr(plannedAnnualSpend)} / year
              </span>{' '}
              <span className="text-xs font-semibold text-slate-500">
                (~{formatInr(plannedAnnualSpend / 12)}/mo)
              </span>
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              Slide your expected yearly card spend. We calculate the exact{' '}
              <strong className="text-slate-900">Break-Even Spend</strong>{' '}
              needed to recover each card&apos;s annual fee + 18% GST through
              regular rewards alone—without chasing high waiver milestones.
            </p>
          </div>

          <div className="flex flex-col gap-2 lg:min-w-[360px]">
            <input
              type="range"
              min={50000}
              max={1200000}
              step={25000}
              value={plannedAnnualSpend}
              onChange={(e) => setPlannedAnnualSpend(Number(e.target.value))}
              aria-label="Your planned annual credit card spend"
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-orange-200 accent-orange-600"
            />
            <div className="flex flex-wrap items-center justify-between gap-1">
              {SPEND_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPlannedAnnualSpend(preset)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    plannedAnnualSpend === preset
                      ? 'bg-orange-600 text-white'
                      : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {formatInr(preset)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Requirement & Complimentary Perks Filter Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search card name, bank, school fee, govt tax, golf, OTT..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3.5 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="card-bank-select" className="sr-only">
              Issuing Bank
            </label>
            <div className="relative">
              <CreditCard className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                id="card-bank-select"
                value={selectedBank}
                onChange={(e) => setSelectedBank(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-xs font-bold text-slate-800 focus:border-indigo-600 focus:bg-white focus:outline-none sm:text-sm"
              >
                <option value="all">
                  All Issuing Banks ({banks.length})
                </option>
                {banks.map(([bank, count]) => (
                  <option key={bank} value={bank}>
                    {bank} ({count})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-3">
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:border-indigo-600 focus:bg-white focus:outline-none sm:text-sm"
            >
              <option value="featured">Sort: Featured &amp; Popular</option>
              <option value="lowestOffset">
                Sort: Lowest Break-Even Spend
              </option>
              <option value="lowestFee">Sort: Lowest Annual Fee</option>
              <option value="rating">Sort: Highest Rating</option>
            </select>
          </div>
        </div>

        {/* Spend Requirement Filter Pills */}
        <div className="mt-3.5 border-t border-slate-100 pt-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Award className="h-3.5 w-3.5 text-indigo-600" />
            <span>Filter by Spend Requirement</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedUseCase('all')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                selectedUseCase === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Requirements
            </button>
            {REQUIREMENT_USE_CASES.map((uc) => (
              <button
                key={uc}
                type="button"
                onClick={() =>
                  setSelectedUseCase((prev) => (prev === uc ? 'all' : uc))
                }
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  selectedUseCase === uc
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {uc}
              </button>
            ))}
          </div>
        </div>

        {/* Complimentary Benefits Pills */}
        <div className="mt-3 border-t border-slate-100 pt-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Gift className="h-3.5 w-3.5 text-emerald-600" />
            <span>Filter by Complimentary Benefits</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedPerk('all')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                selectedPerk === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Any Perk
            </button>
            {COMPLIMENTARY_PERKS.map((perk) => (
              <button
                key={perk}
                type="button"
                onClick={() =>
                  setSelectedPerk((prev) => (prev === perk ? 'all' : perk))
                }
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  selectedPerk === perk
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                {perk}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Toggles & Reset */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyProfitable((p) => !p)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                onlyProfitable
                  ? 'bg-orange-600 text-white'
                  : 'bg-orange-50 text-orange-900 hover:bg-orange-100'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>
                Pays For Itself at {formatInr(plannedAnnualSpend)} (
                {profitableCount})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOnlyLtf((p) => !p)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                onlyLtf
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Lifetime Free Only</span>
            </button>

            <button
              type="button"
              onClick={() => setOnlyZeroForex((p) => !p)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                onlyZeroForex
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>0% Zero Forex</span>
            </button>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-bold text-orange-600 hover:underline"
            >
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 sm:text-sm">
        <p className="font-bold text-slate-800">
          Showing {filteredCards.length}{' '}
          {filteredCards.length === 1 ? 'credit card' : 'credit cards'}
        </p>
        <p className="text-xs text-slate-500">
          Open any card for its{' '}
          <strong className="text-slate-700">Reward Spend Calculator</strong>{' '}
          (Regular, Accelerated &amp; Fast-Track)
        </p>
      </div>

      {/* Credit Cards Grid */}
      {filteredCards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-slate-900">
            No credit cards match your selected filters
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try increasing your annual spend slider or clearing one of the
            filter pills.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCards.map((card) => {
            const isFeeRecovered =
              card.isLifetimeFree || plannedAnnualSpend >= card.feeOffsetSpend;
            const annualRewardValue =
              (plannedAnnualSpend / card.baseSpendUnit) *
              card.basePointsPerUnit *
              card.pointValueInr;
            const netValue = Math.round(
              annualRewardValue - card.annualFeeWithGst
            );

            return (
              <article
                key={card.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition hover:border-indigo-400 hover:shadow-md ${
                  card.isFeatured
                    ? 'border-indigo-200 ring-1 ring-indigo-100'
                    : 'border-slate-200'
                }`}
              >
                <div>
                  {/* Category & Rating Header */}
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-slate-900 px-2.5 py-0.5 font-extrabold text-white">
                        {card.cardCategory}
                      </span>
                      {card.isLifetimeFree && (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          Lifetime Free
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-extrabold text-amber-800">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      <span>{card.rating.toFixed(1)}</span>
                    </span>
                  </div>

                  {/* Clickable Card Visual + Title */}
                  <Link
                    href={`/${locale}/credit-cards/${card.slug}`}
                    className="group block"
                  >
                    <CreditCardVisual card={card} />

                    <h3 className="mt-3.5 text-lg font-extrabold text-slate-900 group-hover:text-indigo-700">
                      {card.name}
                    </h3>
                    <p className="text-xs font-semibold text-slate-500">
                      {card.issuerBank} &bull; {card.cardNetwork} &bull; Forex:{' '}
                      {card.forexMarkup}
                    </p>
                  </Link>

                  {/* Prominent "Best used for" Caption */}
                  <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs">
                    <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
                      <Sparkles className="h-3 w-3" />
                      <span>Best used for</span>
                    </div>
                    <p className="mt-0.5 font-semibold leading-relaxed text-slate-800">
                      {card.bestUsedFor}
                    </p>
                  </div>

                  {/* Break-Even Spend Box (Without Milestone) vs Official Waiver */}
                  <div className="mt-3 rounded-xl border border-orange-200 bg-orange-50/70 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-orange-900">
                        Break-Even Spend (No Milestone)
                      </span>
                      <span className="rounded bg-orange-600 px-2 py-0.5 text-[11px] font-black text-white tabular-nums">
                        {card.isLifetimeFree
                          ? '₹0 (LTF)'
                          : formatInr(card.feeOffsetSpend)}
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2 border-t border-orange-200/70 pt-2 text-[11px]">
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

                    {/* Live Simulator Verdict for User's Planned Spend */}
                    <div className="mt-2 border-t border-orange-200/70 pt-1.5 text-[11px]">
                      {card.isLifetimeFree ? (
                        <span className="font-bold text-emerald-700">
                          ✓ ₹0 Fee • ~+{formatInr(annualRewardValue)}/yr base
                          rewards at your spend
                        </span>
                      ) : isFeeRecovered ? (
                        <span className="font-bold text-emerald-700">
                          ✓ Fee Recovered at {formatInr(plannedAnnualSpend)}
                          {netValue > 0 ? ` (+${formatInr(netValue)} net)` : ''}
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-600">
                          Needs{' '}
                          <strong className="text-slate-900">
                            {formatInr(
                              card.feeOffsetSpend - plannedAnnualSpend
                            )}
                          </strong>{' '}
                          more spend to break even
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Complimentary Benefits Chips */}
                  {card.complimentaryBenefits.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {card.complimentaryBenefits.map((perk) => (
                        <span
                          key={perk}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
                        >
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          <span>{perk}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions: Spend Calculator Detail Page + Apply */}
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3.5">
                  <Link
                    href={`/${locale}/credit-cards/${card.slug}`}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
                  >
                    Reward Calculator
                  </Link>

                  <a
                    href={`/go/card/${card.id}`}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-indigo-700"
                  >
                    <span>Apply Now</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom Verification Timestamp Caption */}
      <div className="border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
        Card fees, reward rates, milestone rules, and complimentary benefits last
        verified &amp; updated on{' '}
        <strong className="text-slate-700">{latestUpdatedLabel}</strong>.
        Please confirm final terms on the issuing bank&apos;s portal before
        applying.
      </div>
    </div>
  );
}