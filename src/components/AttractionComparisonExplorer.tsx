'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { AdChunkedGrid } from '@/components/AdChunkedGrid';
import {
  ArrowUpRight,
  Building2,
  Castle,
  Check,
  Compass,
  Copy,
  Eye,
  Landmark,
  MapPin,
  Mountain,
  Search,
  SlidersHorizontal,
  Star,
  Ticket,
  Train,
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
  imageUrl?: string | null;
  attractionType: string;
  city: string;
  country: string;
  description?: string | null;
  rating?: string | null;
  ticketRequirements: string[];
  partnerDeals: PartnerDealItem[];
  bankOffers: BankOfferItem[];
}

export interface HomeComparisonShowcaseProps {
  items: AttractionCardItem[];
  featuredBankOffers?: Array<
    BankOfferItem & { partnerName?: string; offerId?: string }
  >;
  lastSyncedAt?: string;
  activeOfferCount?: number;
  externalCategory?: string;
  onCategoryChange?: (category: string) => void;
  totalCount?: number;
  initialPage?: number;
  pageSize?: number;
  initialDestinations?: Array<[string, number]>;
  initialCategoryCounts?: Record<string, number>;
}

interface AttractionsApiResponse {
  items?: AttractionCardItem[];
  page?: number;
  pageSize?: number;
  totalCount?: number;
  destinations?: Array<[string, number]>;
  categoryCounts?: Record<string, number>;
}

const HORIZONTAL_SLOT_ID = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HZ_ID ?? '';
const FLUID_LAYOUT_KEY = '-ef+6k-30-ac+ty';

const CATEGORY_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'theme_park', label: 'Theme Parks' },
  { id: 'landmark', label: 'Landmarks' },
  { id: 'museum', label: 'Museums' },
  { id: 'nature_mountain', label: 'Nature' },
  { id: 'tour', label: 'Day Tours' },
  { id: 'show', label: 'Shows & Cruises' },
  { id: 'pass_transport', label: 'City Passes' },
] as const;

