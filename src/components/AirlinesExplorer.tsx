'use client';
import { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  Globe,
  LayoutGrid,
  Search,
} from 'lucide-react';
import type { AviationAirlineItem } from '@/lib/aviation-types';
import { DetailVoteButtons } from '@/components/DetailVoteButtons';
import { AdChunkedGrid } from '@/components/AdChunkedGrid';

const HORIZONTAL_SLOT_ID = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HZ_ID ?? '';
const FLUID_LAYOUT_KEY = '-ef+6k-30-ac+ty';
const ALLIANCE_GROUPS = ['Star Alliance', 'oneworld', 'SkyTeam', 'Independent'];
const CARRIER_TYPES = ['Full-Service', 'Low-Cost', 'Hybrid', 'Regional'];
export function AirlinesExplorer({
  initialAirlines,
}: {
  initialAirlines: AviationAirlineItem[];
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [selectedAlliance, setSelectedAlliance] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [groupByCountry, setGroupByCountry] = useState(true);
  const [sortBy, setSortBy] = useState<'popular' | 'name'>('popular');
  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const al of initialAirlines) {
      counts.set(al.country, (counts.get(al.country) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [initialAirlines]);
  const filteredAirlines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = initialAirlines.filter((al) => {
      if (selectedCountry !== 'all' && al.country !== selectedCountry) return false;
      if (selectedAlliance !== 'all') {
        const allStr = (al.alliance || '').toLowerCase();
        if (!allStr.includes(selectedAlliance.toLowerCase())) return false;
      }
      if (selectedType !== 'all' && al.airlineType !== selectedType) return false;
      if (q) {
        const haystack = [
          al.name,
          al.iataCode || '',
          al.icaoCode || '',
          al.country,
          al.alliance || '',
          al.airlineType,
          al.loyaltyProgram || '',
          ...al.hubAirports,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [initialAirlines, searchQuery, selectedCountry, selectedAlliance, selectedType, sortBy]);
  const groupedByCountry = useMemo(() => {
    const map = new Map<string, AviationAirlineItem[]>();
    for (const al of filteredAirlines) {
      const arr = map.get(al.country) || [];
      arr.push(al);
      map.set(al.country, arr);
    }
    return Array.from(map.entries());
  }, [filteredAirlines]);
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCountry !== 'all' ||
    selectedAlliance !== 'all' ||
    selectedType !== 'all';
  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCountry('all');
    setSelectedAlliance('all');
    setSelectedType('all');
  };
  const renderAirlineCard = (al: AviationAirlineItem) => (
    <article
      key={al.id}
      className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs transition hover:border-[#1D4ED8]/50 dark:border-[#1E293B] dark:bg-[#111827] dark:hover:border-sky-400/50"
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <span className="font-mono font-extrabold text-[#1D4ED8] dark:text-[#60A5FA]">
            {al.iataCode || '—'}
            {al.icaoCode ? ' / ' + al.icaoCode : ''}
          </span>
          <span className="rounded bg-[#F8FAFC] px-1.5 py-0.5 font-bold text-[#475569] dark:bg-[#090D16] dark:text-[#94A3B8]">
            {al.airlineType}
          </span>
        </div>
        <h3 className="mt-1.5 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
          {al.name}
        </h3>
        <div className="mt-2 flex flex-wrap gap-1">
          {al.alliance && (
            <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[9.5px] font-bold text-sky-700 dark:text-sky-300">
              {al.alliance}
            </span>
          )}
          {al.loyaltyProgram && (
            <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
              {al.loyaltyProgram}
            </span>
          )}
        </div>
        {al.hubAirports.length > 0 && (
          <p className="mt-2 line-clamp-2 text-[11px] leading-snug text-[#475569] dark:text-[#94A3B8]">
            <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Hubs:</strong>{' '}
            {al.hubAirports.join(', ')}
          </p>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2 text-[11px] dark:border-[#1E293B]">
        <span className="truncate text-[#475569] dark:text-[#94A3B8]">{al.country}</span>
        <DetailVoteButtons entityType="airline" slug={al.id} compact />
        {al.websiteUrl && (
          <a
            href={al.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
          >
            <span>Website</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </article>
  );
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <aside className="lg:col-span-3">
        <div className="sticky top-20 space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search airline, IATA, hub..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pr-2.5 pl-8 text-xs font-medium text-[#0F172A] placeholder:text-[#475569] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8]"
            />
          </div>
          <div>
            <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
              ALLIANCES
            </div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSelectedAlliance('all')}
                className={
                  'flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-xs font-bold transition ' +
                  (selectedAlliance === 'all'
                    ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]')
                }
              >
                <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-current">
                  {selectedAlliance === 'all' && <Check className="h-2.5 w-2.5" />}
                </span>
                <span>All Alliances</span>
              </button>
              {ALLIANCE_GROUPS.map((all) => {
                const active = selectedAlliance === all;
                return (
                  <button
                    key={all}
                    type="button"
                    onClick={() => setSelectedAlliance(all)}
                    className={
                      'flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-xs font-semibold transition ' +
                      (active
                        ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]')
                    }
                  >
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-current">
                      {active && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <span>{all}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
            <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
              CARRIER TYPE
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedType('all')}
                className={
                  'rounded-md px-2 py-1 text-[11px] font-bold transition ' +
                  (selectedType === 'all'
                    ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                    : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8]')
                }
              >
                Any
              </button>
              {CARRIER_TYPES.map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onClick={() => setSelectedType(ct)}
                  className={
                    'rounded-md px-2 py-1 text-[11px] font-semibold transition ' +
                    (selectedType === ct
                      ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8]')
                  }
                >
                  {ct}
                </button>
              ))}
            </div>
          </div>
          <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
            <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
              COUNTRIES JUMP LIST
            </div>
            <div className="max-h-60 space-y-0.5 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => setSelectedCountry('all')}
                className={
                  'flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-[11px] ' +
                  (selectedCountry === 'all'
                    ? 'bg-blue-50 font-bold text-[#1D4ED8] dark:bg-sky-950/50 dark:text-[#60A5FA]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] dark:text-[#94A3B8] dark:hover:bg-[#090D16]')
                }
              >
                <span>All Countries</span>
                <span className="text-[10px]">({initialAirlines.length})</span>
              </button>
              {countries.map(([country, count]) => (
                <button
                  key={country}
                  type="button"
                  onClick={() => setSelectedCountry(country)}
                  className={
                    'flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-[11px] ' +
                    (selectedCountry === country
                      ? 'bg-blue-50 font-bold text-[#1D4ED8] dark:bg-sky-950/50 dark:text-[#60A5FA]'
                      : 'text-[#475569] hover:bg-[#F8FAFC] dark:text-[#94A3B8] dark:hover:bg-[#090D16]')
                  }
                >
                  <span className="truncate">{country}</span>
                  <span className="text-[10px]">({count})</span>
                </button>
              ))}
            </div>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="w-full rounded-lg border border-[#E2E8F0] py-1.5 text-[11px] font-bold text-[#1D4ED8] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:text-[#60A5FA]"
            >
              Reset Filters
            </button>
          )}
        </div>
      </aside>
      <div className="space-y-4 lg:col-span-9">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs dark:border-[#1E293B] dark:bg-[#111827]">
          <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
            Showing{' '}
            <strong className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              {filteredAirlines.length}
            </strong>{' '}
            airlines across{' '}
            <strong className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              {groupedByCountry.length}
            </strong>{' '}
            countries
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGroupByCountry((prev) => !prev)}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F172A] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC]"
            >
              View: {groupByCountry ? 'By Country' : 'All Grid'}
            </button>
            <select
              aria-label="Sort airlines"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'popular' | 'name')}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F172A] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC]"
            >
              <option value="popular">Sort: Popularity</option>
              <option value="name">Sort: A–Z</option>
            </select>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1 text-[11px] font-bold text-white dark:bg-[#2563EB]">
              <LayoutGrid className="h-3 w-3" />
              <span>Grid View</span>
            </span>
          </div>
        </div>
        {filteredAirlines.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-[#1E293B] dark:bg-[#111827]">
            <p className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              No airlines match your current filters
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 rounded-lg bg-[#1D4ED8] px-4 py-1.5 text-xs font-bold text-white dark:bg-[#2563EB]"
            >
              Reset All Filters
            </button>
          </div>
        ) : groupByCountry ? (
          <div className="space-y-6">
            {groupByCountry ? (
              <AdChunkedGrid
                items={groupedByCountry}
                cardsPerAd={3}
                maxAds={6}
                slotId={HORIZONTAL_SLOT_ID}
                format="fluid"
                layoutKey={FLUID_LAYOUT_KEY}
                gridClassName="space-y-6"
                containerClassName="w-full"
                getKey={([country]) => country}
                renderItem={([country, list]) => (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2 dark:border-[#1E293B]">
                      <div className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                        <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-base">
                          {country}
                        </h2>
                      </div>
                      <span className="rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[10px] font-bold text-[#475569] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]">
                        {list.length} {list.length === 1 ? 'airline' : 'airlines'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {list.map(renderAirlineCard)}
                    </div>
                  </section>
                )}
              />
            ) : (
              <AdChunkedGrid
                items={filteredAirlines}
                cardsPerAd={9}
                maxAds={6}
                slotId={HORIZONTAL_SLOT_ID}
                format="fluid"
                layoutKey={FLUID_LAYOUT_KEY}
                gridClassName="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3"
                containerClassName="w-full"
                getKey={(al) => al.id}
                renderItem={renderAirlineCard}
              />
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filteredAirlines.map(renderAirlineCard)}
          </div>
        )}
      </div>
    </div>
  );
}
