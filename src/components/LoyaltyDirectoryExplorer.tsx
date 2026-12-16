'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  CreditCard,
  Landmark,
  Plane,
  Search,
} from 'lucide-react';
import LinkedCreditCardText, { type MinimalCardSlug } from '@/components/LinkedCreditCardText';

export interface LoyaltyTransferOption {
  issuerAndCard: string;
  ratio: string;
  note?: string;
}

export interface LoyaltyDirectoryItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  launchDate: string;
  overview: string;
  milestones: string[];
  tags?: string[];
  transferOptions: LoyaltyTransferOption[];
}

export interface LoyaltyDirectoryExplorerProps {
  mode: 'airline' | 'hotel';
  locale: string;
  pageTitle: string;
  statusPill: string;
  switchLabel: string;
  switchHref: string;
  searchPlaceholder: string;
  filterGroupTitle: string;
  allFilterLabel: string;
  filterGroups: string[];
  items: LoyaltyDirectoryItem[];
  cardSlugs: MinimalCardSlug[];
}

const COMMON_BANKS = ['HDFC Bank', 'Axis Bank', 'HSBC India', 'Amex India', 'SBI Card', 'RBL Bank'];

export function LoyaltyDirectoryExplorer({
  mode,
  locale,
  pageTitle,
  statusPill,
  switchLabel,
  switchHref,
  searchPlaceholder,
  filterGroupTitle,
  allFilterLabel,
  filterGroups,
  items,
  cardSlugs,
}: LoyaltyDirectoryExplorerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedBank, setSelectedBank] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'compact' | 'expanded'>('compact');
  const [expandedTransferIds, setExpandedTransferIds] = useState<Record<string, boolean>>({});

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedGroup !== 'all') {
        const groupMatch =
          item.badge.toLowerCase().includes(selectedGroup.toLowerCase()) ||
          (item.tags || []).some((t) =>
            t.toLowerCase().includes(selectedGroup.toLowerCase())
          );
        if (!groupMatch) return false;
      }

      if (selectedBank !== 'all') {
        const bankMatch = item.transferOptions.some((opt) =>
          (opt.issuerAndCard + ' ' + (opt.note || ''))
            .toLowerCase()
            .includes(selectedBank.toLowerCase())
        );
        if (!bankMatch) return false;
      }

      if (q) {
        const haystack = [
          item.title,
          item.subtitle,
          item.badge,
          item.overview,
          ...item.milestones,
          ...(item.tags || []),
          ...item.transferOptions.flatMap((o) => [o.issuerAndCard, o.ratio, o.note || '']),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [items, searchQuery, selectedGroup, selectedBank]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
      <div className="border-b border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            {mode === 'airline' ? (
              <Plane className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            ) : (
              <Building2 className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            )}
            <h1 className="text-base font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
              {pageTitle}
            </h1>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              {statusPill}
            </span>
          </div>

          <Link
            href={switchHref}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#0F172A] transition hover:border-[#1D4ED8]/50 dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC] dark:hover:border-sky-400/50"
          >
            <span>{switchLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <aside className="space-y-4 lg:col-span-3">
            <div className="sticky top-20 space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs dark:border-[#1E293B] dark:bg-[#111827]">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pr-2.5 pl-8 text-xs font-medium text-[#0F172A] placeholder:text-[#475569] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8] dark:focus:border-sky-400"
                />
              </div>

              <div>
                <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                  {filterGroupTitle}
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setSelectedGroup('all')}
                    className={
                      'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-bold transition ' +
                      (selectedGroup === 'all'
                        ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]')
                    }
                  >
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-current">
                      {selectedGroup === 'all' && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <span>{allFilterLabel}</span>
                  </button>

                  {filterGroups.map((grp) => {
                    const active = selectedGroup === grp;
                    return (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => setSelectedGroup(grp)}
                        className={
                          'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold transition ' +
                          (active
                            ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                            : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]')
                        }
                      >
                        <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-current">
                          {active && <Check className="h-2.5 w-2.5" />}
                        </span>
                        <span className="truncate">{grp}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
                <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                  BANK TRANSFER
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setSelectedBank('all')}
                    className={
                      'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-bold transition ' +
                      (selectedBank === 'all'
                        ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]')
                    }
                  >
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-current">
                      {selectedBank === 'all' && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <span>All Banks</span>
                  </button>

                  {COMMON_BANKS.map((bank) => {
                    const active = selectedBank === bank;
                    return (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => setSelectedBank(bank)}
                        className={
                          'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold transition ' +
                          (active
                            ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                            : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]')
                        }
                      >
                        <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-current">
                          {active && <Check className="h-2.5 w-2.5" />}
                        </span>
                        <span className="truncate">{bank}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
                <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                  QUICK JUMP TO PROGRAM
                </div>
                <div className="max-h-72 space-y-0.5 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <a
                      key={item.id}
                      href={'#' + item.id}
                      className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#1D4ED8] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#60A5FA]"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA]" />
                      <span className="truncate">{item.title.split(' (')[0]}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          <div className="space-y-4 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
              <span>
                Showing{' '}
                <strong className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  {filteredItems.length}
                </strong>{' '}
                {mode === 'airline' ? 'frequent flyer programs' : 'hotel loyalty programs'}
              </span>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium">View:</span>
                <select
                  aria-label="Density view mode"
                  value={viewMode}
                  onChange={(e) => setViewMode(e.target.value as 'compact' | 'expanded')}
                  className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-bold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#F8FAFC]"
                >
                  <option value="compact">Compact Dense</option>
                  <option value="expanded">Full Detail</option>
                </select>
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-[#1E293B] dark:bg-[#111827]">
                <p className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  No loyalty programs match your current filters
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedGroup('all');
                    setSelectedBank('all');
                  }}
                  className="mt-3 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-bold text-white dark:bg-[#2563EB]"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredItems.map((item) => {
                  const visibleMilestones =
                    viewMode === 'compact' ? item.milestones.slice(0, 3) : item.milestones;

                  return (
                    <section
                      key={item.id}
                      id={item.id}
                      className="scroll-mt-20 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-[#1E293B] dark:bg-[#111827] sm:p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3 dark:border-[#1E293B]">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                              {item.title}
                            </h2>
                            <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-bold text-[#1D4ED8] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#60A5FA]">
                              {item.badge}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                            {item.subtitle}
                          </p>
                        </div>

                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#475569] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8]">
                          <Calendar className="h-3 w-3 shrink-0" />
                          <span>{item.launchDate}</span>
                        </div>
                      </div>

                      <div className="mt-3.5 grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="space-y-3 lg:col-span-7">
                          <div>
                            <h3 className="text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                              PROGRAM OVERVIEW
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[#334155] dark:text-[#CBD5E1] sm:text-[13px]">
                              {item.overview}
                            </p>
                          </div>

                          {item.tags && item.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {item.tags.slice(0, viewMode === 'compact' ? 6 : 12).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-semibold text-[#475569] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}

                          <div>
                            <h3 className="flex items-center gap-1 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                              <Landmark className="h-3 w-3" />
                              <span>KEY MILESTONES</span>
                            </h3>
                            <ul className="mt-1.5 space-y-1 text-xs text-[#334155] dark:text-[#CBD5E1]">
                              {visibleMilestones.map((m) => (
                                <li key={m} className="flex items-start gap-2 leading-relaxed">
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA]" />
                                  <span>{m}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="h-fit rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3 dark:border-[#1E293B] dark:bg-[#090D16]/80 lg:col-span-5">
                          {(() => {
                            const isExpanded = Boolean(expandedTransferIds[item.id]);
                            const maxCompact = 4;
                            const hasOverflow =
                              viewMode === 'compact' && item.transferOptions.length > maxCompact;
                            const visibleTransfers =
                              hasOverflow && !isExpanded
                                ? item.transferOptions.slice(0, maxCompact)
                                : item.transferOptions;
                            const useTwoCols = visibleTransfers.length >= 4;

                            return (
                              <>
                                <div className="flex items-center justify-between gap-2">
                                  <h3 className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-[#0F172A] uppercase dark:text-[#F8FAFC]">
                                    <CreditCard className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                                    <span>CREDIT CARD TRANSFER OPTIONS ({item.transferOptions.length})</span>
                                  </h3>
                                  {hasOverflow && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedTransferIds((prev) => ({
                                          ...prev,
                                          [item.id]: !prev[item.id],
                                        }))
                                      }
                                      className="text-[10px] font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
                                    >
                                      {isExpanded ? 'Show less' : `All ${item.transferOptions.length}`}
                                    </button>
                                  )}
                                </div>

                                <div className={`mt-2 grid gap-2 ${useTwoCols ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                                  {visibleTransfers.map((opt) => {
                                    const isLongText =
                                      opt.issuerAndCard.length > 44 || (opt.note && opt.note.length > 72);
                                    return (
                                      <div
                                        key={opt.issuerAndCard}
                                        className={`rounded-lg border border-[#E2E8F0] bg-white p-2.5 dark:border-[#1E293B] dark:bg-[#111827] ${useTwoCols && isLongText ? 'sm:col-span-2' : ''}`}
                                      >
                                        <div className="flex items-start justify-between gap-2">
                                          <span className="text-[11px] leading-snug font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                                            <LinkedCreditCardText
                                              text={opt.issuerAndCard}
                                              cards={cardSlugs}
                                              locale={locale}
                                            />
                                          </span>
                                          <span className="shrink-0 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                                            {opt.ratio}
                                          </span>
                                        </div>
                                        {opt.note && (
                                          <p className="mt-1 text-[10.5px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                                            <LinkedCreditCardText
                                              text={opt.note}
                                              cards={cardSlugs}
                                              locale={locale}
                                            />
                                          </p>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
