'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Search,
  Sparkles,
  Tag,
  TrendingUp,
} from 'lucide-react';
import {
  AFFILIATE_CATEGORIES,
  getCategoryLabel,
  type AffiliatePickItem,
} from '@/lib/affiliate-categories';
import { AdBanner } from '@/components/AdBanner';

type SortOption =
  | 'recommended'
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'popular';

export function AffiliatePicksExplorer({
  initialPicks,
  locale,
}: {
  initialPicks: AffiliatePickItem[];
  locale: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [featuredOnly, setFeaturedOnly] = useState<boolean>(false);
  const [couponOnly, setCouponOnly] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'grouped' | 'grid'>('grouped');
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
      if (featuredOnly && !pick.isFeatured) return false;
      if (couponOnly && !pick.couponCode) return false;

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
      if (sortBy === 'popular') {
        const cA = a.clickCount + (localClicks[a.id] || 0);
        const cB = b.clickCount + (localClicks[b.id] || 0);
        return cB - cA;
      }

      // recommended: featured first, then custom sortOrder, then newest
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
    featuredOnly,
    couponOnly,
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
    const clicks = pick.clickCount + (localClicks[pick.id] || 0);

    return (
      <article
        key={pick.id}
        className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-white dark:bg-[#111827] p-4 shadow-xs transition hover:shadow-md ${
          pick.isFeatured
            ? 'border-orange-300/90 ring-1 ring-orange-100'
            : 'border-slate-200/90 hover:border-indigo-300'
        }`}
      >
        <div>
          {/* Top badges */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-[#1E293B] px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              {pick.merchantName}
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              {pick.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  <Sparkles className="h-2.5 w-2.5" />
                  Featured
                </span>
              )}
              {pick.badgeText && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  {pick.badgeText}
                </span>
              )}
            </div>
          </div>

          {/* Optional Product Image */}
          {pick.imageUrl && (
            <div className="mb-3 aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50 dark:bg-[#090D16]">
              <img
                src={pick.imageUrl}
                alt={pick.title}
                loading="lazy"
                className="h-full w-full object-contain p-2"
              />
            </div>
          )}

          {/* Category pill */}
          <div className="mb-1 text-[11px] font-semibold text-indigo-600">
            {getCategoryLabel(pick.category)}
          </div>

          {/* Title & Description */}
          <h3 className="text-base font-extrabold leading-snug text-slate-900 dark:text-[#F8FAFC]">
            {pick.title}
          </h3>

          {pick.description && (
            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {pick.description}
            </p>
          )}

          {/* Tags */}
          {pick.tags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1">
              {pick.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded bg-slate-50 dark:bg-[#090D16] px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-300 ring-1 ring-inset ring-slate-200/70"
                >
                  <Tag className="h-2.5 w-2.5 text-slate-500 dark:text-slate-300" />
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Price, Coupon & CTA */}
        <div className="mt-4 border-t border-slate-100 pt-3">
          {pick.couponCode && (
            <div className="mb-2.5 flex items-center justify-between rounded-lg border border-dashed border-orange-300 bg-orange-50/70 px-2.5 py-1.5 text-xs">
              <span className="font-mono font-bold text-orange-800">
                {pick.couponCode}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(pick.couponCode!)}
                className="inline-flex items-center gap-1 rounded bg-white dark:bg-[#111827] px-2 py-0.5 text-[11px] font-bold text-orange-700 shadow-2xs ring-1 ring-orange-200 hover:bg-orange-100"
              >
                {copiedCode === pick.couponCode ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div>
              {pick.priceLabel ? (
                <div className="text-base font-black tracking-tight text-slate-900 dark:text-[#F8FAFC]">
                  {pick.priceLabel}
                </div>
              ) : pick.numericPrice !== null ? (
                <div className="text-base font-black tracking-tight text-slate-900 dark:text-[#F8FAFC]">
                  {pick.currency} {pick.numericPrice.toLocaleString('en-IN')}
                </div>
              ) : (
                <div className="text-xs font-bold text-teal-700">
                  Check Partner Offer
                </div>
              )}
              <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-300">
                <TrendingUp className="h-3 w-3 text-indigo-500" />
                <span>
                  {clicks.toLocaleString('en-IN')}{' '}
                  {clicks === 1 ? 'click' : 'clicks'}
                </span>
              </div>
            </div>

            <a
              href={`/go/pick/${pick.id}`}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => handleTrackClick(pick.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700"
            >
              <span>Check Deal</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Disclosure Strip */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300 shadow-2xs">
        <span>
          Curated products, travel gear &amp; financial tools vetted by{' '}
          <strong className="text-slate-900">The Live Time</strong>. Outbound
          links may earn an affiliate commission at zero extra cost to you.
        </span>
        <Link
          href={`/${locale}/affiliate-disclosure`}
          className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
        >
          <span>Disclosure</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {/* Search, Sort & Filter Controls */}
      <div className="mb-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gear, eSIM, brand, tag, or promo code..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2 pr-3.5 pl-9 text-sm text-slate-900 dark:text-[#F8FAFC] placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 md:col-span-4">
            <label
              htmlFor="picks-sort"
              className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-300"
            >
              Sort:
            </label>
            <select
              id="picks-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] focus:border-orange-500 focus:outline-none"
            >
              <option value="recommended">Recommended (Featured First)</option>
              <option value="newest">Newest Added</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="popular">Most Popular (Clicks)</option>
            </select>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center justify-end gap-1.5 md:col-span-3">
            <button
              type="button"
              onClick={() => setViewMode('grouped')}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                viewMode === 'grouped'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              By Category
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                viewMode === 'grid'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              All Grid ({filteredPicks.length})
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-3.5 flex items-center gap-2 overflow-x-auto border-t border-slate-100 pt-3 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedCategory === 'all'
                ? 'bg-orange-500 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
            }`}
          >
            All Categories ({initialPicks.length})
          </button>

          {categoriesWithCounts.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat.slug
                  ? 'bg-orange-500 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
              }`}
            >
              {cat.label} ({cat.count})
            </button>
          ))}
        </div>

        {/* Quick Toggles */}
        <div className="mt-3 flex flex-wrap lg:flex-nowrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          <label className="flex cursor-pointer items-center gap-1.5 font-medium">
            <input
              type="checkbox"
              checked={featuredOnly}
              onChange={(e) => setFeaturedOnly(e.target.checked)}
              className="rounded border-slate-300 dark:border-white/15 text-orange-500 focus:ring-orange-500"
            />
            <span>Featured Picks Only</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 font-medium">
            <input
              type="checkbox"
              checked={couponOnly}
              onChange={(e) => setCouponOnly(e.target.checked)}
              className="rounded border-slate-300 dark:border-white/15 text-orange-500 focus:ring-orange-500"
            />
            <span>With Promo Code Only</span>
          </label>
          {(selectedCategory !== 'all' ||
            searchQuery ||
            featuredOnly ||
            couponOnly) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setFeaturedOnly(false);
                setCouponOnly(false);
              }}
              className="font-bold text-orange-600 hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results Display */}
      {filteredPicks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] p-12 text-center">
          <p className="text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
            No active affiliate picks match your filters yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
            Try clearing your search or switching back to All Categories.
          </p>
        </div>
      ) : viewMode === 'grouped' && selectedCategory === 'all' ? (
        <div className="space-y-10">
          {groupedSections.map((section) => (
            <section key={section.slug}>
              <div className="mb-4 flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2">
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] sm:text-xl">
                  {section.label}
                </h2>
                <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  {section.items.length}{' '}
                  {section.items.length === 1 ? 'item' : 'items'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {section.items.map(renderPickCard)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPicks.map(renderPickCard)}
        </div>
      )}

      <div className="mt-8">
        <AdBanner
          slotId={process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR || '5857297371'}
          instanceId="picks-bottom"
          format="auto"
        />
      </div>
    </div>
  );
}