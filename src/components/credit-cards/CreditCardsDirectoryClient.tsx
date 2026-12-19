'use client';

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
// Replace these two imports with your exact existing card & ad components:
// import { CreditCardGridItem } from '@/components/credit-cards/CreditCardGridItem';
// import { AdUnit } from '@/components/ads/AdUnit';

export interface CreditCardSummaryItem {
    id: string;
    name: string;
    slug: string;
    issuer_bank: string;
    card_network: string | null;
    card_category: string | null;
    best_used_for: string | null;
    short_description: string | null;
    joining_fee: number | null;
    annual_fee: number | null;
    fee_waiver_label: string | null;
    is_lifetime_free: boolean | null;
    forex_markup: number | null;
    base_earn_label: string | null;
    accelerated_earn_label: string | null;
    rating: number | null;
    image_url: string | null;
    official_url: string | null;
    affiliate_url: string | null;
    is_featured: boolean | null;
    is_hero_featured: boolean | null;
    hero_badge: string | null;
    sort_order: number | null;
}

interface FilterOptions {
    banks: string[];
    categories: string[];
    networks: string[];
}

interface Props {
    locale: string;
    initialCards: CreditCardSummaryItem[];
    initialTotal: number;
    filterOptions: FilterOptions;
    adSlotId?: string;
}

const BATCH_SIZE = 9;

