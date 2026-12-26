'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  Smartphone,
  Star,
  Wallet,
} from 'lucide-react';
import type { BankingInstitutionItem } from '@/lib/banking-types';
import { AdChunkedGrid } from '@/components/AdChunkedGrid';
const horizontalSlotId = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HZ_ID ?? '';
const BANK_CATEGORIES = [
  'Public Sector Bank',
  'Private Bank',
  'Neo Bank',
  'Small Finance Bank',
  'Payments Bank',
  'Co-operative Bank',
  'Foreign Bank',
];

const BALANCE_PRESETS = [50000, 100000, 250000, 500000, 1000000];

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

function getDomainFavicon(websiteUrl: string | null): string | null {
  if (!websiteUrl) return null;
  try {
    const host = new URL(websiteUrl).hostname.replace(/^www\./i, '');
    return host
      ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`
      : null;
  } catch {
    return null;
  }
}

export function BankBrandBanner({
  bank,
  compact = false,
}: {
  bank: BankingInstitutionItem;
  compact?: boolean;
}) {
  const [stage, setStage] = useState<'primary' | 'favicon' | 'monogram'>(
    bank.logoUrl ? 'primary' : 'favicon'
  );

  const faviconUrl = useMemo(
    () => getDomainFavicon(bank.websiteUrl),
    [bank.websiteUrl]
  );

  if (compact) {
    if (stage === 'primary' && bank.logoUrl) {
      return (
        <div
          data-card-art
          className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-1.5 dark:border-white/10"
        >
          <img
            src={bank.logoUrl}
            alt={`${bank.name} logo`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setStage(faviconUrl ? 'favicon' : 'monogram')}
            className="h-full w-full object-contain"
          />
        </div>
      );
    }

    if (stage === 'favicon' && faviconUrl) {
      return (
        <div
          data-card-art
          className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-1.5 dark:border-white/10"
        >
          <img
            src={faviconUrl}
            alt={`${bank.name} logo`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setStage('monogram')}
            className="h-full w-full object-contain"
          />
        </div>
      );
    }

    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 font-mono text-xs font-black text-indigo-300 dark:bg-[#1E293B]">
        {bank.name
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0])
          .join('')
          .toUpperCase()}
      </div>
    );
  }

  if (stage === 'primary' && bank.logoUrl) {
    return (
      <div
        data-card-art
        className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-1.5 dark:border-white/10"
      >
        <img
          src={bank.logoUrl}
          alt={`${bank.name} official logo`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setStage(faviconUrl ? 'favicon' : 'monogram')}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  if (stage === 'favicon' && faviconUrl) {
    return (
      <div
        data-card-art
        className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-1.5 dark:border-white/10"
      >
        <img
          src={faviconUrl}
          alt={`${bank.name} logo`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setStage('monogram')}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 font-mono text-xs font-black text-indigo-300 dark:bg-[#1E293B]">
      {bank.name
        .split(/\s+/)
        .slice(0, 3)
        .map((w) => w[0])
        .join('')
        .toUpperCase()}
    </div>
  );
}

export function BankingExplorer({
  initialBanks,
  locale,
}: {
  initialBanks: BankingInstitutionItem[];
  locale: string;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [onlyScheduled, setOnlyScheduled] = useState(false);
  const [onlyDigital, setOnlyDigital] = useState(false);
  const [onlyZeroBalance, setOnlyZeroBalance] = useState(false);
  const [sortBy, setSortBy] = useState<
    'featured' | 'interest' | 'minBalance' | 'branches' | 'rating'
  >('featured');
  const [calcBalance, setCalcBalance] = useState<number>(100000);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('tlt_detail_clicks_v1') || '{}');
      if (!saved || typeof saved !== 'object') {
        localStorage.setItem('tlt_detail_clicks_v1', JSON.stringify({}));
      }
    } catch {
      // ignore
    }
  }, []);

  const recordDetailClick = (key: string) => {
    try {
      const prev = JSON.parse(localStorage.getItem('tlt_detail_clicks_v1') || '{}');
      const next = { ...(prev && typeof prev === 'object' ? prev : {}), [key]: ((prev?.[key] as number) || 0) + 1 };
      localStorage.setItem('tlt_detail_clicks_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const partnerSavingsBanks = useMemo(
    () => initialBanks.filter((b) => Boolean(b.affiliateUrl)),
    [initialBanks]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of initialBanks) {
      map.set(b.bankCategory, (map.get(b.bankCategory) || 0) + 1);
    }
    return map;
  }, [initialBanks]);

  const filteredBanks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = initialBanks.filter((b) => {
      if (
        selectedCategory !== 'all' &&
        b.bankCategory.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (onlyScheduled && !b.isScheduled) return false;
      if (onlyDigital && !b.isDigitalOnly) return false;
      if (onlyZeroBalance && !b.isZeroBalance) return false;

      if (q) {
        const haystack = [
          b.name,
          b.bankCategory,
          b.headOffice,
          b.heroProductName,
          b.heroProductSummary || '',
          b.interestRateLabel,
          b.minBalanceLabel,
          ...b.keyHighlights,
          ...b.productsOffered.map((p) => `${p.category} ${p.name}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'interest') {
      sorted.sort((a, b) => b.interestRateMax - a.interestRateMax);
    } else if (sortBy === 'minBalance') {
      sorted.sort((a, b) => a.minBalanceAmount - b.minBalanceAmount);
    } else if (sortBy === 'branches') {
      sorted.sort((a, b) => b.branchesCount - a.branchesCount);
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating);
    }
    return sorted;
  }, [
    initialBanks,
    searchQuery,
    selectedCategory,
    onlyScheduled,
    onlyDigital,
    onlyZeroBalance,
    sortBy,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    onlyScheduled ||
    onlyDigital ||
    onlyZeroBalance;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setOnlyScheduled(false);
    setOnlyDigital(false);
    setOnlyZeroBalance(false);
    setSortBy('featured');
  };

  const maxYearlyReturn = useMemo(() => {
    return Math.max(
      0,
      ...initialBanks.map((b) => (calcBalance * (b.interestRateMax || 0)) / 100)
    );
  }, [initialBanks, calcBalance]);

  return (
    <div className="space-y-5">
      {/* Live Yearly Savings Interest Calculator */}
      <div className="tlt-card p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tlt-pill inline-flex items-center gap-1.5">
                <Calculator className="h-3.5 w-3.5" />
                <span>Live Yearly Interest Estimator</span>
              </span>
              <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                Est. Return: Up to +{formatInr(maxYearlyReturn)}/yr
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
              Compare Estimated Annual Interest on{' '}
              <span className="tlt-text-indigo">{formatInr(calcBalance)}</span>
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Adjust your balance to compare annual interest across every bank card below.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:min-w-[340px]">
            <input
              type="range"
              min={25000}
              max={1000000}
              step={25000}
              value={calcBalance}
              onChange={(e) => setCalcBalance(Number(e.target.value))}
              aria-label="Savings balance calculator"
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-indigo-200 accent-[#4F46E5] dark:bg-indigo-950 dark:accent-[#818CF8]"
            />
            <div className="flex flex-wrap items-center justify-between gap-1">
              {BALANCE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCalcBalance(preset)}
                  className={
                    calcBalance === preset
                      ? 'tlt-cta-btn px-2.5 py-1 text-[11px]'
                      : 'rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#475569] transition hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'
                  }
                >
                  {formatInr(preset)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Sticky Filter Sidebar */}
        <aside className="lg:col-span-3">
          <div className="tlt-card sticky top-20 space-y-4 p-3.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bank, city, product..."
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pr-2.5 pl-8 text-xs font-medium text-[#0F172A] placeholder:text-[#475569] focus:border-[#4F46E5] focus:bg-white focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8] dark:focus:border-indigo-400"
              />
            </div>

            <div>
              <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                BANK CATEGORY
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={
                    selectedCategory === 'all'
                      ? 'tlt-cta-btn flex w-full items-center justify-between px-2.5 py-1.5 text-left text-xs'
                      : 'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                  }
                >
                  <span className="truncate">All Banks</span>
                  <span className="text-[10px] opacity-80">({initialBanks.length})</span>
                </button>
                {BANK_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={
                        active
                          ? 'tlt-cta-btn flex w-full items-center justify-between px-2.5 py-1.5 text-left text-xs'
                          : 'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                      }
                    >
                      <span className="truncate">{cat}s</span>
                      <span className="text-[10px] opacity-80">({categoryCounts.get(cat) || 0})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
              <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                QUICK FILTERS
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setOnlyScheduled((p) => !p)}
                  className={
                    onlyScheduled
                      ? 'tlt-cta-btn flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs'
                      : 'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                  }
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Scheduled Banks Only</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyZeroBalance((p) => !p)}
                  className={
                    onlyZeroBalance
                      ? 'tlt-cta-btn flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs'
                      : 'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                  }
                >
                  <Wallet className="h-3.5 w-3.5 shrink-0" />
                  <span>Zero Balance</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyDigital((p) => !p)}
                  className={
                    onlyDigital
                      ? 'tlt-cta-btn flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs'
                      : 'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                  }
                >
                  <Smartphone className="h-3.5 w-3.5 shrink-0" />
                  <span>Digital-Only / Video KYC</span>
                </button>
              </div>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="w-full rounded-lg border border-[#E2E8F0] py-1.5 text-[11px] font-bold text-[#4F46E5] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:text-[#818CF8] dark:hover:bg-[#090D16]"
              >
                Reset Filters
              </button>
            )}

            {partnerSavingsBanks.length > 0 && (
              <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
                <div className="mb-1.5 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                  TOP PARTNER SAVINGS
                </div>
                <div className="divide-y divide-[#E2E8F0]/70 dark:divide-[#1E293B]">
                  {partnerSavingsBanks.slice(0, 4).map((pb) => (
                    <Link
                      key={pb.id}
                      href={`/${locale}/banking/${pb.slug}`}
                      onClick={() => recordDetailClick(`bank:${pb.id}`)}
                      className="group flex items-center justify-between gap-2 py-1.5 text-left transition"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] font-bold text-[#0F172A] group-hover:text-[#4F46E5] dark:text-[#F8FAFC] dark:group-hover:text-[#818CF8]">
                          {pb.name}
                        </div>
                        <div className="truncate text-[10px] text-[#475569] dark:text-[#94A3B8]">
                          {pb.heroProductName}
                        </div>
                      </div>
                      <span className="tlt-pill shrink-0">
                        {pb.minBalanceAmount === 0
                          ? '₹0 Min'
                          : `₹${pb.minBalanceAmount.toLocaleString('en-IN')}`}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Right Results Column */}
        <div className="space-y-4 lg:col-span-9">
          <div className="tlt-card flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-xs">
            <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
              Showing{' '}
              <strong className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                {filteredBanks.length}
              </strong>{' '}
              {filteredBanks.length === 1 ? 'bank' : 'banks'}
            </span>

            <select
              aria-label="Sort banks"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                  | 'featured'
                  | 'interest'
                  | 'minBalance'
                  | 'branches'
                  | 'rating'
                )
              }
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F172A] focus:border-[#4F46E5] focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="interest">Sort: Highest Interest</option>
              <option value="minBalance">Sort: Lowest Min Balance</option>
              <option value="branches">Sort: Most Branches</option>
              <option value="rating">Sort: Highest Rating</option>
            </select>
          </div>

          {filteredBanks.length === 0 ? (
            <div className="tlt-card border-dashed p-10 text-center">
              <p className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                No banks match your selected filters
              </p>
              <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                Clear a filter or reset to view all banking options.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="tlt-cta-btn mt-3 px-4 py-1.5 text-xs"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <AdChunkedGrid
              items={filteredBanks}
              cardsPerAd={9}
              maxAds={4}
              slotId={horizontalSlotId}
              format="fluid"
              layoutKey="-ef+6k-30-ac+ty"
              gridClassName="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
              containerClassName="w-full"
              getKey={(bank) => bank.id}
              renderItem={(bank) => {
                const estYearlyEarnings = (calcBalance * bank.interestRateMax) / 100;

                return (
                  <article className="tlt-card flex h-full flex-col justify-between p-4">
                    <div className="flex flex-col gap-3">
                      {/* Top Row: Category & Rating */}
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="tlt-pill truncate">{bank.bankCategory}</span>
                          {bank.isScheduled && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Scheduled</span>
                            </span>
                          )}
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 font-extrabold text-amber-700 dark:text-amber-300">
                          <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                          <span>{bank.rating.toFixed(1)}</span>
                        </span>
                      </div>

                      {/* Brand Header */}
                      <Link
                        href={`/${locale}/banking/${bank.slug}`}
                        onClick={() => recordDetailClick(`bank:${bank.id}`)}
                        className="group flex items-center gap-3"
                      >
                        <BankBrandBanner bank={bank} compact />
                        <div className="min-w-0 flex-1">
                          <h3 className="line-clamp-1 text-sm font-extrabold text-[#0F172A] group-hover:text-[#4F46E5] dark:text-[#F8FAFC] dark:group-hover:text-[#818CF8]">
                            {bank.name}
                          </h3>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#475569] dark:text-[#94A3B8]">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              {bank.headOffice}
                              {bank.foundedYear ? ` • Est. ${bank.foundedYear}` : ''}
                            </span>
                          </p>
                        </div>
                      </Link>

                      {/* 3-Metric Strip */}
                      <div className="tlt-metric-strip grid grid-cols-3 divide-x divide-[#E2E8F0] px-2 py-2 text-center dark:divide-white/10">
                        <div className="px-1">
                          <div className="text-[9.5px] font-bold text-[#475569] uppercase dark:text-[#94A3B8]">
                            Rate
                          </div>
                          <div className="mt-0.5 truncate text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                            {bank.interestRateLabel || '—'}
                          </div>
                        </div>

                        <div className="px-1">
                          <div className="text-[9.5px] font-bold text-[#475569] uppercase dark:text-[#94A3B8]">
                            Min Bal
                          </div>
                          <div className="mt-0.5 truncate text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                            {bank.minBalanceAmount === 0
                              ? '₹0'
                              : `₹${bank.minBalanceAmount.toLocaleString('en-IN')}`}
                          </div>
                        </div>

                        <div className="px-1">
                          <div className="text-[9.5px] font-bold text-[#475569] uppercase dark:text-[#94A3B8]">
                            Est. / Yr
                          </div>
                          <div className="tlt-text-indigo mt-0.5 truncate text-xs font-extrabold tabular-nums">
                            +{formatInr(estYearlyEarnings)}
                          </div>
                        </div>
                      </div>

                      {/* Primary Account Highlight */}
                      <div className="min-h-[42px]">
                        <p className="line-clamp-1 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {bank.heroProductName}
                        </p>
                        {bank.heroProductSummary && (
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                            {bank.heroProductSummary}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Pinned Card Actions */}
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
                      <Link
                        href={`/${locale}/banking/${bank.slug}`}
                        onClick={() => recordDetailClick(`bank:${bank.id}`)}
                        className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-bold text-[#0F172A] transition hover:border-[#4F46E5] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC] dark:hover:border-indigo-400"
                      >
                        Details
                      </Link>

                      <a
                        href={bank.affiliateUrl?.trim() || bank.websiteUrl?.trim() || '#'}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        className="tlt-cta-btn inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs"
                      >
                        <span>Open</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    </div>
                  </article>
                );
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
