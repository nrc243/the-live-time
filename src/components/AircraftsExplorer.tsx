'use client';

import { useMemo, useState } from 'react';
import {
  Factory,
  Gauge,
  Globe,
  Navigation,
  Plane,
  Search,
  Users,
} from 'lucide-react';
import type {
  AviationAircraftItem,
  AviationAirlineItem,
} from '@/lib/aviation-types';

const BODY_TYPES = [
  'Wide-body',
  'Narrow-body',
  'Regional Jet',
  'Regional Turboprop',
];

function AircraftPhotoBanner({ aircraft }: { aircraft: AviationAircraftItem }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!aircraft.imageUrl || imgFailed) {
    return (
      <div className="relative flex aspect-[16/9] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-gradient-to-br from-sky-50/80 via-white to-slate-50 dark:from-[#0d1528] dark:via-[#111c38] dark:to-[#0b1120] px-4 text-center">
        <Plane className="h-9 w-9 text-indigo-400/80" />
        <span className="mt-1.5 text-[11px] font-bold tracking-wide text-slate-500 dark:text-slate-300">
          {aircraft.manufacturer} &bull; {aircraft.bodyType}
        </span>
      </div>
    );
  }

  return (
    <div className="group/photo relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 dark:bg-[#1E293B]">
      <img
        src={aircraft.imageUrl}
        alt={aircraft.modelName}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover transition duration-300 group-hover/photo:scale-[1.02]"
      />
      {aircraft.imageCredit && (
        <div className="absolute right-1.5 bottom-1.5 max-w-[90%] truncate rounded bg-slate-950/70 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-2xs">
          {aircraft.imageSourceUrl ? (
            <a
              href={aircraft.imageSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
              title={aircraft.imageCredit}
            >
              {aircraft.imageCredit}
            </a>
          ) : (
            <span title={aircraft.imageCredit}>{aircraft.imageCredit}</span>
          )}
        </div>
      )}
    </div>
  );
}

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
        if (matched?.country) {
          countrySet.add(matched.country);
        }
      }
      return {
        ...ac,
        resolvedCountries: Array.from(countrySet).sort((a, b) =>
          a.localeCompare(b)
        ),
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
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [enrichedAircrafts]);

  const filteredAircrafts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return enrichedAircrafts.filter((ac) => {
      if (
        selectedManufacturer !== 'all' &&
        ac.manufacturer.toLowerCase() !== selectedManufacturer.toLowerCase()
      ) {
        return false;
      }

      if (
        selectedCountry !== 'all' &&
        !ac.resolvedCountries.some(
          (c) => c.toLowerCase() === selectedCountry.toLowerCase()
        )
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
  }, [
    enrichedAircrafts,
    searchQuery,
    selectedManufacturer,
    selectedCountry,
    selectedBodyType,
  ]);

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
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-xs sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search aircraft name (A350, 787, C919) or operating airline..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2.5 pr-3.5 pl-9 text-sm text-slate-900 dark:text-[#F8FAFC] placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="aircraft-manufacturer" className="sr-only">
              Filter by Manufacturer
            </label>
            <div className="relative">
              <Factory className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
              <select
                id="aircraft-manufacturer"
                value={selectedManufacturer}
                onChange={(e) => setSelectedManufacturer(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2.5 pr-3 pl-9 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] focus:border-indigo-500 focus:bg-white focus:outline-none sm:text-sm"
              >
                <option value="all">
                  All Manufacturers ({manufacturers.length})
                </option>
                {manufacturers.map(([mfr, count]) => (
                  <option key={mfr} value={mfr}>
                    {mfr} ({count})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="aircraft-country" className="sr-only">
              Filter by Operating Country
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
              <select
                id="aircraft-country"
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2.5 pr-3 pl-9 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] focus:border-indigo-500 focus:bg-white focus:outline-none sm:text-sm"
              >
                <option value="all">
                  All Operating Countries ({countries.length})
                </option>
                {countries.map(([country, count]) => (
                  <option key={country} value={country}>
                    {country} ({count})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 text-xs">
          <span className="mr-1 font-semibold text-slate-500 dark:text-slate-300">
            Manufacturer:
          </span>
          <button
            type="button"
            onClick={() => setSelectedManufacturer('all')}
            className={`rounded-full px-3 py-1 font-bold transition ${
              selectedManufacturer === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
            }`}
          >
            All ({enrichedAircrafts.length})
          </button>
          {manufacturers.map(([mfr, count]) => (
            <button
              key={mfr}
              type="button"
              onClick={() => setSelectedManufacturer(mfr)}
              className={`rounded-full px-3 py-1 font-semibold transition ${
                selectedManufacturer === mfr
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
              }`}
            >
              {mfr} ({count})
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-semibold text-slate-500 dark:text-slate-300">Category:</span>
            <button
              type="button"
              onClick={() => setSelectedBodyType('all')}
              className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                selectedBodyType === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
              }`}
            >
              Any
            </button>
            {BODY_TYPES.map((bt) => (
              <button
                key={bt}
                type="button"
                onClick={() => setSelectedBodyType(bt)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  selectedBodyType === bt
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
                }`}
              >
                {bt}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-bold text-orange-600 hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      <div className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC] sm:text-sm">
        Showing {filteredAircrafts.length}{' '}
        {filteredAircrafts.length === 1 ? 'aircraft type' : 'aircraft types'}
      </div>

      {filteredAircrafts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] p-12 text-center">
          <p className="text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
            No aircraft types match your filter criteria
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
            Try clearing your search or switching back to All Manufacturers /
            All Countries.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredAircrafts.map((ac) => (
            <article
              key={ac.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
            >
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="rounded-md bg-slate-900 px-2.5 py-0.5 font-extrabold text-white">
                    {ac.manufacturer}
                  </span>
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-bold text-sky-700 ring-1 ring-inset ring-sky-200/80">
                    {ac.bodyType}
                  </span>
                </div>

                <AircraftPhotoBanner aircraft={ac} />

                <h2 className="mt-3.5 text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                  {ac.modelName}
                </h2>

                <dl className="mt-3 grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 dark:bg-[#090D16] p-3 text-xs">
                  <div>
                    <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-300">
                      <Users className="h-3 w-3" />
                      <span>Capacity</span>
                    </dt>
                    <dd className="mt-0.5 font-bold text-slate-800 dark:text-[#F8FAFC]">
                      {ac.typicalSeats || 'Varies'}
                    </dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-300">
                      <Navigation className="h-3 w-3" />
                      <span>Max Range</span>
                    </dt>
                    <dd className="mt-0.5 font-bold text-slate-800 dark:text-[#F8FAFC]">
                      {ac.rangeKm ? `${ac.rangeKm.toLocaleString()} km` : '—'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-300">
                      <Gauge className="h-3 w-3" />
                      <span>Cruise Speed</span>
                    </dt>
                    <dd className="mt-0.5 font-bold text-slate-800 dark:text-[#F8FAFC]">
                      {ac.cruiseSpeed || '—'}
                    </dd>
                  </div>
                </dl>

                {ac.cabinHighlights && (
                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {ac.cabinHighlights}
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                {ac.notableOperators.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      <Plane className="h-3 w-3 text-orange-500" />
                      <span>
                        Operating Airlines ({ac.notableOperators.length})
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {ac.notableOperators.map((op) => {
                        const matched = airlineLookup.get(
                          op.trim().toLowerCase()
                        );
                        return (
                          <span
                            key={op}
                            className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800"
                          >
                            {matched?.iataCode && (
                              <span className="font-mono text-[10px] font-black text-indigo-950">
                                {matched.iataCode}
                              </span>
                            )}
                            <span>{op}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {ac.resolvedCountries.length > 0 && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-300">
                    <strong className="font-semibold text-slate-700 dark:text-slate-200">
                      Key Countries:
                    </strong>{' '}
                    {ac.resolvedCountries.join(', ')}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}