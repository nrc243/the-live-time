'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Clock,
  Coffee,
  CreditCard,
  LayoutGrid,
  MapPin,
  Monitor,
  Plane,
  Search,
  Sparkles,
  Star,
  Utensils,
  Wifi,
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

function networkPillStyle(net: string): string {
  const n = net.toLowerCase();
  if (n.includes('dreamfolks')) {
    return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
  }
  if (n.includes('rupay')) {
    return 'border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-300';
  }
  if (n.includes('priority')) {
    return 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300';
  }
  if (n.includes('visa')) {
    return 'border-blue-500/30 bg-blue-500/15 text-blue-700 dark:text-blue-300';
  }
  if (n.includes('mastercard')) {
    return 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300';
  }
  if (n.includes('amex')) {
    return 'border-indigo-500/30 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300';
  }
  return 'border-purple-500/30 bg-purple-500/15 text-purple-700 dark:text-purple-300';
}

function AmenityMini({ label }: { label: string }) {
  const l = label.toLowerCase();
  const Icon =
    l.includes('buffet') || l.includes('food') || l.includes('dining') || l.includes('meal')
      ? Utensils
      : l.includes('wi-fi') || l.includes('wifi')
        ? Wifi
        : l.includes('flight') || l.includes('monitor')
          ? Monitor
          : l.includes('refresh') || l.includes('bar') || l.includes('coffee')
            ? Coffee
            : Sparkles;

  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#475569] dark:text-[#94A3B8]">
      <Icon className="h-2.5 w-2.5 shrink-0 opacity-80" />
      <span className="truncate">{label}</span>
    </span>
  );
}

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
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'name'>('popular');
  const [activeJumpAirport, setActiveJumpAirport] = useState<string | null>(null);

  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lng of initialLounges) {
      counts.set(lng.country, (counts.get(lng.country) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [initialLounges]);

  const cities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lng of initialLounges) {
      if (selectedCountry !== 'all' && lng.country !== selectedCountry) continue;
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
    if (!cityStillValid) setSelectedCity('all');
  };

  const filteredLounges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = initialLounges.filter((lng) => {
      if (selectedCountry !== 'all' && lng.country !== selectedCountry) return false;
      if (selectedCity !== 'all' && lng.city !== selectedCity) return false;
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

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') {
        return Number(b.rating || 0) - Number(a.rating || 0);
      }
      if (sortBy === 'name') {
        return a.loungeName.localeCompare(b.loungeName);
      }
      return 0;
    });
  }, [initialLounges, searchQuery, selectedCountry, selectedCity, selectedNetwork, sortBy]);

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

  const jumpAirports = useMemo(() => {
    const map = new Map<string, { code: string; city: string; count: number }>();
    for (const lng of initialLounges) {
      if (selectedCountry !== 'all' && lng.country !== selectedCountry) continue;
      const cur = map.get(lng.airportCode);
      if (!cur) {
        map.set(lng.airportCode, { code: lng.airportCode, city: lng.city, count: 1 });
      } else {
        cur.count += 1;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count).slice(0, 14);
  }, [initialLounges, selectedCountry]);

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
    setActiveJumpAirport(null);
  };

  const renderLoungeCard = (lng: AviationLoungeItem) => (
    <article
      key={lng.id}
      className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs transition hover:border-[#1D4ED8]/50 dark:border-[#1E293B] dark:bg-[#111827] dark:hover:border-sky-400/50"
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <span className="truncate font-semibold text-[#475569] dark:text-[#94A3B8]">
            {lng.airportCode}
            {lng.terminal ? ' • ' + lng.terminal : ''}
          </span>
          {lng.rating && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 font-extrabold text-amber-700 dark:text-amber-300">
              <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
              <span>{lng.rating}</span>
            </span>
          )}
        </div>

        <h3 className="mt-1.5 line-clamp-1 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
          {lng.loungeName}
        </h3>

        {lng.accessNetworks.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {lng.accessNetworks.map((net) => (
              <span
                key={net}
                className={'rounded border px-1.5 py-0.5 text-[9.5px] font-bold ' + networkPillStyle(net)}
              >
                {net}
              </span>
            ))}
          </div>
        )}

        {lng.eligibleCardsNote && (
          <p className="mt-2 line-clamp-2 text-[11px] leading-snug text-[#475569] dark:text-[#94A3B8]">
            {lng.eligibleCardsNote}
          </p>
        )}

        {lng.amenities.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-x-2.5 gap-y-1">
            {lng.amenities.slice(0, 4).map((am) => (
              <AmenityMini key={am} label={am} />
            ))}
          </div>
        )}

        {lng.operatingHours && (
          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-[#475569] dark:text-[#94A3B8]">
            <Clock className="h-2.5 w-2.5 shrink-0" />
            <span className="truncate">{lng.operatingHours}</span>
          </div>
        )}
      </div>

      <div className="mt-3 border-t border-[#E2E8F0] pt-2 dark:border-[#1E293B]">
        <Link
          href={'/en/aviation/credit-cards?lounge=' + encodeURIComponent(lng.airportCode)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
        >
          <span>Check Card Eligibility</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </article>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="sticky top-20 space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search airport code, city, lounge..."
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pr-2.5 pl-8 text-xs font-medium text-[#0F172A] placeholder:text-[#475569] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8] dark:focus:border-sky-400"
              />
            </div>

            <div>
              <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                COUNTRIES
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCountryChange('all')}
                  className={
                    'rounded-md px-2 py-1 text-[11px] font-bold transition ' +
                    (selectedCountry === 'all'
                      ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]')
                  }
                >
                  All ({initialLounges.length})
                </button>
                {countries.slice(0, 8).map(([country, count]) => (
                  <button
                    key={country}
                    type="button"
                    onClick={() => handleCountryChange(country)}
                    className={
                      'rounded-md px-2 py-1 text-[11px] font-semibold transition ' +
                      (selectedCountry === country
                        ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                        : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]')
                    }
                  >
                    {country} ({count})
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
              <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                ACCESS NETWORK
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedNetwork('all')}
                  className={
                    'flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-xs font-bold transition ' +
                    (selectedNetwork === 'all'
                      ? 'bg-[#1D4ED8] text-white dark:bg-[#2563EB]'
                      : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]')
                  }
                >
                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-current">
                    {selectedNetwork === 'all' && <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span>All</span>
                </button>
                {NETWORK_FILTERS.map((net) => {
                  const active = selectedNetwork === net;
                  return (
                    <button
                      key={net}
                      type="button"
                      onClick={() => setSelectedNetwork(net)}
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
                      <span>{net}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {cities.length > 1 && (
              <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
                <label
                  htmlFor="lounge-city-sidebar"
                  className="mb-1.5 block text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]"
                >
                  CITY
                </label>
                <select
                  id="lounge-city-sidebar"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC]"
                >
                  <option value="all">All Cities ({cities.length})</option>
                  {cities.map(([city, count]) => (
                    <option key={city} value={city}>
                      {city} ({count})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
              <div className="mb-2 text-[10px] font-extrabold tracking-wider text-[#475569] uppercase dark:text-[#94A3B8]">
                AIRPORT JUMP LIST
              </div>
              <div className="max-h-60 space-y-0.5 overflow-y-auto pr-1">
                {jumpAirports.map((ap) => {
                  const isActive = activeJumpAirport === ap.code;
                  return (
                    <a
                      key={ap.code}
                      href={'#airport-' + ap.code}
                      onClick={() => setActiveJumpAirport(ap.code)}
                      className={
                        'flex items-center justify-between rounded-md px-2 py-1 text-[11px] transition ' +
                        (isActive
                          ? 'bg-blue-50 font-bold text-[#1D4ED8] dark:bg-sky-950/50 dark:text-[#60A5FA]'
                          : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#090D16] dark:hover:text-[#F8FAFC]')
                      }
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA]" />
                        <span className="truncate">
                          {ap.code} • {ap.city}
                        </span>
                      </span>
                      <span className="text-[10px] opacity-75">({ap.count})</span>
                    </a>
                  );
                })}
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

        <div className="space-y-4 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs dark:border-[#1E293B] dark:bg-[#111827]">
            <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
              Showing{' '}
              <strong className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                {filteredLounges.length}
              </strong>{' '}
              lounges across{' '}
              <strong className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                {airportGroups.length}
              </strong>{' '}
              airports
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setGroupByAirport((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F172A] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC]"
              >
                <span>View: {groupByAirport ? 'By Airport' : 'All Grid'}</span>
              </button>

              <select
                aria-label="Sort lounges"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'popular' | 'rating' | 'name')}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F172A] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F8FAFC]"
              >
                <option value="popular">Sort: Popularity</option>
                <option value="rating">Sort: Highest Rated</option>
                <option value="name">Sort: A–Z</option>
              </select>

              <span className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1 text-[11px] font-bold text-white dark:bg-[#2563EB]">
                <LayoutGrid className="h-3 w-3" />
                <span>Grid View</span>
              </span>
            </div>
          </div>

          {filteredLounges.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-[#1E293B] dark:bg-[#111827]">
              <p className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                No airport lounges matched your filter criteria
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-lg bg-[#1D4ED8] px-4 py-1.5 text-xs font-bold text-white dark:bg-[#2563EB]"
              >
                Reset All Filters
              </button>
            </div>
          ) : groupByAirport ? (
            <div className="space-y-6">
              {airportGroups.map((group) => (
                <section
                  key={group.airportCode}
                  id={'airport-' + group.airportCode}
                  className="scroll-mt-20 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2 dark:border-[#1E293B]">
                    <div className="flex min-w-0 items-center gap-2">
                      <Plane className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]" />
                      <h2 className="truncate text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-base">
                        {group.airportCode} • {group.airportName} ({group.city}, {group.country})
                      </h2>
                    </div>
                    <span className="shrink-0 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[10px] font-bold text-[#475569] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]">
                      {group.lounges.length} {group.lounges.length === 1 ? 'lounge' : 'lounges'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {group.lounges.map(renderLoungeCard)}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredLounges.map(renderLoungeCard)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
