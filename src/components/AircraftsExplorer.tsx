'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  Gauge,
  LayoutGrid,
  Navigation,
  Plane,
  Search,
  Users,
} from 'lucide-react';
import type {
  AviationAircraftItem,
  AviationAirlineItem,
} from '@/lib/aviation-types';
import { DetailVoteButtons } from '@/components/DetailVoteButtons';

const BODY_TYPES = [
  'Wide-body',
  'Narrow-body',
  'Regional Jet',
  'Regional Turboprop',
];

export function AircraftsExplorer({
  initialAircrafts,
  initialAirlines = [],
}: {
  initialAircrafts: AviationAircraftItem[];
  initialAirlines?: AviationAirlineItem[];
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedManufacturer, setSelectedManufacturer] = useState('all');
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [selectedBodyType, setSelectedBodyType] = useState('all');
  const [sortBy, setSortBy] = useState<'popular' | 'range' | 'name'>('popular');

  const airlineLookup = useMemo(() => {
    const map = new Map<string, AviationAirlineItem>();
    for (const al of initialAirlines) {
      map.set(al.name.trim().toLowerCase(), al);
    }
    return map;
  }, [initialAirlines]);

  const enrichedAircrafts = useMemo(() => {
    return initialAircrafts.map((ac) => {
      const countrySet = new Set<string>(ac.operatingCountries || []);
      for (const op of ac.notableOperators) {
        const matched = airlineLookup.get(op.trim().toLowerCase());
        if (matched?.country) countrySet.add(matched.country);
      }
      return {
        ...ac,
        resolvedCountries: Array.from(countrySet).sort((a, b) => a.localeCompare(b)),
      };
    });
  }, [initialAircrafts, airlineLookup]);

  const manufacturers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ac of enrichedAircrafts) {
      counts.set(ac.manufacturer, (counts.get(ac.manufacturer) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [enrichedAircrafts]);

  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ac of enrichedAircrafts) {
      for (const c of ac.resolvedCountries) {
        counts.set(c, (counts.get(c) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [enrichedAircrafts]);

  const filteredAircrafts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedAircrafts.filter((ac) => {
      if (
        selectedManufacturer !== 'all' &&
        ac.manufacturer.toLowerCase() !== selectedManufacturer.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedCountry !== 'all' &&
        !ac.resolvedCountries.some((c) => c.toLowerCase() === selectedCountry.toLowerCase())
      ) {
        return false;
      }
      if (
        selectedBodyType !== 'all' &&
        ac.bodyType.toLowerCase() !== selectedBodyType.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          ac.modelName,
          ac.manufacturer,
          ac.bodyType,
          ac.typicalSeats || '',
          ac.cruiseSpeed || '',
          ac.cabinHighlights || '',
          ...ac.notableOperators,
          ...ac.resolvedCountries,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'range') return (b.rangeKm || 0) - (a.rangeKm || 0);
      if (sortBy === 'name') return a.modelName.localeCompare(b.modelName);
      return 0;
    });
  }, [enrichedAircrafts, searchQuery, selectedManufacturer, selectedCountry, selectedBodyType, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedManufacturer !== 'all' ||
    selectedCountry !== 'all' ||
    selectedBodyType !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedManufacturer('all');
    setSelectedCountry('all');
    setSelectedBodyType('all');
  };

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
              placeholder="Search A350, 787, airline..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pr-2.5 pl-8 text-xs font-medium text-[#0F172A] placeholder:text-[#475569] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8]"
            />
          </div>

          <div>
            <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
              MANUFACTURER
            </div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSelectedManufacturer('all')}
                className={
                  'flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-xs font-bold transition ' +
                  (selectedManufacturer === 'all'
                    ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]')
                }
              >
                <span className="flex items-center gap-2">
                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-current">
                    {selectedManufacturer === 'all' && <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span>All</span>
                </span>
                <span className="text-[10px]">({enrichedAircrafts.length})</span>
              </button>
              {manufacturers.map(([mfr, count]) => {
                const active = selectedManufacturer.toLowerCase() === mfr.toLowerCase();
                return (
                  <button
                    key={mfr}
                    type="button"
                    onClick={() => setSelectedManufacturer(mfr)}
                    className={
                      'flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-xs font-semibold transition ' +
                      (active
                        ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]')
                    }
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-current">
                        {active && <Check className="h-2.5 w-2.5" />}
                      </span>
                      <span className="truncate">{mfr}</span>
                    </span>
                    <span className="text-[10px]">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
            <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
              BODY TYPE
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedBodyType('all')}
                className={
                  'rounded-md px-2 py-1 text-[11px] font-bold transition ' +
                  (selectedBodyType === 'all'
                    ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                    : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8]')
                }
              >
                Any
              </button>
              {BODY_TYPES.map((bt) => (
                <button
                  key={bt}
                  type="button"
                  onClick={() => setSelectedBodyType(bt)}
                  className={
                    'rounded-md px-2 py-1 text-[11px] font-semibold transition ' +
                    (selectedBodyType === bt
                      ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8]')
                  }
                >
                  {bt}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
            <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
              OPERATING COUNTRIES
            </div>
            <div className="max-h-52 space-y-0.5 overflow-y-auto pr-1">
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
                <span className="text-[10px]">({countries.length})</span>
              </button>
              {countries.slice(0, 12).map(([country, count]) => (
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
              {filteredAircrafts.length}
            </strong>{' '}
            commercial aircraft types
          </span>

          <div className="flex items-center gap-2">
            <select
              aria-label="Sort aircraft"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'popular' | 'range' | 'name')}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F172A] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC]"
            >
              <option value="popular">Sort: Popularity</option>
              <option value="range">Sort: Longest Range</option>
              <option value="name">Sort: A–Z</option>
            </select>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1 text-[11px] font-bold text-white dark:bg-[#2563EB]">
              <LayoutGrid className="h-3 w-3" />
              <span>Grid View</span>
            </span>
          </div>
        </div>

        {filteredAircrafts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-[#1E293B] dark:bg-[#111827]">
            <p className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              No aircraft types match your filter criteria
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 rounded-lg bg-[#1D4ED8] px-4 py-1.5 text-xs font-bold text-white dark:bg-[#2563EB]"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filteredAircrafts.map((ac) => (
              <article
                key={ac.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs transition hover:border-[#1D4ED8]/50 dark:border-[#1E293B] dark:bg-[#111827] dark:hover:border-sky-400/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                      {ac.manufacturer}
                    </span>
                    <span className="rounded bg-[#F8FAFC] px-1.5 py-0.5 font-bold text-[#475569] dark:bg-[#090D16] dark:text-[#94A3B8]">
                      {ac.bodyType}
                    </span>
                  </div>

                  {ac.imageUrl && (
                    <div className="mt-2 aspect-[16/9] w-full overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#090D16]">
                      <img
                        src={ac.imageUrl}
                        alt={ac.modelName}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <h3 className="mt-2 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    {ac.modelName}
                  </h3>

                  <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-[10.5px] dark:border-[#1E293B] dark:bg-[#090D16]">
                    <div className="flex items-center gap-1 text-[#475569] dark:text-[#94A3B8]">
                      <Users className="h-3 w-3 shrink-0" />
                      <span className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {ac.typicalSeats || 'Varies'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[#475569] dark:text-[#94A3B8]">
                      <Navigation className="h-3 w-3 shrink-0" />
                      <span className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {ac.rangeKm ? ac.rangeKm.toLocaleString() + ' km' : '—'}
                      </span>
                    </div>
                    {ac.cruiseSpeed && (
                      <div className="col-span-2 flex items-center gap-1 text-[#475569] dark:text-[#94A3B8]">
                        <Gauge className="h-3 w-3 shrink-0" />
                        <span className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          Cruise: {ac.cruiseSpeed}
                        </span>
                      </div>
                    )}
                  </div>

                  {ac.cabinHighlights && (
                    <p className="mt-2 line-clamp-2 text-[11px] leading-snug text-[#475569] dark:text-[#94A3B8]">
                      {ac.cabinHighlights}
                    </p>
                  )}
                </div>

                {ac.notableOperators.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1 border-t border-[#E2E8F0] pt-2 dark:border-[#1E293B]">
                    {ac.notableOperators.slice(0, 4).map((op) => {
                      const matched = airlineLookup.get(op.trim().toLowerCase());
                      return (
                        <span
                          key={op}
                          className="inline-flex items-center gap-1 rounded bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] dark:bg-[#090D16] dark:text-[#94A3B8]"
                        >
                          <Plane className="h-2.5 w-2.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                          <span>{matched?.iataCode ? matched.iataCode + ' ' + op : op}</span>
                        </span>
                      );
                    })}
                  </div>
                )}
                <div className="mt-3 flex items-center justify-end border-t border-[#E2E8F0] pt-2 dark:border-[#1E293B]">
                  <DetailVoteButtons entityType='aircraft' slug={ac.id} compact />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
