'use client';

import { useMemo, useState } from 'react';
import {
  Award,
  ExternalLink,
  Globe,
  Plane,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { AviationAirlineItem } from '@/lib/aviation-types';

const ALLIANCE_GROUPS = [
  'Star Alliance',
  'oneworld',
  'SkyTeam',
  'Independent',
];

const CARRIER_TYPES = ['Full-Service', 'Low-Cost', 'Hybrid', 'Regional'];

function getDomainFavicon(websiteUrl: string | null): string | null {
  if (!websiteUrl) return null;
  try {
    const host = new URL(websiteUrl).hostname.replace(/^www\./i, '');
    return host
      ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`
      : null;
  } catch {
    return null;
  }
}

function AirlineBrandBanner({ airline }: { airline: AviationAirlineItem }) {
  const isInitialFavicon = Boolean(
    airline.logoUrl && airline.logoUrl.includes('google.com/s2/favicons')
  );

  const [stage, setStage] = useState<'primary' | 'favicon' | 'monogram'>(
    airline.logoUrl
      ? isInitialFavicon
        ? 'favicon'
        : 'primary'
      : 'favicon'
  );

  const faviconUrl = useMemo(
    () =>
      isInitialFavicon
        ? airline.logoUrl
        : getDomainFavicon(airline.websiteUrl),
    [airline.logoUrl, airline.websiteUrl, isInitialFavicon]
  );

  if (stage === 'primary' && airline.logoUrl) {
    return (
      <div className="group/logo relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-gradient-to-br from-slate-50/80 via-white to-slate-50 dark:from-[#0d1528] dark:via-[#111c38] dark:to-[#0b1120] p-6">
        <img
          src={airline.logoUrl}
          alt={`${airline.name} brand logo`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => {
            if (faviconUrl) {
              setStage('favicon');
            } else {
              setStage('monogram');
            }
          }}
          className="max-h-full max-w-full object-contain transition duration-300 group-hover/logo:scale-[1.03]"
        />
      </div>
    );
  }

  if (stage === 'favicon' && faviconUrl) {
    return (
      <div className="group/logo relative flex aspect-[16/9] w-full flex-col items-center justify-center gap-2.5 overflow-hidden rounded-xl border border-slate-200/80 bg-gradient-to-br from-slate-50/80 via-white to-slate-50 dark:from-[#0d1528] dark:via-[#111c38] dark:to-[#0b1120] px-5 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200/80 bg-white dark:bg-[#111827] p-2.5 shadow-xs">
          <img
            src={faviconUrl}
            alt={`${airline.name} icon`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setStage('monogram')}
            className="h-full w-full object-contain transition duration-300 group-hover/logo:scale-105"
          />
        </div>
        <span className="max-w-[85%] truncate text-xs font-extrabold tracking-wide text-slate-700 dark:text-slate-200">
          {airline.name}
        </span>
      </div>
    );
  }

  return (
    <div className="relative flex aspect-[16/9] w-full flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 px-5 text-center text-white">
      <span className="font-mono text-2xl font-black tracking-widest text-orange-400">
        {airline.iataCode || airline.name.slice(0, 3).toUpperCase()}
      </span>
      <span className="max-w-[85%] truncate text-xs font-bold text-slate-200">
        {airline.name}
      </span>
    </div>
  );
}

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

  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const al of initialAirlines) {
      counts.set(al.country, (counts.get(al.country) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [initialAirlines]);

  const allianceCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const al of initialAirlines) {
      const key = al.alliance || 'Independent';
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, [initialAirlines]);

  const filteredAirlines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return initialAirlines.filter((al) => {
      if (selectedCountry !== 'all' && al.country !== selectedCountry) {
        return false;
      }
      if (selectedAlliance !== 'all') {
        const alAlliance = (al.alliance || 'Independent').toLowerCase();
        if (alAlliance !== selectedAlliance.toLowerCase()) return false;
      }
      if (selectedType !== 'all') {
        if (al.airlineType.toLowerCase() !== selectedType.toLowerCase()) {
          return false;
        }
      }
      if (q) {
        const haystack = [
          al.name,
          al.iataCode || '',
          al.icaoCode || '',
          al.country,
          al.region || '',
          al.airlineType,
          al.alliance || '',
          al.loyaltyProgram || '',
          al.notes || '',
          ...al.hubAirports,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    initialAirlines,
    searchQuery,
    selectedCountry,
    selectedAlliance,
    selectedType,
  ]);

  const groupedByCountry = useMemo(() => {
    const groups = new Map<string, AviationAirlineItem[]>();
    for (const al of filteredAirlines) {
      const list = groups.get(al.country) || [];
      list.push(al);
      groups.set(al.country, list);
    }
    return Array.from(groups.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    );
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

  const getAllianceBadgeStyle = (alliance: string | null) => {
    const val = (alliance || 'Independent').toLowerCase();
    if (val === 'star alliance') {
      return 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200';
    }
    if (val === 'oneworld') {
      return 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-200';
    }
    if (val === 'skyteam') {
      return 'bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-200';
    }
    return 'bg-slate-100 text-slate-600 dark:text-slate-300';
  };

  const renderAirlineCard = (al: AviationAirlineItem) => (
    <article
      key={al.id}
      className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
    >
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            {al.iataCode && (
              <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono font-black text-white">
                {al.iataCode}
              </span>
            )}
            {al.icaoCode && (
              <span className="rounded bg-slate-100 dark:bg-[#1E293B] px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {al.icaoCode}
              </span>
            )}
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
              {al.airlineType}
            </span>
          </div>

          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getAllianceBadgeStyle(
              al.alliance
            )}`}
          >
            {al.alliance || 'Independent'}
          </span>
        </div>

        {/* Full-Width 16:9 Brand Showcase Banner */}
        <AirlineBrandBanner airline={al} />

        <h3 className="mt-3.5 text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
          {al.name}
        </h3>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">
          {al.country}
          {al.region ? ` • ${al.region}` : ''}
        </p>

        {al.notes && (
          <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {al.notes}
          </p>
        )}
      </div>

      <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
        {al.hubAirports.length > 0 && (
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <Plane className="h-3.5 w-3.5 shrink-0 text-orange-500" />
            <span>
              <strong className="text-slate-800">Hubs:</strong>{' '}
              {al.hubAirports.join(', ')}
            </span>
          </div>
        )}

        {al.loyaltyProgram && (
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <Award className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <span>
              <strong className="text-slate-800">Loyalty:</strong>{' '}
              {al.loyaltyProgram}
            </span>
          </div>
        )}

        {al.websiteUrl && (
          <div className="pt-1">
            <a
              href={al.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline"
            >
              <span>Official Website</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </div>
    </article>
  );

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
              placeholder="Search airline name, IATA code (AI, 6E, SQ), hub, or loyalty..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2.5 pr-3.5 pl-9 text-sm text-slate-900 dark:text-[#F8FAFC] placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="airline-country" className="sr-only">
              Filter by Country
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
              <select
                id="airline-country"
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2.5 pr-3 pl-9 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] focus:border-indigo-500 focus:bg-white focus:outline-none sm:text-sm"
              >
                <option value="all">
                  All Countries ({countries.length})
                </option>
                {countries.map(([country, count]) => (
                  <option key={country} value={country}>
                    {country} ({count})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="airline-alliance" className="sr-only">
              Filter by Alliance Group
            </label>
            <div className="relative">
              <ShieldCheck className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
              <select
                id="airline-alliance"
                value={selectedAlliance}
                onChange={(e) => setSelectedAlliance(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] py-2.5 pr-3 pl-9 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] focus:border-indigo-500 focus:bg-white focus:outline-none sm:text-sm"
              >
                <option value="all">
                  All Alliances ({initialAirlines.length})
                </option>
                {ALLIANCE_GROUPS.map((alGroup) => (
                  <option key={alGroup} value={alGroup}>
                    {alGroup} ({allianceCounts.get(alGroup) || 0})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 text-xs">
          <span className="mr-1 font-semibold text-slate-500 dark:text-slate-300">Alliance:</span>
          <button
            type="button"
            onClick={() => setSelectedAlliance('all')}
            className={`rounded-full px-3 py-1 font-bold transition ${
              selectedAlliance === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
            }`}
          >
            All ({initialAirlines.length})
          </button>
          {ALLIANCE_GROUPS.map((alGroup) => (
            <button
              key={alGroup}
              type="button"
              onClick={() => setSelectedAlliance(alGroup)}
              className={`rounded-full px-3 py-1 font-semibold transition ${
                selectedAlliance === alGroup
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
              }`}
            >
              {alGroup} ({allianceCounts.get(alGroup) || 0})
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-semibold text-slate-500 dark:text-slate-300">Type:</span>
            <button
              type="button"
              onClick={() => setSelectedType('all')}
              className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                selectedType === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
              }`}
            >
              Any
            </button>
            {CARRIER_TYPES.map((ctype) => (
              <button
                key={ctype}
                type="button"
                onClick={() => setSelectedType(ctype)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  selectedType === ctype
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
                }`}
              >
                {ctype}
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
              onClick={() => setGroupByCountry((prev) => !prev)}
              className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1 font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
            >
              {groupByCountry ? 'View: By Country' : 'View: All Cards'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
        <p className="font-bold text-slate-800 dark:text-[#F8FAFC]">
          Showing {filteredAirlines.length}{' '}
          {filteredAirlines.length === 1 ? 'airline' : 'airlines'} across{' '}
          {groupedByCountry.length}{' '}
          {groupedByCountry.length === 1 ? 'country' : 'countries'}
        </p>
      </div>

      {filteredAirlines.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] p-12 text-center">
          <p className="text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
            No airlines match your current filters
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
            Try clearing your search query or switching back to All Countries /
            All Alliances.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            Reset All Filters
          </button>
        </div>
      ) : groupByCountry ? (
        <div className="space-y-8">
          {groupedByCountry.map(([country, list]) => (
            <section key={country}>
              <div className="mb-3 flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                  {country}
                </h2>
                <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  {list.length} {list.length === 1 ? 'airline' : 'airlines'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {list.map(renderAirlineCard)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAirlines.map(renderAirlineCard)}
        </div>
      )}
    </div>
  );
}