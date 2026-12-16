'use client';

import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Backpack,
  Check,
  CheckSquare,
  Coffee,
  Copy,
  CreditCard,
  Flame,
  Globe,
  Plane,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Star,
  Store,
  Zap,
} from 'lucide-react';
import {
  AFFILIATE_CATEGORIES,
  getCategoryDescription,
  getCategoryLabel,
  type AffiliatePickItem,
} from '@/lib/affiliate-categories';
import { AdBanner } from '@/components/AdBanner';

type SortOption =
  | 'popular'
  | 'recommended'
  | 'newest'
  | 'price_asc'
  | 'price_desc';

function CategoryBadgeIcon({ slug }: { slug: string }) {
  const s = slug.toLowerCase();
  if (s.includes('travel-gear') || s.includes('luggage')) {
    return <Backpack className="h-3.5 w-3.5" />;
  }
  if (s.includes('esim') || s.includes('connectivity')) {
    return <Globe className="h-3.5 w-3.5" />;
  }
  if (s.includes('coffee') || s.includes('kitchen')) {
    return <Coffee className="h-3.5 w-3.5" />;
  }
  if (s.includes('tech') || s.includes('power') || s.includes('audio')) {
    return <Zap className="h-3.5 w-3.5" />;
  }
  if (s.includes('credit') || s.includes('finance')) {
    return <CreditCard className="h-3.5 w-3.5" />;
  }
  if (s.includes('flight') || s.includes('hotel')) {
    return <Plane className="h-3.5 w-3.5" />;
  }
  if (s.includes('insurance') || s.includes('forex')) {
    return <ShieldCheck className="h-3.5 w-3.5" />;
  }
  return <Sparkles className="h-3.5 w-3.5" />;
}

function extractDiscountBadge(pick: AffiliatePickItem): string | null {
  const candidates = [pick.badgeText || '', ...pick.tags];
  for (const raw of candidates) {
    const match = raw.match(/(\d+\s*%\s*OFF)/i);
    if (match?.[1]) {
      return match[1].toUpperCase().replace(/\s+/g, ' ');
    }
  }
  return null;
}

function getCtaLabel(pick: AffiliatePickItem): string {
  const cat = pick.category.toLowerCase();
  const title = pick.title.toLowerCase();
  if (cat.includes('esim') || title.includes('esim')) {
    return 'Claim eSIM Deal';
  }
  const merchant = (pick.merchantName || '').trim();
  if (merchant) {
    return `Get Deal on ${merchant}`;
  }
  return 'Get Deal';
}

