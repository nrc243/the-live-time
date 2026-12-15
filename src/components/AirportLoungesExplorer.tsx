'use client';

import { useMemo, useState } from 'react';
import {
  Clock,
  CreditCard,
  Globe,
  MapPin,
  Search,
  Star,
} from 'lucide-react';
import type { AviationLoungeItem } from '@/lib/aviation-types';

const NETWORK_FILTERS = [
  'Priority Pass',
  'DreamFolks',
  'RuPay',
  'Visa',
  'Mastercard',
  'Amex',
  'DragonPass',
];

export function AirportLoungesExplorer({
  initialLounges,
}: {
  initialLounges: AviationLoungeItem[];
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [selectedCity, setSelectedCity] = useState('all');
  const [selectedNetwork, setSelectedNetwork] = useState('all');
  const [groupByAirport, setGroupByAirport] = useState(true);

  // Countries sorted by lounge count descending
  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lng of initialLounges) {
      counts.set(lng.country, (counts.get(lng.country) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [initialLounges]);

  // Cities scoped to the currently selected country
  const cities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lng of initialLounges) {
      if (selectedCountry !== 'all' && lng.country !== selectedCountry) {
        continue;
      }
      counts.set(lng.city, (counts.get(lng.city) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [initialLounges, selectedCountry]);

  const handleCountryChange = (nextCountry: string) => {
    setSelectedCountry(nextCountry);
    if (nextCountry === 'all') return;
    const cityStillValid = initialLounges.some(
      (l) => l.country === nextCountry && l.city === selectedCity
    );
    if (!cityStillValid) {
      setSelectedCity('all');
    }
  };

  const filteredLounges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return initialLounges.filter((lng) => {
      if (selectedCountry !== 'all' && lng.country !== selectedCountry) {
        return false;
      }
      if (selectedCity !== 'all' && lng.city !== selectedCity) {
        return false;
      }
      if (selectedNetwork !== 'all') {
        const netLower = selectedNetwork.toLowerCase();
        const matchesNetwork =
          lng.accessNetworks.some((n) => n.toLowerCase().includes(netLower)) ||
          (lng.eligibleCardsNote || '').toLowerCase().includes(netLower);
        if (!matchesNetwork) return false;
      }
      if (q) {
        const haystack = [
          lng.loungeName,
          lng.airportCode,
          lng.airportName,
          lng.city,
          lng.country,
          lng.terminal || '',
          lng.eligibleCardsNote || '',
          ...lng.accessNetworks,
          ...lng.amenities,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    initialLounges,
    searchQuery,
    selectedCountry,
    selectedCity,
    selectedNetwork,
  ]);

  const airportGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        airportCode: string;
        airportName: string;
        city: string;
        country: string;
        lounges: AviationLoungeItem[];
      }
    >();

    for (const lng of filteredLounges) {
      const existing = groups.get(lng.airportCode);
      if (!existing) {
        groups.set(lng.airportCode, {
          airportCode: lng.airportCode,
          airportName: lng.airportName,
          city: lng.city,
          country: lng.country,
          lounges: [lng],
        });
      } else {
        existing.lounges.push(lng);
      }
    }

    return Array.from(groups.values());
  }, [filteredLounges]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCountry !== 'all' ||
    selectedCity !== 'all' ||
    selectedNetwork !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCountry('all');
    setSelectedCity('all');
    setSelectedNetwork('all');
  };

  const renderLoungeCard = (lng: AviationLoungeItem) => (
    <article
      key={lng.id}
      className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-amber-100 px-2.5 py-1 font-mono text-xs font-black text-amber-900">
              {lng.airportCode}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300">
              <MapPin className="h-3.5 w-3.5 text-orange-500" />
              {lng.city}, {lng.country}
            </span>
          </div>

          {lng.rating && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-extrabold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
              <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
              {lng.rating}
            </span>
          )}
        </div>

        <h3 className="mt-2.5 text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] sm:text-lg">
          {lng.loungeName}
        </h3>
        <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-300">
          {lng.airportName}
          {lng.terminal ? ` • ${lng.terminal}` : ''}
        </p>

        {lng.operatingHours && (
          <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-[#1E293B] px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <Clock className="h-3 w-3 text-slate-500 dark:text-slate-300" />
            <span>{lng.operatingHours}</span>
          </div>
        )}

        {lng.eligibleCardsNote && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 dark:bg-[#090D16] p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            <CreditCard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <span>{lng.eligibleCardsNote}</span>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
        {lng.accessNetworks.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {lng.accessNetworks.map((net) => (
              <span
                key={net}
                className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700"
              >
                {net}
              </span>
            ))}
          </div>
        )}

        {lng.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {lng.amenities.map((am) => (
              <span
                key={am}
                className="rounded bg-slate-100 dark:bg-[#1E293B] px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300"
              >
                {am}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );

  return (
    <div className="space-y-6">
      {/* Search, Country & City Filter Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-xs sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search Box */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search airport code (DEL, SIN), lounge, terminal, card..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2.5 pr-3.5 pl-9 text-sm text-slate-900 dark:text-[#F8FAFC] placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Country Select */}
          <div className="md:col-span-3">
            <label htmlFor="lounge-country" className="sr-only">
              Filter by Country
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
              <select
                id="lounge-country"
                value={selectedCountry}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2.5 pr-3 pl-9 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] focus:border-indigo-500 focus:bg-white focus:outline-none sm:text-sm"
              >
                <option value="all">
                  All Countries ({initialLounges.length})
                </option>
                {countries.map(([country, count]) => (
                  <option key={country} value={country}>
                    {country} ({count})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* City Select */}
          <div className="md:col-span-4">
            <label htmlFor="lounge-city" className="sr-only">
              Filter by City
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
              <select
                id="lounge-city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2.5 pr-3 pl-9 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] focus:border-indigo-500 focus:bg-white focus:outline-none sm:text-sm"
              >
                <option value="all">
                  {selectedCountry === 'all'
                    ? `All Cities (${cities.length})`
                    : `All Cities in ${selectedCountry} (${cities.length})`}
                </option>
                {cities.map(([city, count]) => (
                  <option key={city} value={city}>
                    {city} ({count})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Quick Country Pills */}
        <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 pt-3 no-scrollbar">
          <button
            type="button"
            onClick={() => handleCountryChange('all')}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
              selectedCountry === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
            }`}
          >
            All ({initialLounges.length})
          </button>
          {countries.map(([country, count]) => (
            <button
              key={country}
              type="button"
              onClick={() => handleCountryChange(country)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                selectedCountry === country
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
              }`}
            >
              {country} ({count})
            </button>
          ))}
        </div>

        {/* Access Network Filter + View Mode */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-slate-500 dark:text-slate-300">Access:</span>
            <button
              type="button"
              onClick={() => setSelectedNetwork('all')}
              className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                selectedNetwork === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
              }`}
            >
              Any
            </button>
            {NETWORK_FILTERS.map((net) => (
              <button
                key={net}
                type="button"
                onClick={() => setSelectedNetwork(net)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  selectedNetwork === net
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
                }`}
              >
                {net}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-bold text-orange-600 hover:underline"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setGroupByAirport((prev) => !prev)}
              className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1 font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
            >
              {groupByAirport ? 'View: By Airport' : 'View: All Cards'}
            </button>
          </div>
        </div>
      </div>

      {/* Results Count Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
        <p className="font-bold text-slate-800 dark:text-[#F8FAFC]">
          Showing {filteredLounges.length}{' '}
          {filteredLounges.length === 1 ? 'lounge' : 'lounges'} across{' '}
          {airportGroups.length}{' '}
          {airportGroups.length === 1 ? 'airport' : 'airports'}
        </p>
      </div>

      {/* Lounge Listings */}
      {filteredLounges.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] p-12 text-center">
          <p className="text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
            No airport lounges matched your filter criteria
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
            Try clearing your search term or selecting All Countries / All
            Cities.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            Reset All Filters
          </button>
        </div>
      ) : groupByAirport ? (
        <div className="space-y-8">
          {airportGroups.map((group) => (
            <section key={group.airportCode}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-black text-white">
                    {group.airportCode}
                  </span>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] sm:text-lg">
                    {group.airportName}
                  </h2>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-300">
                    ({group.city}, {group.country})
                  </span>
                </div>
                <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  {group.lounges.length}{' '}
                  {group.lounges.length === 1 ? 'lounge' : 'lounges'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {group.lounges.map(renderLoungeCard)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredLounges.map(renderLoungeCard)}
        </div>
      )}
    </div>
  );
}