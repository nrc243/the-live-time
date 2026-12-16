'use client';

import { useMemo, useState , useEffect} from 'react';
import Link from 'next/link';
import { ArrowUpRight,
  Building2,
  Calculator,
  CheckCircle2,
  Landmark,
  MapPin,
  Percent,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Users,
  Wallet, Eye } from 'lucide-react';
import type { BankingInstitutionItem } from '@/lib/banking-types';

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
  const isKnownSquareSource = Boolean(
    bank.logoUrl &&
      (bank.logoUrl.includes('google.com/s2/favicons') ||
        bank.logoUrl.includes('unavatar.io') ||
        bank.logoUrl.includes('apple-touch-icon'))
  );

  const [stage, setStage] = useState<'primary' | 'favicon' | 'monogram'>(
    bank.logoUrl ? 'primary' : 'favicon'
  );
  const [detectedSquare, setDetectedSquare] =
    useState<boolean>(isKnownSquareSource);

  const faviconUrl = useMemo(
    () => getDomainFavicon(bank.websiteUrl),
    [bank.websiteUrl]
  );

  const compactWrapperClass =
    'flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-3 shadow-2xs';

  if (stage === 'primary' && bank.logoUrl) {
    if (compact) {
      return (
        <div className={compactWrapperClass}>
          <img
            src={bank.logoUrl}
            alt={`${bank.name} official logo`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => {
              if (faviconUrl) setStage('favicon');
              else setStage('monogram');
            }}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      );
    }

    if (detectedSquare) {
      return (
        <div className="group/logo relative flex aspect-[16/9] w-full items-center justify-center gap-3.5 overflow-hidden rounded-xl border border-slate-200/90 bg-gradient-to-br from-white via-slate-50/80 to-emerald-50/40 px-5 shadow-2xs">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/90 bg-white dark:bg-[#111827] p-2 shadow-xs">
            <img
              src={bank.logoUrl}
              alt={`${bank.name} logo`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => {
                if (faviconUrl) setStage('favicon');
                else setStage('monogram');
              }}
              className="h-full w-full object-contain transition duration-300 group-hover/logo:scale-105"
            />
          </div>
          <div className="min-w-0 text-left">
            <div className="line-clamp-2 text-base font-black tracking-tight text-slate-900 dark:text-[#F8FAFC]">
              {bank.name}
            </div>
            <div className="mt-0.5 text-[11px] font-bold text-emerald-700">
              {bank.bankCategory}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="group/logo relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:bg-[#111827] px-6 py-4 shadow-2xs">
        <img
          src={bank.logoUrl}
          alt={`${bank.name} official logo`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            const { naturalWidth, naturalHeight } = e.currentTarget;
            if (
              naturalWidth > 0 &&
              naturalHeight > 0 &&
              naturalWidth / naturalHeight < 1.35
            ) {
              setDetectedSquare(true);
            }
          }}
          onError={() => {
            if (faviconUrl) setStage('favicon');
            else setStage('monogram');
          }}
          className="max-h-24 w-auto max-w-[85%] object-contain transition duration-300 group-hover/logo:scale-[1.03]"
        />
      </div>
    );
  }

  if (stage === 'favicon' && faviconUrl) {
    if (compact) {
      return (
        <div className={compactWrapperClass}>
          <img
            src={faviconUrl}
            alt={`${bank.name} logo`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setStage('monogram')}
            className="h-12 w-12 object-contain"
          />
        </div>
      );
    }

    return (
      <div className="group/logo relative flex aspect-[16/9] w-full items-center justify-center gap-3.5 overflow-hidden rounded-xl border border-slate-200/90 bg-gradient-to-br from-white via-slate-50/80 to-emerald-50/40 px-5 shadow-2xs">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/90 bg-white dark:bg-[#111827] p-2.5 shadow-xs">
          <img
            src={faviconUrl}
            alt={`${bank.name} logo`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setStage('monogram')}
            className="h-full w-full object-contain transition duration-300 group-hover/logo:scale-105"
          />
        </div>
        <div className="min-w-0 text-left">
          <div className="line-clamp-2 text-base font-black tracking-tight text-slate-900 dark:text-[#F8FAFC]">
            {bank.name}
          </div>
          <div className="mt-0.5 text-[11px] font-bold text-emerald-700">
            {bank.bankCategory}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        compact
          ? 'flex h-20 w-28 shrink-0 items-center justify-center rounded-2xl bg-slate-900 font-mono text-lg font-black text-emerald-400'
          : 'relative flex aspect-[16/9] w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 px-5 text-center text-white'
      }
    >
      <span className="font-mono text-xl font-black tracking-widest text-emerald-400">
        {bank.name
          .split(/\s+/)
          .slice(0, 3)
          .map((w) => w[0])
          .join('')
          .toUpperCase()}
      </span>
      {!compact && (
        <span className="max-w-[85%] truncate text-xs font-bold text-slate-200">
          {bank.name}
        </span>
      )}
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
    'featured' | 'interest' | 'minBalance' | 'branches' | 'rating'
  >('featured');
  const [calcBalance, setCalcBalance] = useState<number>(100000);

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

  return (
    <div className="space-y-6">
      {/* Interactive Yearly Savings Interest Calculator */}
      <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 via-white to-slate-50 dark:from-[#111827] dark:via-[#111827] dark:to-[#090D16] p-4 shadow-xs sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 dark:ring-1 dark:ring-emerald-500/30">
                <Calculator className="h-3.5 w-3.5" />
                <span>Live Yearly Interest Estimator</span>
              </div>
              <span className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/70 dark:text-emerald-300">
                Est. Return: Up to +{formatInr(
                  Math.max(...initialBanks.map((b) => (calcBalance * (b.interestRateMax || 0)) / 100), 0)
                )}/yr
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] sm:text-lg">
              Compare Estimated Annual Interest on{' '}
              <span className="text-emerald-700">{formatInr(calcBalance)}</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Slide your planned savings balance to see annual interest earnings
              updated live across every bank card below.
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
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-emerald-200 accent-emerald-600"
            />
            <div className="flex flex-wrap items-center justify-between gap-1">
              {BALANCE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCalcBalance(preset)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    calcBalance === preset
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white dark:bg-[#1E293B] text-slate-700 dark:text-slate-200 ring-1 ring-inset ring-slate-200 hover:bg-slate-100'
                  }`}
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
          <div className="sticky top-20 space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs dark:border-[#1E293B] dark:bg-[#111827]">
            {/* Search Input */}
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bank, city, product..."
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pr-2.5 pl-8 text-xs font-medium text-[#0F172A] placeholder:text-[#475569] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8]"
              />
            </div>

            {/* Bank Category Filter */}
            <div>
              <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                BANK CATEGORY
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-bold transition ${
                    selectedCategory === 'all'
                      ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                      : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                  }`}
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
                      className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-semibold transition ${
                        active
                          ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                          : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                      }`}
                    >
                      <span className="truncate">{cat}s</span>
                      <span className="text-[10px] opacity-80">({categoryCounts.get(cat) || 0})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Attribute Filters */}
            <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
              <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                QUICK FILTERS
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setOnlyScheduled((p) => !p)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold transition ${
                    onlyScheduled
                      ? 'bg-emerald-600 text-white'
                      : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Scheduled Banks Only</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyZeroBalance((p) => !p)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold transition ${
                    onlyZeroBalance
                      ? 'bg-emerald-600 text-white'
                      : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  <Wallet className="h-3.5 w-3.5 shrink-0" />
                  <span>Zero Balance</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyDigital((p) => !p)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold transition ${
                    onlyDigital
                      ? 'bg-emerald-600 text-white'
                      : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                  }`}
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
                className="w-full rounded-lg border border-[#E2E8F0] py-1.5 text-[11px] font-bold text-[#1D4ED8] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:text-[#60A5FA] dark:hover:bg-[#090D16]"
              >
                Reset Filters
              </button>
            )}
          </div>
          <div className="mt-4">
            {partnerSavingsBanks.length > 0 && (
              <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-xs sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-extrabold text-orange-800">
                      <Sparkles className="h-3 w-3" />
                      <span>Top Partner Savings Accounts</span>
                    </span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-300">
                      Instant online Video KYC &bull; Direct referral offers
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {partnerSavingsBanks.map((pb) => (
                    <div
                      key={pb.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5 transition hover:border-emerald-400 hover:bg-white dark:border-white/10 dark:bg-[#0D1422] dark:hover:border-emerald-500/50"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/${locale}/banking/${pb.slug}`}
                            className="truncate text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] hover:text-emerald-700"
                          >
                            {pb.name}
                          </Link>
                          <span className="shrink-0 rounded bg-emerald-100/90 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                            {pb.minBalanceAmount === 0 ? '₹0 Bal' : `₹${pb.minBalanceAmount.toLocaleString('en-IN')}`}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {pb.heroProductName}
                        </p>
                        <p className="mt-1 text-xs font-extrabold text-emerald-700">
                          {pb.interestRateLabel}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <a
                          href={`/go/bank/${pb.id}`}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                        >
                          <span>Open Savings A/c</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                        <Link
                          href={`/${locale}/banking/${pb.slug}`}
                          className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-2.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </aside>

        {/* Right Results Column */}
        <div className="space-y-4 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs dark:border-[#1E293B] dark:bg-[#111827]">
            <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
              Showing{' '}
              <strong className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                {filteredBanks.length}
              </strong>{' '}
              {filteredBanks.length === 1 ? 'bank' : 'banks'}
            </span>

            <div className="flex flex-wrap items-center gap-2">

              <select
                aria-label="Sort banks"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'featured' | 'interest' | 'minBalance' | 'branches' | 'rating')}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="interest">Sort: Highest Interest</option>
                <option value="minBalance">Sort: Lowest Min Balance</option>
                <option value="branches">Sort: Most Branches</option>
                <option value="rating">Sort: Highest Rating</option>
              </select>
            </div>
          </div>

          {filteredBanks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] p-12 text-center">
              <p className="text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
                No banks match your selected filters
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
                Try clearing your search or toggling off one of the quick filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredBanks.map((bank) => {
            const estYearlyEarnings =
              (calcBalance * bank.interestRateMax) / 100;

            return (
              <article
                key={bank.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition hover:border-emerald-400 hover:shadow-md dark:bg-[#111827] dark:hover:border-emerald-500/50 ${bank.isFeatured ? 'border-emerald-300 ring-1 ring-emerald-100 dark:border-emerald-500/30 dark:ring-emerald-950/60' : 'border-slate-200 dark:border-white/10'}`}
              >
                <div>
                  {/* Top Category & Scheduled Badges */}
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 font-bold text-white">
                        {bank.bankCategory}
                      </span>
                      {bank.isScheduled && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Scheduled</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md border border-blue-200/80 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-[#60A5FA] dark:border-sky-500/30 dark:bg-sky-950/70 dark:text-sky-300" title="Detail views"><span>{detailClicks[`bank:${bank.id}`] ?? 0}</span><Eye className="h-3 w-3" /></span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-extrabold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        <span>{bank.rating.toFixed(1)}</span>
                      </span>
                    </div>
                  </div>

                  {/* Clickable Logo & Title -> Detail Screen */}
                  <Link
                    href={`/${locale}/banking/${bank.slug}`}
                    onClick={() => recordDetailClick(`bank:${bank.id}`)}
                    className="group block"
                  >
                    <BankBrandBanner bank={bank} />

                    <div className="mt-3.5 flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] group-hover:text-emerald-700">
                          {bank.name}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-300">
                          <MapPin className="h-3 w-3 shrink-0 text-orange-500" />
                          <span>
                            HQ: {bank.headOffice}
                            {bank.foundedYear ? ` • Est. ${bank.foundedYear}` : ''}
                          </span>
                        </p>
                      </div>
                      {bank.badgeText && (
                        <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-extrabold text-orange-700 ring-1 ring-inset ring-orange-200">
                          {bank.badgeText}
                        </span>
                      )}
                    </div>
                  </Link>

                  {/* 4 Key Institutional & Account Metrics */}
                  <dl className="mt-3.5 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 dark:bg-[#090D16] p-3 text-xs">
                    <div>
                      <dt className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-300">
                        <Percent className="h-3 w-3 text-emerald-600" />
                        <span>Interest Rate</span>
                      </dt>
                      <dd className="mt-0.5 font-extrabold text-emerald-700">
                        {bank.interestRateLabel}
                      </dd>
                    </div>

                    <div>
                      <dt className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-300">
                        <Wallet className="h-3 w-3 text-indigo-600" />
                        <span>Min Balance</span>
                      </dt>
                      <dd className="mt-0.5 truncate font-bold text-slate-800 dark:text-[#F8FAFC]" title={bank.minBalanceLabel}>
                        {bank.minBalanceAmount === 0
                          ? '₹0 (Zero Balance)'
                          : `₹${bank.minBalanceAmount.toLocaleString('en-IN')} AMB`}
                      </dd>
                    </div>

                    <div>
                      <dt className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-300">
                        <Users className="h-3 w-3 text-sky-600" />
                        <span>Approx. Customers</span>
                      </dt>
                      <dd className="mt-0.5 font-bold text-slate-800 dark:text-[#F8FAFC]">
                        {bank.approxCustomers || '—'}
                      </dd>
                    </div>

                    <div>
                      <dt className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-300">
                        <Building2 className="h-3 w-3 text-orange-500" />
                        <span>Branches</span>
                      </dt>
                      <dd className="mt-0.5 truncate font-bold text-slate-800 dark:text-[#F8FAFC]" title={bank.branchesDisplay || ''}>
                        {bank.branchesDisplay ||
                          (bank.branchesCount > 0
                            ? `${bank.branchesCount.toLocaleString('en-IN')}+`
                            : '100% Digital')}
                      </dd>
                    </div>
                  </dl>

                  {/* Live Calculator Output Strip */}
                  <div className="mt-2.5 flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3 py-2 text-xs">
                    <span className="font-semibold text-emerald-900">
                      Est. Yearly Interest:
                    </span>
                    <span className="font-black text-emerald-700 tabular-nums">
                      +{formatInr(estYearlyEarnings)} / yr
                    </span>
                  </div>

                  {/* Featured Product Spotlight */}
                  <div className="mt-3 rounded-xl border border-slate-200/80 bg-white dark:bg-[#111827] p-3">
                    <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                      <Sparkles className="h-3 w-3" />
                      <span>Featured Product</span>
                    </div>
                    <p className="mt-0.5 text-xs font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                      {bank.heroProductName}
                    </p>
                    {bank.heroProductSummary && (
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {bank.heroProductSummary}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Actions: Details Screen + Tracked Affiliate Apply CTA */}
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3.5">
                  <Link
                    href={`/${locale}/banking/${bank.slug}`}
                    onClick={() => recordDetailClick(`bank:${bank.id}`)}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] transition hover:bg-slate-100"
                  >
                    View Details
                  </Link>

                  <a
                    href={`/go/bank/${bank.id}`}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700"
                  >
                    <span>Open Account</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
        </div>
      </div>
    </div>  );
}