export function AffiliatePicksExplorer({
  initialPicks,
}: {
  initialPicks: AffiliatePickItem[];
  locale: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [bestDiscountsOnly, setBestDiscountsOnly] = useState<boolean>(false);
  const [staffVettedOnly, setStaffVettedOnly] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [localClicks, setLocalClicks] = useState<Record<string, number>>({});

  const categoriesWithCounts = useMemo(() => {
    const countMap = new Map<string, number>();
    for (const pick of initialPicks) {
      countMap.set(pick.category, (countMap.get(pick.category) || 0) + 1);
    }

    const orderedSlugs: string[] = [];
    for (const cat of AFFILIATE_CATEGORIES) {
      if (countMap.has(cat.slug)) {
        orderedSlugs.push(cat.slug);
      }
    }
    for (const slug of countMap.keys()) {
      if (!orderedSlugs.includes(slug)) {
        orderedSlugs.push(slug);
      }
    }

    return orderedSlugs.map((slug) => ({
      slug,
      label: getCategoryLabel(slug),
      count: countMap.get(slug) || 0,
    }));
  }, [initialPicks]);

  const filteredPicks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matches = initialPicks.filter((pick) => {
      if (selectedCategory !== 'all' && pick.category !== selectedCategory) {
        return false;
      }
      if (staffVettedOnly && !pick.isFeatured) return false;
      if (bestDiscountsOnly) {
        const hasDiscount =
          Boolean(pick.couponCode) ||
          Boolean(extractDiscountBadge(pick)) ||
          Boolean(pick.badgeText && /off|deal|save|discount/i.test(pick.badgeText));
        if (!hasDiscount) return false;
      }

      if (q) {
        const haystack = [
          pick.title,
          pick.merchantName,
          pick.description || '',
          pick.badgeText || '',
          pick.couponCode || '',
          getCategoryLabel(pick.category),
          ...pick.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'popular') {
        const cA = a.clickCount + (localClicks[a.id] || 0);
        const cB = b.clickCount + (localClicks[b.id] || 0);
        if (cB !== cA) return cB - cA;
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return a.sortOrder - b.sortOrder;
      }
      if (sortBy === 'newest') {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (sortBy === 'price_asc') {
        const pA = a.numericPrice ?? Number.POSITIVE_INFINITY;
        const pB = b.numericPrice ?? Number.POSITIVE_INFINITY;
        if (pA === pB) return a.sortOrder - b.sortOrder;
        return pA - pB;
      }
      if (sortBy === 'price_desc') {
        const pA = a.numericPrice ?? -1;
        const pB = b.numericPrice ?? -1;
        if (pA === pB) return a.sortOrder - b.sortOrder;
        return pB - pA;
      }

      if (a.isFeatured !== b.isFeatured) {
        return a.isFeatured ? -1 : 1;
      }
      if (a.sortOrder !== b.sortOrder) {
        return a.sortOrder - b.sortOrder;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    initialPicks,
    selectedCategory,
    searchQuery,
    sortBy,
    bestDiscountsOnly,
    staffVettedOnly,
    localClicks,
  ]);

  const groupedSections = useMemo(() => {
    const groups = new Map<string, AffiliatePickItem[]>();
    for (const pick of filteredPicks) {
      const list = groups.get(pick.category) || [];
      list.push(pick);
      groups.set(pick.category, list);
    }

    const orderedSlugs: string[] = [];
    for (const cat of AFFILIATE_CATEGORIES) {
      if (groups.has(cat.slug)) orderedSlugs.push(cat.slug);
    }
    for (const slug of groups.keys()) {
      if (!orderedSlugs.includes(slug)) orderedSlugs.push(slug);
    }

    return orderedSlugs.map((slug) => ({
      slug,
      label: getCategoryLabel(slug),
      description: getCategoryDescription(slug),
      items: groups.get(slug) || [],
    }));
  }, [filteredPicks]);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleTrackClick = (id: string) => {
    setLocalClicks((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const renderPickCard = (pick: AffiliatePickItem) => {
    const discountBadge = extractDiscountBadge(pick);
    const secondaryBadge =
      pick.badgeText && pick.badgeText.toUpperCase() !== discountBadge
        ? pick.badgeText
        : pick.isFeatured
          ? 'Top Staff Vetted'
          : null;

    return (
      <article
        key={pick.id}
        className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs transition hover:border-[#1D4ED8]/40 hover:shadow-md dark:border-[#1E293B] dark:bg-[#111827] dark:hover:border-sky-400/40"
      >
        <div>
          {/* Top Bar: Merchant Pill + Right Badge */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F172A] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#E2E8F0]">
              <Store className="h-3 w-3 text-[#475569] dark:text-[#94A3B8]" />
              <span>{pick.merchantName}</span>
            </span>

            {secondaryBadge && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                <span>{secondaryBadge}</span>
              </span>
            )}
          </div>

          {/* Centered Product Image Box */}
          <div className="mb-3.5 flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-[#1E293B] dark:bg-white">
            {pick.imageUrl ? (
              <img
                src={pick.imageUrl}
                alt={pick.title}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-[#475569]">
                <CategoryBadgeIcon slug={pick.category} />
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  {getCategoryLabel(pick.category)}
                </span>
              </div>
            )}
          </div>

          {/* Title & Description */}
          <h3 className="line-clamp-2 text-[15px] font-extrabold leading-snug text-[#0F172A] dark:text-[#F8FAFC]">
            {pick.title}
          </h3>

          {pick.description && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              {pick.description}
            </p>
          )}
        </div>

        {/* Bottom Price, Promo & CTA */}
        <div className="mt-4">
          {pick.couponCode && (
            <div className="mb-2.5 flex items-center justify-between rounded-lg border border-dashed border-blue-300 bg-blue-50/70 px-2.5 py-1.5 text-xs dark:border-sky-400/30 dark:bg-sky-950/40">
              <span className="font-mono font-extrabold text-[#1D4ED8] dark:text-[#60A5FA]">
                {pick.couponCode}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(pick.couponCode!)}
                className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[11px] font-bold text-[#1D4ED8] shadow-2xs ring-1 ring-blue-200 hover:bg-blue-50 dark:bg-[#090D16] dark:text-[#60A5FA] dark:ring-sky-400/30"
              >
                {copiedCode === pick.couponCode ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Price + Buy Link on Same Line */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              {pick.priceLabel ? (
                <span className="truncate text-base font-black tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                  {pick.priceLabel}
                </span>
              ) : pick.numericPrice !== null ? (
                <span className="truncate text-base font-black tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                  {pick.currency === 'INR' ? '₹' : `${pick.currency} `}
                  {pick.numericPrice.toLocaleString('en-IN')}
                </span>
              ) : (
                <span className="truncate text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                  Partner Deal
                </span>
              )}

              {discountBadge && (
                <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-500/30">
                  {discountBadge}
                </span>
              )}
            </div>

            <a
              href={`/go/pick/${pick.id}`}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => handleTrackClick(pick.id)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              <span>Buy</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </article>
    );
  };

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    searchQuery.trim() !== '' ||
    bestDiscountsOnly ||
    staffVettedOnly;

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setBestDiscountsOnly(false);
    setStaffVettedOnly(false);
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Sticky Filter Sidebar (Matches Credit Cards, Airlines, Aircrafts & Lounges) */}
      <aside className="lg:col-span-3">
        <div className="sticky top-20 space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs dark:border-[#1E293B] dark:bg-[#111827]">
          {/* Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gear, eSIMs, tech..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pr-2.5 pl-8 text-xs font-medium text-[#0F172A] placeholder:text-[#475569] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8]"
            />
          </div>

          {/* Categories Filter Group */}
          <div>
            <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
              CATEGORIES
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
                <span className="flex items-center gap-1.5 truncate">
                  <Flame className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">All Deals</span>
                </span>
                <span className="text-[10px] opacity-80">({initialPicks.length})</span>
              </button>

              {categoriesWithCounts.map((cat) => {
                const active = selectedCategory === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-semibold transition ${
                      active
                        ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <CategoryBadgeIcon slug={cat.slug} />
                      <span className="truncate">{cat.label}</span>
                    </span>
                    <span className="text-[10px] opacity-80">({cat.count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Deal Highlights Filter Group */}
          <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
            <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
              DEAL FILTERS
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setBestDiscountsOnly((prev) => !prev)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold transition ${
                  bestDiscountsOnly
                    ? 'bg-blue-50 font-bold text-[#1D4ED8] dark:bg-sky-950/50 dark:text-[#60A5FA]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {bestDiscountsOnly ? (
                  <CheckSquare className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]" />
                ) : (
                  <Square className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>Best Discounts</span>
              </button>

              <button
                type="button"
                onClick={() => setStaffVettedOnly((prev) => !prev)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold transition ${
                  staffVettedOnly
                    ? 'bg-blue-50 font-bold text-[#1D4ED8] dark:bg-sky-950/50 dark:text-[#60A5FA]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {staffVettedOnly ? (
                  <CheckSquare className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]" />
                ) : (
                  <Square className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>Top Staff Vetted</span>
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
      </aside>

      {/* Right Results Column */}
      <div className="space-y-4 lg:col-span-9">
        {/* Compact Results & Sort Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs dark:border-[#1E293B] dark:bg-[#111827]">
          <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
            Showing{' '}
            <strong className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              {filteredPicks.length}
            </strong>{' '}
            picks across{' '}
            <strong className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              {groupedSections.length}
            </strong>{' '}
            categories
          </span>

          <select
            aria-label="Sort affiliate picks"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC]"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="recommended">Sort: Recommended</option>
            <option value="newest">Sort: Newest Added</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        {/* Category Sections & Uniform Card Grid */}
        {filteredPicks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center dark:border-[#1E293B] dark:bg-[#111827]">
            <p className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              No active affiliate picks match your filters
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
              Try clearing your search or switching back to All Deals.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#1E40AF] dark:bg-[#2563EB]"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-7">
            {groupedSections.map((section) => (
              <section key={section.slug}>
                <div className="mb-3">
                  <h2 className="text-base font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
                    {section.label}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                    {section.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {section.items.map(renderPickCard)}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