export function CreditCardsDirectoryClient({
    locale,
    initialCards,
    initialTotal,
    filterOptions,
    adSlotId = 'credit-cards-infeed',
}: Props) {
    const [cards, setCards] = useState<CreditCardSummaryItem[]>(initialCards);
    const [total, setTotal] = useState<number>(initialTotal);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadingFilter, setLoadingFilter] = useState(false);

    // Filter states
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedBank, setSelectedBank] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedNetwork, setSelectedNetwork] = useState('');
    const [ltfOnly, setLtfOnly] = useState(false);
    const [zeroForex, setZeroForex] = useState(false);
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    const sentinelRef = useRef<HTMLDivElement | null>(null);
    const isFirstRender = useRef(true);

    const hasMore = cards.length < total;

    const buildQueryString = useCallback(
        (offset: number) => {
            const p = new URLSearchParams();
            p.set('offset', String(offset));
            p.set('limit', String(BATCH_SIZE));
            if (selectedBank) p.set('bank', selectedBank);
            if (selectedCategory) p.set('category', selectedCategory);
            if (selectedNetwork) p.set('network', selectedNetwork);
            if (ltfOnly) p.set('ltf', '1');
            if (zeroForex) p.set('zeroForex', '1');
            if (searchQuery.trim()) p.set('q', searchQuery.trim());
            return p.toString();
        },
        [selectedBank, selectedCategory, selectedNetwork, ltfOnly, zeroForex, searchQuery]
    );

    // Re-fetch first 9 cards whenever filters change
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            setLoadingFilter(true);
            try {
                const res = await fetch(`/api/credit-cards?${buildQueryString(0)}`, {
                    signal: controller.signal,
                });
                if (!res.ok) return;
                const data = await res.json();
                setCards(Array.isArray(data.cards) ? data.cards : []);
                setTotal(Number(data.total ?? 0));
            } catch {
                // ignore abort
            } finally {
                setLoadingFilter(false);
            }
        }, 200);

        return () => {
            controller.abort();
            window.clearTimeout(timer);
        };
    }, [buildQueryString]);

    const loadNextBatch = useCallback(async () => {
        if (loadingMore || loadingFilter || !hasMore) return;
        setLoadingMore(true);
        try {
            const res = await fetch(`/api/credit-cards?${buildQueryString(cards.length)}`);
            if (!res.ok) return;
            const data = await res.json();
            const incoming: CreditCardSummaryItem[] = Array.isArray(data.cards) ? data.cards : [];
            setCards((prev) => {
                const seen = new Set(prev.map((c) => c.id));
                return [...prev, ...incoming.filter((c) => !seen.has(c.id))];
            });
            if (typeof data.total === 'number') {
                setTotal(data.total);
            }
        } finally {
            setLoadingMore(false);
        }
    }, [loadingMore, loadingFilter, hasMore, buildQueryString, cards.length]);

    // Lazy load next 9 cards when sentinel nears viewport
    useEffect(() => {
        const node = sentinelRef.current;
        if (!node || !hasMore) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    void loadNextBatch();
                }
            },
            { rootMargin: '400px 0px' }
        );

        observer.observe(node);
        return () => observer.disconnect();
    }, [hasMore, loadNextBatch]);

    const resetFilters = () => {
        setSearchQuery('');
        setSelectedBank('');
        setSelectedCategory('');
        setSelectedNetwork('');
        setLtfOnly(false);
        setZeroForex(false);
    };

    const activeFilterCount =
        (selectedBank ? 1 : 0) +
        (selectedCategory ? 1 : 0) +
        (selectedNetwork ? 1 : 0) +
        (ltfOnly ? 1 : 0) +
        (zeroForex ? 1 : 0) +
        (searchQuery.trim() ? 1 : 0);

    return (
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {/* Mobile Filter Toggle */}
            <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
                <button
                    type="button"
                    onClick={() => setMobileFiltersOpen((v) => !v)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
                </button>
                <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    Showing {cards.length} of {total} cards
                </span>
            </div>

            {/* Main Two-Column Layout: Full-Height Left Sidebar + 3-Col Card Grid */}
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
                {/* Left Filter Sidebar: NO max-h or overflow-y-auto so all options stay visible */}
                <aside
                    className={`${mobileFiltersOpen ? 'block' : 'hidden'
                        } rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827] lg:sticky lg:top-20 lg:block`}
                >
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 dark:border-white/10">
                        <h2 className="text-xs font-extrabold tracking-wider text-[#0F172A] uppercase dark:text-[#F8FAFC]">
                            Filter Cards
                        </h2>
                        {activeFilterCount > 0 && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
                            >
                                <RotateCcw className="h-3 w-3" />
                                <span>Reset</span>
                            </button>
                        )}
                    </div>

                    <div className="mt-4 space-y-5">
                        {/* Search */}
                        <div>
                            <label className="block text-[11px] font-bold uppercase text-[#475569] dark:text-[#94A3B8]">
                                Search
                            </label>
                            <div className="relative mt-1.5">
                                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                                <input
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Card name, bank, perk..."
                                    className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] py-2 pr-3 pl-8 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC]"
                                />
                            </div>
                        </div>

                        {/* Fee & Forex Toggles */}
                        <div>
                            <div className="text-[11px] font-bold uppercase text-[#475569] dark:text-[#94A3B8]">
                                Fee &amp; Forex Perks
                            </div>
                            <div className="mt-2 space-y-2">
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                                    <input
                                        type="checkbox"
                                        checked={ltfOnly}
                                        onChange={(e) => setLtfOnly(e.target.checked)}
                                        className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                                    />
                                    <span>Lifetime Free (LTF)</span>
                                </label>
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                                    <input
                                        type="checkbox"
                                        checked={zeroForex}
                                        onChange={(e) => setZeroForex(e.target.checked)}
                                        className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                                    />
                                    <span>Zero Forex Markup (0%)</span>
                                </label>
                            </div>
                        </div>

                        {/* Category — All Options Visible */}
                        <div>
                            <div className="text-[11px] font-bold uppercase text-[#475569] dark:text-[#94A3B8]">
                                Category
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCategory('')}
                                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${selectedCategory === ''
                                            ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                                            : 'bg-[#F1F5F9] text-[#334155] hover:bg-slate-200 dark:bg-[#090D16] dark:text-slate-300'
                                        }`}
                                >
                                    All
                                </button>
                                {filterOptions.categories.map((cat) => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setSelectedCategory(selectedCategory === cat ? '' : cat)}
                                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${selectedCategory === cat
                                                ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                                                : 'bg-[#F1F5F9] text-[#334155] hover:bg-slate-200 dark:bg-[#090D16] dark:text-slate-300'
                                            }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Issuer Bank — All Options Visible */}
                        <div>
                            <div className="text-[11px] font-bold uppercase text-[#475569] dark:text-[#94A3B8]">
                                Issuer Bank
                            </div>
                            <div className="mt-2 space-y-1.5">
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                                    <input
                                        type="radio"
                                        name="issuer_bank"
                                        checked={selectedBank === ''}
                                        onChange={() => setSelectedBank('')}
                                    />
                                    <span>All Banks</span>
                                </label>
                                {filterOptions.banks.map((bank) => (
                                    <label
                                        key={bank}
                                        className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                                    >
                                        <input
                                            type="radio"
                                            name="issuer_bank"
                                            checked={selectedBank === bank}
                                            onChange={() => setSelectedBank(bank)}
                                        />
                                        <span>{bank}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Card Network — All Options Visible */}
                        <div>
                            <div className="text-[11px] font-bold uppercase text-[#475569] dark:text-[#94A3B8]">
                                Card Network
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setSelectedNetwork('')}
                                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${selectedNetwork === ''
                                            ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                                            : 'bg-[#F1F5F9] text-[#334155] hover:bg-slate-200 dark:bg-[#090D16] dark:text-slate-300'
                                        }`}
                                >
                                    All
                                </button>
                                {filterOptions.networks.map((net) => (
                                    <button
                                        key={net}
                                        type="button"
                                        onClick={() => setSelectedNetwork(selectedNetwork === net ? '' : net)}
                                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${selectedNetwork === net
                                                ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                                                : 'bg-[#F1F5F9] text-[#334155] hover:bg-slate-200 dark:bg-[#090D16] dark:text-slate-300'
                                            }`}
                                    >
                                        {net}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </aside>

                {/* Right Content: 3x3 Card Batches + 1 Ad Unit After Every 9 Cards */}
                <section>
                    <div className="mb-4 hidden items-center justify-between lg:flex">
                        <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                            Showing <span className="font-extrabold text-[#0F172A] dark:text-white">{cards.length}</span> of{' '}
                            <span className="font-extrabold text-[#0F172A] dark:text-white">{total}</span> credit cards
                        </p>
                        {loadingFilter && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Updating...
                            </span>
                        )}
                    </div>

                    {cards.length === 0 && !loadingFilter ? (
                        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center dark:border-white/10 dark:bg-[#111827]">
                            <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                                No credit cards match your active filters.
                            </p>
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="mt-3 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white"
                            >
                                Reset All Filters
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {cards.map((card, idx) => {
                                const showAdAfterThisCard = (idx + 1) % BATCH_SIZE === 0;
                                const batchNumber = Math.floor((idx + 1) / BATCH_SIZE);

                                return (
                                    <Fragment key={card.id}>
                                        {/* Replace this placeholder card shell with your existing CreditCardGridItem */}
                                        <article className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-[#1D4ED8]/40 dark:border-white/10 dark:bg-[#111827]">
                                            <div>
                                                <div className="text-[11px] font-bold uppercase text-[#1D4ED8] dark:text-[#60A5FA]">
                                                    {card.issuer_bank} {card.card_network ? `• ${card.card_network}` : ''}
                                                </div>
                                                <h3 className="mt-1 text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                                                    <a href={`/${locale}/credit-cards/${card.slug}`}>{card.name}</a>
                                                </h3>
                                                {card.short_description && (
                                                    <p className="mt-1.5 line-clamp-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                                                        {card.short_description}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs dark:border-white/10">
                                                <span className="font-bold">
                                                    {card.is_lifetime_free
                                                        ? 'Lifetime Free'
                                                        : `Annual: ₹${Number(card.annual_fee ?? 0).toLocaleString('en-IN')}`}
                                                </span>
                                                <a
                                                    href={`/${locale}/credit-cards/${card.slug}`}
                                                    className="font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
                                                >
                                                    Details &rarr;
                                                </a>
                                            </div>
                                        </article>

                                        {/* 1 Advertisement every 9 cards */}
                                        {showAdAfterThisCard && (
                                            <div
                                                key={`ad-batch-${batchNumber}`}
                                                className="col-span-full my-1 rounded-2xl border border-[#E2E8F0] bg-white p-3 dark:border-white/10 dark:bg-[#111827]"
                                            >
                                                <div className="mb-1 text-center text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
                                                    Advertisement
                                                </div>
                                                {/* Swap this wrapper with your <AdSenseUnit slot={adSlotId} /> component */}
                                                <div data-ad-slot={adSlotId} data-ad-batch={batchNumber} className="min-h-[90px]" />
                                            </div>
                                        )}
                                    </Fragment>
                                );
                            })}
                        </div>
                    )}

                    {/* Lazy-load sentinel + manual fallback */}
                    <div ref={sentinelRef} className="mt-6 flex flex-col items-center justify-center py-4">
                        {loadingMore ? (
                            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                                <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" />
                                <span>Loading 9 more credit cards...</span>
                            </div>
                        ) : hasMore ? (
                            <button
                                type="button"
                                onClick={() => void loadNextBatch()}
                                className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A] shadow-2xs transition hover:bg-slate-50 dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC] dark:hover:bg-[#1E293B]"
                            >
                                Load More Cards ({total - cards.length} remaining)
                            </button>
                        ) : cards.length > 0 ? (
                            <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                                All {total} credit cards loaded
                            </p>
                        ) : null}
                    </div>
                </section>
            </div>
        </div>
    );
}