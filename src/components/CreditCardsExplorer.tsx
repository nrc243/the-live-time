'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Check,
  Loader2,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import type { CreditCardItem } from '@/lib/credit-card-types';
import { AdChunkedGrid } from '@/components/AdChunkedGrid';

const BATCH_SIZE = 9;

const SPEND_CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'travel', label: 'Travel & Air Miles' },
  { id: 'shopping', label: 'Shopping & Cashback' },
  { id: 'dining', label: 'Dining & Lifestyle' },
  { id: 'fuel', label: 'Fuel & Everyday' },
];
const horizontalSlotId = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HZ_ID ?? '';
const R2_PUBLIC_BASE = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  'https://pub-2cc7e62dac4e483f99ea3ee1009b49a7.r2.dev'
).replace(/\/+$/, '');

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

function formatCompactLakhs(amount: number): string {
  const lakhs = amount / 100000;
  return Number.isInteger(lakhs) ? `₹${lakhs}L` : `₹${lakhs.toFixed(1)}L`;
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&(apos|#039|#39);/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
}

function getCategoryPills(rawCategory: string): string[] {
  const cleaned = decodeHtmlEntities(rawCategory || '');
  if (!cleaned) return [];
  const parts = cleaned
    .split(/\s*(?:,|&|\/)\s*/g)
    .map((p) => p.replace(/^\(+|\)+$/g, '').trim())
    .filter(Boolean);

  const unique: string[] = [];
  for (const part of parts) {
    if (!unique.some((e) => e.toLowerCase() === part.toLowerCase())) {
      unique.push(part);
    }
    if (unique.length === 2) break;
  }
  return unique.length > 0 ? unique : [cleaned];
}

function CardArtworkBox({ card }: { card: CreditCardItem }) {
  const [failed, setFailed] = useState(false);
  const url =
    card.imageUrl?.trim() ||
    (R2_PUBLIC_BASE && card.slug ? `${R2_PUBLIC_BASE}/cards/${card.slug}.png` : null);

  if (url && !failed) {
    return (
      <div className="flex h-44 w-full items-center justify-center overflow-hidden rounded-xl bg-[#F8FAFC] p-2.5 dark:bg-[#090D16]/90">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={card.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="max-h-full max-w-full rounded-lg object-contain transition duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div className="flex h-44 w-full flex-col justify-between rounded-xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800 p-4 text-white">
      <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-slate-300 uppercase">
        <span>{card.issuerBank}</span>
        <span>{card.cardNetwork}</span>
      </div>
      <div className="h-6 w-9 rounded bg-gradient-to-tr from-amber-300 to-yellow-100 opacity-90" />
      <div>
        <p className="line-clamp-1 text-sm font-extrabold">{card.name}</p>
        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-300">
          {decodeHtmlEntities(card.bestUsedFor || card.cardCategory)}
        </p>
      </div>
    </div>
  );
}

function buildCardHighlights(card: CreditCardItem): string[] {
  const items: string[] = [];

  for (const perk of card.complimentaryBenefits || []) {
    const clean = decodeHtmlEntities(perk);
    if (clean && !items.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      items.push(clean);
    }
    if (items.length === 2) break;
  }

  const earnLabel = decodeHtmlEntities(
    card.acceleratedEarnLabel || card.baseEarnLabel || ''
  );
  if (earnLabel) {
    const shortEarn = earnLabel.split('(')[0]?.trim() || earnLabel;
    if (
      shortEarn &&
      shortEarn.length <= 36 &&
      !items.some((x) => x.toLowerCase() === shortEarn.toLowerCase())
    ) {
      items.push(shortEarn);
    }
  }

  if (items.length < 3 && card.isLifetimeFree) {
    items.unshift('Lifetime Free');
  }

  if (items.length === 0 && card.shortDescription) {
    items.push(decodeHtmlEntities(card.shortDescription));
  }

  return items.slice(0, 3);
}

export function CreditCardsExplorer({
  initialCards,
  locale,
}: {
  initialCards: CreditCardItem[];
  locale: string;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [plannedAnnualSpend, setPlannedAnnualSpend] = useState<number>(300000);
  const [onlyBreakEven, setOnlyBreakEven] = useState<boolean>(false);
  const [onlyLtf, setOnlyLtf] = useState<boolean>(false);
  const [onlyZeroForex, setOnlyZeroForex] = useState<boolean>(false);
  const [onlyLounge, setOnlyLounge] = useState<boolean>(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedBank, setSelectedBank] = useState<string>('all');
  const [sortBy, setSortBy] = useState<
    'featured' | 'lowestOffset' | 'lowestFee' | 'rating'
  >('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [detailClicks, setDetailClicks] = useState<Record<string, number>>({});
  const [visibleCount, setVisibleCount] = useState<number>(BATCH_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    window.setTimeout(() => {
      try {
        const saved = JSON.parse(
          localStorage.getItem('tlt_detail_clicks_v1') || '{}'
        );
        if (saved && typeof saved === 'object') setDetailClicks(saved);
      } catch {
        // ignore
      }
    }, 0);
  }, []);

  useEffect(() => {
    return () => {
      if (loadTimerRef.current !== null) {
        window.clearTimeout(loadTimerRef.current);
      }
    };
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

  const banks = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of initialCards) {
      counts.set(c.issuerBank, (counts.get(c.issuerBank) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [initialCards]);

  const computeCardMetrics = (card: CreditCardItem) => {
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
    const recoveryPct =
      effectiveFeeWithGst > 0
        ? Math.round((annualRewardValue / effectiveFeeWithGst) * 100)
        : 100;

    return {
      effectiveFeeWithGst,
      effectiveOffsetSpend,
      isFeeWaived,
      isFeeRecovered,
      annualRewardValue,
      recoveryPct,
    };
  };

  const breakEvenCount = useMemo(
    () =>
      initialCards.filter((c) => computeCardMetrics(c).isFeeRecovered).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [initialCards, plannedAnnualSpend]
  );

  const toggleCategory = (catId: string) => {
    setVisibleCount(BATCH_SIZE);
    if (catId === 'all') {
      setSelectedCategories([]);
      return;
    }
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((x) => x !== catId) : [...prev, catId]
    );
  };

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = initialCards.filter((c) => {
      if (selectedBank !== 'all' && c.issuerBank !== selectedBank) return false;
      if (onlyLtf && !c.isLifetimeFree) return false;
      if (onlyZeroForex && !c.forexMarkup.trim().startsWith('0%')) return false;
      if (onlyLounge) {
        const hasLounge =
          c.complimentaryBenefits.some((b) =>
            b.toLowerCase().includes('lounge')
          ) ||
          c.keyFeatures.some((f) => f.toLowerCase().includes('lounge'));
        if (!hasLounge) return false;
      }

      if (onlyBreakEven && !computeCardMetrics(c).isFeeRecovered) {
        return false;
      }

      if (selectedCategories.length > 0) {
        const hay = [
          c.cardCategory,
          c.bestUsedFor,
          ...c.useCases,
          ...c.complimentaryBenefits,
        ]
          .join(' ')
          .toLowerCase();

        const matchesCat = selectedCategories.some((cat) => {
          if (cat === 'travel') {
            return (
              hay.includes('travel') ||
              hay.includes('airline') ||
              hay.includes('miles') ||
              hay.includes('hotel') ||
              hay.includes('lounge')
            );
          }
          if (cat === 'shopping') {
            return (
              hay.includes('shopping') ||
              hay.includes('cashback') ||
              hay.includes('online')
            );
          }
          if (cat === 'dining') {
            return (
              hay.includes('dining') ||
              hay.includes('lifestyle') ||
              hay.includes('movie') ||
              hay.includes('ott')
            );
          }
          if (cat === 'fuel') {
            return hay.includes('fuel') || hay.includes('upi');
          }
          return true;
        });

        if (!matchesCat) return false;
      }

      if (q) {
        const fullHaystack = [
          c.name,
          c.issuerBank,
          c.cardCategory,
          c.bestUsedFor,
          c.shortDescription || '',
          ...c.useCases,
          ...c.complimentaryBenefits,
          ...c.keyFeatures,
        ]
          .join(' ')
          .toLowerCase();
        if (!fullHaystack.includes(q)) return false;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    initialCards,
    searchQuery,
    selectedBank,
    onlyLtf,
    onlyZeroForex,
    onlyLounge,
    onlyBreakEven,
    plannedAnnualSpend,
    selectedCategories,
    sortBy,
  ]);

  const visibleCards = useMemo(
    () => filteredCards.slice(0, visibleCount),
    [filteredCards, visibleCount]
  );

  const hasMore = visibleCount < filteredCards.length;

  const loadNextBatch = useCallback(() => {
    if (!hasMore || isLoadingMore) return;
    setIsLoadingMore(true);
    if (loadTimerRef.current !== null) {
      window.clearTimeout(loadTimerRef.current);
    }
    loadTimerRef.current = window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, filteredCards.length));
      setIsLoadingMore(false);
    }, 150);
  }, [hasMore, isLoadingMore, filteredCards.length]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadNextBatch();
        }
      },
      { rootMargin: '320px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadNextBatch]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    onlyBreakEven ||
    onlyLtf ||
    onlyZeroForex ||
    onlyLounge ||
    selectedCategories.length > 0 ||
    selectedBank !== 'all';

  const resetAllFilters = () => {
    setSearchQuery('');
    setOnlyBreakEven(false);
    setOnlyLtf(false);
    setOnlyZeroForex(false);
    setOnlyLounge(false);
    setSelectedCategories([]);
    setSelectedBank('all');
    setSortBy('featured');
    setVisibleCount(BATCH_SIZE);
  };

  const sidebarContent = (
    <div className="space-y-5 overflow-visible rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setVisibleCount(BATCH_SIZE);
          }}
          placeholder="Search card, bank, perk..."
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pr-3 pl-9 text-xs font-medium text-[#0F172A] placeholder:text-[#475569] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8] dark:focus:border-[#60A5FA]"
        />
      </div>

      {/* Spend Simulator */}
      <div className="border-t border-[#E2E8F0] pt-4 dark:border-white/10">
        <div className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
          Spend Simulator
        </div>
        <div className="mt-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Annual Spend:{' '}
          <span className="text-[#1D4ED8] dark:text-[#60A5FA]">
            {formatInr(plannedAnnualSpend)}/yr
          </span>
        </div>
        <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
          ~₹{Math.round(plannedAnnualSpend / 12000)}k/mo
        </div>

        <input
          type="range"
          min={100000}
          max={1000000}
          step={25000}
          value={plannedAnnualSpend}
          onChange={(e) => {
            setPlannedAnnualSpend(Number(e.target.value));
            setVisibleCount(BATCH_SIZE);
          }}
          aria-label="Annual Spend Simulator"
          className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#1D4ED8] dark:bg-slate-700 dark:accent-[#3B82F6]"
        />
        <div className="mt-1 flex justify-between text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
          <span>1L</span>
          <span>2.5L</span>
          <span>4L</span>
          <span>6L</span>
          <span>10L</span>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Break-even only ({breakEvenCount})
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={onlyBreakEven}
            onClick={() => {
              setOnlyBreakEven((p) => !p);
              setVisibleCount(BATCH_SIZE);
            }}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${onlyBreakEven
                ? 'bg-emerald-500'
                : 'bg-slate-300 dark:bg-slate-700'
              }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ${onlyBreakEven ? 'translate-x-4' : 'translate-x-0'
                }`}
            />
          </button>
        </div>
      </div>

      {/* Quick Toggles */}
      <div className="border-t border-[#E2E8F0] pt-4 dark:border-white/10">
        <div className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
          Quick Toggles
        </div>
        <div className="mt-2.5 flex flex-col items-start gap-2">
          {[
            {
              label: 'Lifetime Free (LTF)',
              active: onlyLtf,
              toggle: () => {
                setOnlyLtf((p) => !p);
                setVisibleCount(BATCH_SIZE);
              },
            },
            {
              label: '0% Forex',
              active: onlyZeroForex,
              toggle: () => {
                setOnlyZeroForex((p) => !p);
                setVisibleCount(BATCH_SIZE);
              },
            },
            {
              label: 'Lounge Access',
              active: onlyLounge,
              toggle: () => {
                setOnlyLounge((p) => !p);
                setVisibleCount(BATCH_SIZE);
              },
            },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.toggle}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${item.active
                  ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8] dark:border-[#60A5FA] dark:bg-sky-950/70 dark:text-[#60A5FA]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-slate-300 hover:text-[#0F172A] dark:border-white/15 dark:bg-[#090D16] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'
                }`}
            >
              {item.active ? (
                <X className="h-3 w-3" />
              ) : (
                <span className="text-[10px] opacity-60">+</span>
              )}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Spend Category Checkboxes */}
      <div className="border-t border-[#E2E8F0] pt-4 dark:border-white/10">
        <div className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
          Spend Category
        </div>
        <div className="mt-2.5 space-y-2">
          {SPEND_CATEGORIES.map((cat) => {
            const isChecked =
              cat.id === 'all'
                ? selectedCategories.length === 0
                : selectedCategories.includes(cat.id);

            return (
              <label
                key={cat.id}
                className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => toggleCategory(cat.id)}
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${isChecked
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#3B82F6] dark:bg-[#3B82F6]'
                      : 'border-slate-300 bg-white dark:border-white/20 dark:bg-[#090D16]'
                    }`}
                >
                  {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                </button>
                <span
                  onClick={() => toggleCategory(cat.id)}
                  className={
                    isChecked
                      ? 'font-bold text-[#0F172A] dark:text-[#F8FAFC]'
                      : ''
                  }
                >
                  {cat.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Bank Filter Dropdown */}
      <div className="border-t border-[#E2E8F0] pt-4 dark:border-white/10">
        <label
          htmlFor="sidebar-bank-select"
          className="block text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]"
        >
          Bank Filter
        </label>
        <select
          id="sidebar-bank-select"
          value={selectedBank}
          onChange={(e) => {
            setSelectedBank(e.target.value);
            setVisibleCount(BATCH_SIZE);
          }}
          className="mt-2 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:[&>option]:bg-[#111827] dark:[&>option]:text-[#F8FAFC] dark:focus:border-[#60A5FA]"
        >
          <option value="all">Select Banks (All)</option>
          {banks.map(([bank, count]) => (
            <option key={bank} value={bank}>
              {bank} ({count})
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full rounded-xl border border-[#E2E8F0] py-2 text-xs font-bold text-[#1D4ED8] transition hover:bg-blue-50 dark:border-white/15 dark:text-[#60A5FA] dark:hover:bg-slate-800"
        >
          Reset All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Mobile Filter Toggle */}
      <div className="flex items-center justify-between lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((p) => !p)}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] shadow-2xs dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{mobileFiltersOpen ? 'Hide Filters' : 'Filters & Spend Simulator'}</span>
        </button>
        <span className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
          Showing {visibleCards.length} of {filteredCards.length} cards
        </span>
      </div>

      {/* Left Sidebar — Unclipped Full Visibility */}
      <aside
        className={`w-full shrink-0 overflow-visible lg:sticky lg:top-20 lg:block lg:w-64 xl:w-72 ${mobileFiltersOpen ? 'block' : 'hidden'
          }`}
      >
        {sidebarContent}
      </aside>

      {/* Right Main Catalog */}
      <div className="min-w-0 flex-1 space-y-4">
        {/* Top Sort & Count Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] sm:text-sm">
            Showing {visibleCards.length} of {filteredCards.length}{' '}
            {filteredCards.length === 1 ? 'credit card' : 'credit cards'}
          </p>

          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort-select" className="sr-only">
              Sort Credit Cards
            </label>
            <select
              id="catalog-sort-select"
              value={sortBy}
              onChange={(e) => {
                setSortBy(
                  e.target.value as
                  | 'featured'
                  | 'lowestOffset'
                  | 'lowestFee'
                  | 'rating'
                );
                setVisibleCount(BATCH_SIZE);
              }}
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] shadow-2xs focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC] dark:focus:border-[#60A5FA]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="lowestOffset">Sort: Lowest Break-Even</option>
              <option value="lowestFee">Sort: Lowest Annual Fee</option>
              <option value="rating">Sort: Top Rated</option>
            </select>
          </div>
        </div>

        {/* 3-Column Card Grid with 1 Ad Every 9 Cards */}
        {filteredCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-12 text-center dark:border-white/15 dark:bg-[#111827]">
            <p className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              No credit cards match your selected filters
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
              Try increasing your annual spend slider or clearing active filters.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            <AdChunkedGrid
              items={visibleCards}
              cardsPerAd={BATCH_SIZE}
              maxAds={6}
              slotId={horizontalSlotId}
              format="fluid"
              layoutKey="-ef+6k-30-ac+ty"
              gridClassName="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
              containerClassName="w-full"
              getKey={(card) => card.id}
              renderItem={(card) => {
                const metrics = computeCardMetrics(card);
                const categoryPills = getCategoryPills(card.cardCategory);
                const partnerCount = Array.isArray(card.transferPartners)
                  ? card.transferPartners.length
                  : 0;
                const highlights = buildCardHighlights(card);
                const detailHref = `/${locale}/credit-cards/${card.slug}`;
                const applyHref =
                  card.affiliateUrl?.trim() ||
                  card.officialUrl?.trim() ||
                  `/go/card/${card.id}`;
                const viewsCount = detailClicks[`card:${card.id}`] ?? 0;

                return (
                  <article
                    data-views={viewsCount}
                    className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs transition hover:border-[#1D4ED8]/40 hover:shadow-md dark:border-white/10 dark:bg-[#111827] dark:hover:border-sky-400/35"
                  >
                    <div>
                      {/* Top Metadata Pills Row (Single-Line Streamlined) */}
                      <div className="mb-3 flex min-h-[24px] items-center justify-between gap-1.5 text-[10px] font-bold">
                        <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                          {categoryPills.slice(0, 2).map((pill) => (
                            <span
                              key={pill}
                              className="shrink-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[#475569] dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]"
                            >
                              {pill}
                            </span>
                          ))}

                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 font-extrabold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                            <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                            <span>{card.rating.toFixed(1)}</span>
                          </span>

                          {card.isLifetimeFree && (
                            <span className="shrink-0 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
                              LTF
                            </span>
                          )}
                        </div>

                        <span className="shrink-0 whitespace-nowrap rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[#475569] dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]">
                          {partnerCount} Partners
                        </span>
                      </div>

                      {/* Full Uncropped Card Image */}
                      <Link
                        href={detailHref}
                        onClick={() => recordDetailClick(`card:${card.id}`)}
                        className="group block"
                      >
                        <CardArtworkBox card={card} />

                        <h2 className="mt-3 line-clamp-1 text-base font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] dark:text-[#F8FAFC] dark:group-hover:text-[#60A5FA]">
                          {card.name}
                        </h2>
                        <p className="mt-0.5 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                          {card.issuerBank}
                        </p>
                      </Link>

                      {/* 3-Row Fee & Recovery Breakdown */}
                      <div className="mt-3.5 space-y-1.5 border-t border-[#E2E8F0] pt-3 text-xs dark:border-white/10">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#475569] dark:text-[#94A3B8]">
                            Annual Fee
                          </span>
                          <span className="font-extrabold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
                            {card.isLifetimeFree || Number(card.annualFee || 0) === 0
                              ? 'Lifetime Free (₹0)'
                              : `₹${Number(card.annualFee).toLocaleString('en-IN')} + GST`}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#475569] dark:text-[#94A3B8]">
                            Break-Even Spend
                          </span>
                          <span className="font-extrabold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
                            {card.isLifetimeFree
                              ? '₹0 (LTF)'
                              : metrics.effectiveOffsetSpend > 0
                                ? formatInr(metrics.effectiveOffsetSpend)
                                : 'N/A'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#475569] dark:text-[#94A3B8]">
                            Fee Recovery at {formatCompactLakhs(plannedAnnualSpend)}
                          </span>
                          <span
                            className={`font-extrabold tabular-nums ${card.isLifetimeFree || metrics.isFeeRecovered
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-[#0F172A] dark:text-[#F8FAFC]'
                              }`}
                          >
                            {card.isLifetimeFree
                              ? 'Pure Rewards'
                              : metrics.isFeeWaived
                                ? '100% Waived'
                                : `${metrics.recoveryPct}% (Net Gain)`}
                          </span>
                        </div>
                      </div>

                      {/* Concise Bullet Highlights */}
                      {highlights.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#E2E8F0] pt-2.5 text-[11px] font-medium text-[#475569] dark:border-white/10 dark:text-[#94A3B8]">
                          {highlights.map((item) => (
                            <span key={item} className="inline-flex items-center gap-1">
                              <span className="text-[#1D4ED8] dark:text-[#60A5FA]">
                                &bull;
                              </span>
                              <span>{item}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Dual Footer Action Buttons */}
                    <div className="mt-4 grid grid-cols-2 gap-2.5 pt-2">
                      <Link
                        href={detailHref}
                        onClick={() => recordDetailClick(`card:${card.id}`)}
                        className="inline-flex items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#0F172A] transition hover:bg-slate-50 dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:bg-slate-700"
                      >
                        View Calculator
                      </Link>

                      <a
                        href={applyHref}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#1D4ED8] px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
                      >
                        <span>Apply Now</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </article>
                );
              }}
            />

            {/* Lazy-Load Sentinel & Manual Fallback */}
            <div ref={sentinelRef} className="flex flex-col items-center justify-center py-5">
              {isLoadingMore ? (
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" />
                  <span>Loading more credit cards...</span>
                </div>
              ) : hasMore ? (
                <button
                  type="button"
                  onClick={loadNextBatch}
                  className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A] shadow-2xs transition hover:bg-slate-50 dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC] dark:hover:bg-[#1E293B]"
                >
                  Load More Cards ({filteredCards.length - visibleCards.length} remaining)
                </button>
              ) : (
                <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  Showing all {filteredCards.length} matching credit cards
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}