function cleanCopy(val: string | null | undefined): string {
  return (val || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&(apos|#039|#39);/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
}

function getCategoryBucket(attractionType: string): string {
  const t = (attractionType || '').toLowerCase();
  if (t.includes('theme') || t.includes('park')) return 'theme_park';
  if (t.includes('museum') || t.includes('gallery')) return 'museum';
  if (
    t.includes('nature') ||
    t.includes('mountain') ||
    t.includes('island') ||
    t.includes('beach')
  ) {
    return 'nature_mountain';
  }
  if (t.includes('tour') || t.includes('day')) return 'tour';
  if (t.includes('show') || t.includes('cruise')) return 'show';
  if (t.includes('pass') || t.includes('transport') || t.includes('rail')) {
    return 'pass_transport';
  }
  return 'landmark';
}

function AttractionCategoryIcon({
  attractionType,
  className = 'h-7 w-7',
}: {
  attractionType: string;
  className?: string;
}) {
  const bucket = getCategoryBucket(attractionType);
  if (bucket === 'theme_park') return <Castle className={className} />;
  if (bucket === 'museum') return <Building2 className={className} />;
  if (bucket === 'nature_mountain') return <Mountain className={className} />;
  if (bucket === 'tour') return <Compass className={className} />;
  if (bucket === 'pass_transport') return <Train className={className} />;
  if (bucket === 'landmark') return <Landmark className={className} />;
  return <Ticket className={className} />;
}

function getBookingHref(deal: PartnerDealItem, attractionSlug?: string): string {
  if (deal.offerId) {
    const qs = attractionSlug
      ? `?attraction=${encodeURIComponent(attractionSlug)}`
      : '';
    return `/go/${encodeURIComponent(deal.offerId)}${qs}`;
  }
  return attractionSlug ? '/en/attractions' : '/attractions';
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

export function AttractionComparisonExplorer({
  items,
  featuredBankOffers = [],
  externalCategory,
  onCategoryChange,
  totalCount,
  initialPage = 1,
  pageSize = 24,
  initialDestinations,
  initialCategoryCounts,
}: HomeComparisonShowcaseProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(
    externalCategory || 'all'
  );
  const [selectedDestination, setSelectedDestination] = useState<string>('all');
  const [selectedBank, setSelectedBank] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'views' | 'bestPrice' | 'rating' | 'name'>(
    'views'
  );

  const [loadedItems, setLoadedItems] = useState<AttractionCardItem[]>(items);
  const [page, setPage] = useState<number>(initialPage);
  const [totalItems, setTotalItems] = useState<number>(
    typeof totalCount === 'number' ? totalCount : items.length
  );
  const [serverDestinations, setServerDestinations] = useState<
    Array<[string, number]>
  >(initialDestinations ?? []);
  const [serverCategoryCounts, setServerCategoryCounts] = useState<
    Record<string, number>
  >(initialCategoryCounts ?? {});
  const [isLoadingPage, setIsLoadingPage] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [hasServerFiltered, setHasServerFiltered] = useState<boolean>(false);

  const [extraClicksBySlug] = useState<Record<string, number>>({});
  const [brokenImageKeys, setBrokenImageKeys] = useState<Record<string, boolean>>(
    {}
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  const locale = useLocale();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const didMountFilterEffect = useRef<boolean>(false);

  const formatDealPrice = (amount: number, currency = 'USD'): string =>
    formatPrice(amount, (currency || 'USD').toUpperCase());

  const fetchAttractions = useCallback(
    async (opts: {
      nextPage: number;
      append: boolean;
      category?: string;
      destination?: string;
      search?: string;
      sort?: 'views' | 'bestPrice' | 'rating' | 'name';
    }) => {
      const cat = opts.category ?? selectedCategory;
      const dest = opts.destination ?? selectedDestination;
      const q = (opts.search ?? searchQuery).trim();
      const nextSort = opts.sort ?? sortBy;

      if (opts.append) {
        setIsLoadingMore(true);
      } else {
        setIsLoadingPage(true);
      }

      try {
        const params = new URLSearchParams({
          page: String(opts.nextPage),
          pageSize: String(pageSize || 24),
          category: cat,
          destination: dest,
          q,
          sortBy: nextSort,
        });

        const res = await fetch(`/api/attractions?${params.toString()}`);
        if (!res.ok) return;

        const data = (await res.json()) as AttractionsApiResponse;
        const batch = Array.isArray(data.items) ? data.items : [];

        setLoadedItems((prev) => {
          if (!opts.append) return batch;
          const seen = new Set(prev.map((entry) => entry.id));
          const merged = [...prev];
          for (const entry of batch) {
            if (!seen.has(entry.id)) {
              seen.add(entry.id);
              merged.push(entry);
            }
          }
          return merged;
        });

        setPage(data.page || opts.nextPage);
        if (typeof data.totalCount === 'number') {
          setTotalItems(data.totalCount);
        }
        if (Array.isArray(data.destinations)) {
          setServerDestinations(data.destinations);
        }
        if (data.categoryCounts) {
          setServerCategoryCounts(data.categoryCounts);
        }
        setHasServerFiltered(
          cat !== 'all' || dest !== 'all' || q.length > 0 || nextSort !== 'views'
        );
      } finally {
        setIsLoadingPage(false);
        setIsLoadingMore(false);
      }
    },
    [pageSize, searchQuery, selectedCategory, selectedDestination, sortBy]
  );

  const handleSelectCategory = (nextCat: string) => {
    setSelectedCategory(nextCat);
    onCategoryChange?.(nextCat);
  };

  useEffect(() => {
    if (externalCategory && externalCategory !== selectedCategory) {
      setSelectedCategory(externalCategory);
    }
  }, [externalCategory, selectedCategory]);

  // Trigger server-side query on filter/search/sort changes (debounced for search)
  useEffect(() => {
    if (!didMountFilterEffect.current) {
      didMountFilterEffect.current = true;
      return;
    }

    const timer = setTimeout(() => {
      void fetchAttractions({
        nextPage: 1,
        append: false,
        category: selectedCategory,
        destination: selectedDestination,
        search: searchQuery,
        sort: sortBy,
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [
    selectedCategory,
    selectedDestination,
    searchQuery,
    sortBy,
    fetchAttractions,
  ]);

  const hasMore = loadedItems.length < totalItems;

  // Infinite scroll sentinel
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasMore || isLoadingMore || isLoadingPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchAttractions({ nextPage: page + 1, append: true });
        }
      },
      { rootMargin: '400px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, isLoadingPage, page, fetchAttractions]);

  const handleCopyCode = (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    navigator.clipboard?.writeText(clean).catch(() => { });
    setCopiedCode(clean);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    if (Object.keys(serverCategoryCounts).length > 0) {
      for (const [k, v] of Object.entries(serverCategoryCounts)) {
        map.set(k, Number(v) || 0);
      }
      return map;
    }
    for (const item of loadedItems) {
      const b = getCategoryBucket(item.attractionType);
      map.set(b, (map.get(b) || 0) + 1);
    }
    return map;
  }, [loadedItems, serverCategoryCounts]);

  const destinations = useMemo(() => {
    if (serverDestinations.length > 0) {
      return serverDestinations;
    }
    const map = new Map<string, number>();
    for (const item of loadedItems) {
      const label = [cleanCopy(item.city), cleanCopy(item.country)]
        .filter(Boolean)
        .join(', ');
      if (label) {
        map.set(label, (map.get(label) || 0) + 1);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [loadedItems, serverDestinations]);

  const totalCatalogCount = useMemo(() => {
    if (totalItems > 0) return totalItems;
    const sumFromCats = Array.from(categoryCounts.values()).reduce(
      (a, b) => a + b,
      0
    );
    return sumFromCats > loadedItems.length ? sumFromCats : loadedItems.length;
  }, [totalItems, categoryCounts, loadedItems.length]);

  const bankOptions = useMemo(() => {
    const set = new Set<string>();
    for (const b of featuredBankOffers) {
      if (b.bankOrNetwork?.trim()) set.add(cleanCopy(b.bankOrNetwork));
    }
    for (const item of loadedItems) {
      for (const bo of item.bankOffers || []) {
        if (bo.bankOrNetwork?.trim()) set.add(cleanCopy(bo.bankOrNetwork));
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [loadedItems, featuredBankOffers]);

  const enrichedItems = useMemo(() => {
    return loadedItems.map((item) => {
      const validDeals = (item.partnerDeals || []).filter(
        (d) => typeof d.dealPrice === 'number' && d.dealPrice > 0
      );
      const sortedDeals = [...validDeals].sort(
        (a, b) =>
          (a.dealPrice || Number.MAX_SAFE_INTEGER) -
          (b.dealPrice || Number.MAX_SAFE_INTEGER)
      );
      const bestDeal = sortedDeals[0] || null;
      const viatorDeal =
        validDeals.find((d) => Boolean(d.isViatorBenchmark)) || null;
      const benchmarkDeal =
        viatorDeal ||
        [...validDeals].sort(
          (a, b) =>
            (b.originalPrice || b.dealPrice || 0) -
            (a.originalPrice || a.dealPrice || 0)
        )[0] ||
        null;
      const benchmarkPrice = benchmarkDeal
        ? benchmarkDeal.originalPrice &&
          benchmarkDeal.originalPrice > (benchmarkDeal.dealPrice || 0)
          ? benchmarkDeal.originalPrice
          : benchmarkDeal.dealPrice || 0
        : 0;
      const benchmarkCurrency =
        benchmarkDeal?.currency || bestDeal?.currency || 'USD';
      const bestPrice = bestDeal?.dealPrice || 0;
      const bestCurrency = bestDeal?.currency || 'USD';
      const destinationLabel = [cleanCopy(item.city), cleanCopy(item.country)]
        .filter(Boolean)
        .join(', ');
      const totalClicks = (item.partnerDeals || []).reduce(
        (sum, d) => sum + (Number(d.clickCount) || 0),
        0
      );

      return {
        item,
        totalClicks,
        destinationLabel,
        sortedDeals: sortedDeals.slice(0, 3),
        bestDeal,
        bestPrice,
        bestCurrency,
        benchmarkPrice,
        benchmarkCurrency,
      };
    });
  }, [loadedItems]);

  const filteredItems = useMemo(() => {
    const q = hasServerFiltered ? '' : searchQuery.trim().toLowerCase();

    const list = enrichedItems.filter(({ item, destinationLabel }) => {
      if (!hasServerFiltered) {
        if (
          selectedCategory !== 'all' &&
          getCategoryBucket(item.attractionType) !== selectedCategory
        ) {
          return false;
        }
        if (
          selectedDestination !== 'all' &&
          destinationLabel !== selectedDestination
        ) {
          return false;
        }
      }
      if (selectedBank !== 'all') {
        const hasBank = (item.bankOffers || []).some(
          (bo) =>
            cleanCopy(bo.bankOrNetwork).toLowerCase() ===
            selectedBank.toLowerCase()
        );
        if (!hasBank) return false;
      }
      if (q) {
        const hay = [
          item.name,
          item.city,
          item.country,
          item.attractionType,
          item.description || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const copy = [...list];
    if (sortBy === 'views') {
      copy.sort((a, b) => (b.totalClicks || 0) - (a.totalClicks || 0));
    } else if (sortBy === 'bestPrice') {
      copy.sort(
        (a, b) =>
          (a.bestPrice || Number.MAX_SAFE_INTEGER) -
          (b.bestPrice || Number.MAX_SAFE_INTEGER)
      );
    } else if (sortBy === 'rating') {
      copy.sort(
        (a, b) => Number(b.item.rating || 0) - Number(a.item.rating || 0)
      );
    } else if (sortBy === 'name') {
      copy.sort((a, b) => a.item.name.localeCompare(b.item.name));
    }
    return copy;
  }, [
    enrichedItems,
    hasServerFiltered,
    selectedCategory,
    selectedDestination,
    selectedBank,
    searchQuery,
    sortBy,
  ]);

  const sidebarPanel = (
    <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search attraction or city..."
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pr-3 pl-9 text-xs font-medium text-[#0F172A] placeholder:text-[#475569] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8] dark:focus:border-[#60A5FA]"
        />
      </div>

      {/* Destinations */}
      <div className="border-t border-[#E2E8F0] pt-4 dark:border-white/10">
        <label
          htmlFor="attractions-destination-select"
          className="block text-[11px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]"
        >
          Destinations
        </label>
        <select
          id="attractions-destination-select"
          value={selectedDestination}
          onChange={(e) => setSelectedDestination(e.target.value)}
          className="mt-2 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:[&>option]:bg-[#111827] dark:[&>option]:text-[#F8FAFC] dark:focus:border-[#60A5FA]"
        >
          <option value="all">All Destinations ({totalCatalogCount})</option>
          {destinations.map(([dest, count]) => (
            <option key={dest} value={dest}>
              {dest} ({count})
            </option>
          ))}
        </select>

        {destinations.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {destinations.slice(0, 6).map(([dest, count]) => {
              const active = selectedDestination === dest;
              return (
                <button
                  key={dest}
                  type="button"
                  onClick={() =>
                    setSelectedDestination(active ? 'all' : dest)
                  }
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${active
                      ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8] dark:border-[#60A5FA] dark:bg-sky-950/70 dark:text-[#60A5FA]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'
                    }`}
                >
                  {dest.split(',')[0]} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bank Filter */}
      {bankOptions.length > 0 && (
        <div className="border-t border-[#E2E8F0] pt-4 dark:border-white/10">
          <label
            htmlFor="attractions-bank-select"
            className="block text-[11px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]"
          >
            Your Bank Card
          </label>
          <select
            id="attractions-bank-select"
            value={selectedBank}
            onChange={(e) => setSelectedBank(e.target.value)}
            className="mt-2 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:[&>option]:bg-[#111827] dark:[&>option]:text-[#F8FAFC] dark:focus:border-[#60A5FA]"
          >
            <option value="all">All Cards &amp; Banks</option>
            {bankOptions.map((bank) => (
              <option key={bank} value={bank}>
                {bank}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Live Bank Offers */}
      {featuredBankOffers.length > 0 && (
        <div className="border-t border-[#E2E8F0] pt-4 dark:border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
              Live Bank Offers
            </span>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8] dark:bg-sky-950/70 dark:text-[#60A5FA]">
              {featuredBankOffers.length}
            </span>
          </div>

          <div className="mt-2.5 space-y-2">
            {featuredBankOffers.slice(0, 4).map((bo) => {
              const code = cleanCopy(bo.promoCode);
              return (
                <div
                  key={bo.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-white/10 dark:bg-[#090D16]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                      {cleanCopy(bo.bankOrNetwork)}
                    </span>
                    {code && (
                      <button
                        type="button"
                        onClick={() => handleCopyCode(code)}
                        className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#1D4ED8] ring-1 ring-[#E2E8F0] transition hover:bg-blue-50 dark:bg-[#1E293B] dark:text-[#60A5FA] dark:ring-white/15"
                      >
                        {copiedCode === code ? (
                          <>
                            <Check className="h-2.5 w-2.5 text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-2.5 w-2.5" />
                            <span>{code}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    {cleanCopy(bo.offerHeadline)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div>
      {/* Top Header + Horizontal Category Pills */}
      <section className="border-b border-[#E2E8F0] bg-white dark:border-white/10 dark:bg-[#111827]">
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-2xl">
                Attractions &amp; Ticket Deals
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>{totalCatalogCount} Verified</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORY_FILTERS.map((cat) => {
              const active = selectedCategory === cat.id;
              const count =
                cat.id === 'all'
                  ? totalCatalogCount
                  : categoryCounts.get(cat.id) || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${active
                      ? 'bg-[#1D4ED8] text-white shadow-2xs dark:bg-[#2563EB]'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'
                    }`}
                >
                  <span>{cat.label}</span>
                  <span className="opacity-80">({count})</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Layout */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          {/* Mobile Filter Toggle */}
          <div className="flex items-center justify-between lg:hidden">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((p) => !p)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>
                {mobileFiltersOpen ? 'Hide Filters' : 'Filters & Offers'}
              </span>
            </button>
            <span className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
              {filteredItems.length} of {totalCatalogCount} attractions
            </span>
          </div>

          {/* Left Sidebar */}
          <aside
            className={`w-full shrink-0 lg:sticky lg:top-20 lg:block lg:w-64 xl:w-72 ${mobileFiltersOpen ? 'block' : 'hidden'
              }`}
          >
            {sidebarPanel}
          </aside>

          {/* Right Feed */}
          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] sm:text-sm">
                Showing {filteredItems.length} of {totalCatalogCount} attractions
                {isLoadingPage ? ' (updating...)' : ''}
              </p>

              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'views' | 'bestPrice' | 'rating' | 'name'
                  )
                }
                aria-label="Sort attractions"
                className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="views">Sort: Most Viewed</option>
                <option value="bestPrice">Sort: Best Effective Price</option>
                <option value="rating">Sort: Highest Rated</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>
            </div>

            {filteredItems.length === 0 && !isLoadingPage ? (
              <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-12 text-center dark:border-white/15 dark:bg-[#111827]">
                <p className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  No attractions match your current filter
                </p>
                <button
                  type="button"
                  onClick={() => {
                    handleSelectCategory('all');
                    setSelectedDestination('all');
                    setSelectedBank('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white dark:bg-[#2563EB]"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <AdChunkedGrid
                  items={filteredItems}
                  cardsPerAd={9}
                  maxAds={4}
                  slotId={HORIZONTAL_SLOT_ID}
                  format="fluid"
                  layoutKey={FLUID_LAYOUT_KEY}
                  gridClassName="space-y-4"
                  containerClassName="w-full"
                  getKey={(entry) => entry.item.id}
                  renderItem={({
                    item,
                    destinationLabel,
                    sortedDeals,
                    bestDeal,
                    bestPrice,
                    bestCurrency,
                    benchmarkPrice,
                    benchmarkCurrency,
                  }) => {
                    const hasViatorBenchmark = Boolean(
                      (item.partnerDeals || []).find(
                        (d) =>
                          d.isViatorBenchmark &&
                          typeof d.dealPrice === 'number' &&
                          d.dealPrice > 0
                      )
                    );
                    const ratingNum = Number(item.rating || 0);
                    const totalClicks = (item.partnerDeals || []).reduce(
                      (sum, d) => sum + (Number(d.clickCount) || 0),
                      0
                    );
                    const promoCode = cleanCopy(bestDeal?.couponCode);
                    const imgKey = `${item.slug}::${item.imageUrl || ''}`;
                    const hasBrokenImage = Boolean(brokenImageKeys[imgKey]);

                    return (
                      <article className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs transition hover:border-[#1D4ED8]/40 dark:border-white/10 dark:bg-[#111827] dark:hover:border-sky-400/35 sm:p-5">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-start">
                          {/* Attraction Visual Box */}
                          <div className="relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#1D4ED8] dark:border-white/10 dark:bg-[#090D16] dark:text-[#60A5FA] md:col-span-3 md:h-36">
                            {item.imageUrl && !hasBrokenImage ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                loading="lazy"
                                onError={() =>
                                  setBrokenImageKeys((prev) =>
                                    prev[imgKey]
                                      ? prev
                                      : { ...prev, [imgKey]: true }
                                  )
                                }
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-1.5 text-center">
                                <AttractionCategoryIcon
                                  attractionType={item.attractionType}
                                  className="h-8 w-8"
                                />
                                <span className="px-2 text-[10px] font-bold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                                  {cleanCopy(item.attractionType) ||
                                    'Attraction'}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Center Info */}
                          <div className="space-y-1.5 md:col-span-6">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              {destinationLabel && (
                                <span className="inline-flex items-center gap-1 font-bold text-[#475569] dark:text-[#94A3B8]">
                                  <MapPin className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                                  <span>{destinationLabel}</span>
                                </span>
                              )}

                              {ratingNum > 0 && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-extrabold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                                  <span>{ratingNum.toFixed(1)}</span>
                                </span>
                              )}

                              {totalClicks +
                                (extraClicksBySlug[item.slug] || 0) >
                                0 && (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-bold text-[#475569] dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]">
                                    <Eye className="h-3 w-3 text-[#1D4ED8] dark:text-[#60A5FA]" />
                                    <span>
                                      {(
                                        totalClicks +
                                        (extraClicksBySlug[item.slug] || 0)
                                      ).toLocaleString('en-IN')}
                                    </span>
                                  </span>
                                )}
                            </div>

                            <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
                              <Link
                                href={`/${locale}/attractions/${encodeURIComponent(item.slug)}`}
                                className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                              >
                                {cleanCopy(item.name)}
                              </Link>
                            </h2>

                            {item.description && (
                              <p className="line-clamp-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                                {cleanCopy(item.description)}
                              </p>
                            )}
                          </div>

                          {/* Right Price Summary */}
                          <div className="flex flex-row items-baseline justify-between gap-2 md:col-span-3 md:flex-col md:items-end md:text-right">
                            {benchmarkPrice > 0 && (
                              <div className="text-xs font-semibold text-[#475569] line-through dark:text-[#94A3B8]">
                                <span>
                                  {formatDealPrice(
                                    benchmarkPrice,
                                    benchmarkCurrency
                                  )}
                                </span>
                                <span className="block text-[10px] font-semibold no-underline">
                                  {hasViatorBenchmark
                                    ? 'Viator Benchmark'
                                    : 'Benchmark Rate'}
                                </span>
                              </div>
                            )}

                            {bestPrice > 0 ? (
                              <div>
                                <div className="text-lg font-black text-emerald-600 tabular-nums dark:text-emerald-400">
                                  {formatDealPrice(bestPrice, bestCurrency)}
                                </div>
                                <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                                  {promoCode
                                    ? `Best via ${cleanCopy(bestDeal?.partnerName)} (${promoCode})`
                                    : `Best via ${cleanCopy(bestDeal?.partnerName || 'Partner')}`}
                                </div>
                              </div>
                            ) : (
                              <div className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                                Check live partner rates
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Compare & Book Across OTAs */}
                        {sortedDeals.length > 0 && (
                          <div className="mt-4 border-t border-[#E2E8F0] pt-3.5 dark:border-white/10">
                            <div className="mb-2 text-[11px] font-bold text-[#475569] dark:text-[#94A3B8]">
                              Compare &amp; Book Across OTAs
                            </div>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                              {sortedDeals.map((deal, idx) => {
                                const href = getBookingHref(deal, item.slug);
                                const isBest = idx === 0;
                                return (
                                  <div
                                    key={deal.id}
                                    className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-white/10 dark:bg-[#090D16]"
                                  >
                                    <div>
                                      <div className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                                        {cleanCopy(deal.partnerName)}
                                      </div>
                                      <div
                                        className={`mt-1 text-sm font-black tabular-nums ${isBest
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : 'text-[#0F172A] dark:text-[#F8FAFC]'
                                          }`}
                                      >
                                        {typeof deal.dealPrice === 'number' &&
                                          deal.dealPrice > 0
                                          ? formatDealPrice(
                                            deal.dealPrice,
                                            deal.currency || 'INR'
                                          )
                                          : 'View Rate'}
                                      </div>
                                      <div className="mt-0.5 line-clamp-1 text-[10px] text-[#475569] dark:text-[#94A3B8]">
                                        {deal.couponCode
                                          ? `Code ${cleanCopy(deal.couponCode)}`
                                          : cleanCopy(deal.ticketTierName) ||
                                          'Standard Rate'}
                                      </div>
                                    </div>

                                    <a
                                      href={href}
                                      target="_blank"
                                      rel="noopener noreferrer sponsored"
                                      className={`mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${isBest
                                          ? 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#2563EB]'
                                          : 'border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-100 dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC]'
                                        }`}
                                    >
                                      <span>Book</span>
                                      <ArrowUpRight className="h-3.5 w-3.5" />
                                    </a>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {item.ticketRequirements.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#475569] dark:border-white/10 dark:text-[#94A3B8]">
                            <span>{cleanCopy(item.ticketRequirements[0])}</span>
                            <Link
                              href={`/${locale}/attractions`}
                              className="font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
                            >
                              {destinationLabel}
                            </Link>
                          </div>
                        )}
                      </article>
                    );
                  }}
                />

                {hasMore && (
                  <div
                    ref={loadMoreRef}
                    className="flex flex-col items-center gap-2 py-6"
                  >
                    <button
                      type="button"
                      disabled={isLoadingMore}
                      onClick={() =>
                        void fetchAttractions({
                          nextPage: page + 1,
                          append: true,
                        })
                      }
                      className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A] shadow-2xs transition hover:border-[#1D4ED8] disabled:opacity-60 dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                    >
                      {isLoadingMore
                        ? 'Loading more attractions...'
                        : `Load More (${filteredItems.length} of ${totalCatalogCount})`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export const HomeComparisonShowcase = AttractionComparisonExplorer;