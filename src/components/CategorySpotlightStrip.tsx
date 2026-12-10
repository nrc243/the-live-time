'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import type { AttractionCardItem } from './AttractionComparisonExplorer';

export const CATEGORY_VISUAL_CARDS = [
  {
    id: 'theme_park',
    badge: 'PARKS',
    subtitle: 'Rides & Thrills',
    gradient: 'from-rose-600 via-orange-500 to-amber-500',
  },
  {
    id: 'landmark',
    badge: 'DECKS',
    subtitle: 'Skyviews & Icons',
    gradient: 'from-blue-700 via-indigo-600 to-violet-600',
  },
  {
    id: 'museum',
    badge: 'ART',
    subtitle: 'Culture & Galleries',
    gradient: 'from-purple-700 via-fuchsia-600 to-pink-600',
  },
  {
    id: 'nature_mountain',
    badge: 'NATURE',
    subtitle: 'Peaks & Cable Cars',
    gradient: 'from-emerald-700 via-teal-600 to-cyan-600',
  },
  {
    id: 'tour',
    badge: 'TOURS',
    subtitle: 'Guided Day Trips',
    gradient: 'from-amber-600 via-orange-600 to-red-600',
  },
  {
    id: 'show',
    badge: 'SHOWS',
    subtitle: 'Cruises & Nightlife',
    gradient: 'from-sky-700 via-blue-600 to-indigo-700',
  },
  {
    id: 'pass_transport',
    badge: 'RAIL',
    subtitle: 'Metro & City Passes',
    gradient: 'from-slate-800 via-cyan-700 to-teal-600',
  },
] as const;

function CategoryVectorArt({ categoryId }: { categoryId: string }) {
  switch (categoryId) {
    case 'theme_park':
      // Ferris wheel + rollercoaster loop
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-24" fill="none" aria-hidden="true">
          <circle cx="84" cy="34" r="21" stroke="white" strokeOpacity="0.45" strokeWidth="2.5" />
          <circle cx="84" cy="34" r="13" stroke="white" strokeOpacity="0.3" strokeWidth="1.5" />
          <path d="M84 13V55M63 34H105M69 19L99 49M99 19L69 49" stroke="white" strokeOpacity="0.35" strokeWidth="1.5" />
          <path d="M72 64L84 34L96 64" stroke="white" strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M18 62C30 34 46 34 58 62" stroke="white" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M12 64H112" stroke="white" strokeOpacity="0.4" strokeWidth="2" />
        </svg>
      );
    case 'landmark':
      // Observation tower & skyline deck
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-24" fill="none" aria-hidden="true">
          <path d="M76 64L81 26H87L92 64H76Z" fill="white" fillOpacity="0.28" />
          <rect x="74" y="21" width="20" height="5" rx="2" fill="white" fillOpacity="0.6" />
          <path d="M84 7V21" stroke="white" strokeOpacity="0.7" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="52" y="38" width="16" height="26" rx="2" fill="white" fillOpacity="0.2" />
          <rect x="96" y="42" width="14" height="22" rx="2" fill="white" fillOpacity="0.22" />
          <path d="M36 64H114" stroke="white" strokeOpacity="0.45" strokeWidth="2" />
        </svg>
      );
    case 'museum':
      // Classical museum dome & columns
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-24" fill="none" aria-hidden="true">
          <path d="M56 30C56 19 66 13 77 13C88 13 98 19 98 30H56Z" fill="white" fillOpacity="0.3" />
          <path d="M46 34L77 23L108 34H46Z" fill="white" fillOpacity="0.55" />
          <rect x="51" y="34" width="52" height="4" fill="white" fillOpacity="0.45" />
          <path d="M56 38V60M66 38V60M77 38V60M88 38V60M98 38V60" stroke="white" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />
          <rect x="44" y="60" width="66" height="5" rx="1.5" fill="white" fillOpacity="0.5" />
        </svg>
      );
    case 'nature_mountain':
      // Mountain peaks + suspended cable car
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-24" fill="none" aria-hidden="true">
          <path d="M36 64L62 24L84 54L96 36L114 64H36Z" fill="white" fillOpacity="0.26" />
          <path d="M56 33L62 24L68 33L62 36L56 33Z" fill="white" fillOpacity="0.65" />
          <path d="M24 22L112 10" stroke="white" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
          <path d="M74 15V24" stroke="white" strokeOpacity="0.8" strokeWidth="2" />
          <rect x="64" y="24" width="20" height="12" rx="3" fill="white" fillOpacity="0.85" />
          <rect x="67" y="27" width="6" height="5" rx="1" fill="#0f766e" />
          <rect x="75" y="27" width="6" height="5" rx="1" fill="#0f766e" />
        </svg>
      );
    case 'tour':
      // Guided tour bus & route pin
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-24" fill="none" aria-hidden="true">
          <path d="M26 56C40 42 54 62 72 44" stroke="white" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="3 3" />
          <rect x="52" y="28" width="54" height="26" rx="6" fill="white" fillOpacity="0.32" stroke="white" strokeOpacity="0.65" strokeWidth="1.8" />
          <rect x="58" y="33" width="12" height="9" rx="1.5" fill="white" fillOpacity="0.7" />
          <rect x="73" y="33" width="12" height="9" rx="1.5" fill="white" fillOpacity="0.7" />
          <rect x="88" y="33" width="12" height="9" rx="1.5" fill="white" fillOpacity="0.7" />
          <circle cx="65" cy="56" r="5" fill="white" fillOpacity="0.85" />
          <circle cx="94" cy="56" r="5" fill="white" fillOpacity="0.85" />
        </svg>
      );
    case 'show':
      // Cruise ship & waves
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-24" fill="none" aria-hidden="true">
          <rect x="60" y="22" width="32" height="10" rx="2" fill="white" fillOpacity="0.35" />
          <rect x="54" y="31" width="46" height="10" rx="2" fill="white" fillOpacity="0.5" />
          <path d="M44 41H110L101 55H52L44 41Z" fill="white" fillOpacity="0.75" />
          <path d="M36 60C44 57 52 63 60 60C68 57 76 63 84 60C92 57 100 63 112 60" stroke="white" strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'pass_transport':
    default:
      // High-speed bullet train & track
      return (
        <svg viewBox="0 0 120 72" className="h-16 w-24" fill="none" aria-hidden="true">
          <path d="M44 26H92C102 26 110 34 112 44L114 50H44V26Z" fill="white" fillOpacity="0.35" stroke="white" strokeOpacity="0.7" strokeWidth="1.8" />
          <path d="M90 31H101L106 40H90V31Z" fill="white" fillOpacity="0.85" />
          <rect x="52" y="32" width="14" height="8" rx="1.5" fill="white" fillOpacity="0.75" />
          <rect x="70" y="32" width="14" height="8" rx="1.5" fill="white" fillOpacity="0.75" />
          <path d="M44 45H112" stroke="white" strokeOpacity="0.8" strokeWidth="2.5" />
          <path d="M34 56H115" stroke="white" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M42 61H108" stroke="white" strokeOpacity="0.3" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function CategorySpotlightStrip({
  items,
  selectedCategory,
  onSelectCategory,
}: {
  items: AttractionCardItem[];
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
}) {
  const tCat = useTranslations('Categories');

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      if (!item.partnerDeals.length) continue;
      counts.set(item.attractionType, (counts.get(item.attractionType) || 0) + 1);
    }
    return counts;
  }, [items]);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-2 pb-1 sm:px-6 lg:px-8">
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:grid sm:grid-cols-4 sm:gap-2.5 sm:overflow-visible sm:pb-0 lg:grid-cols-7">
        {CATEGORY_VISUAL_CARDS.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const count = categoryCounts.get(cat.id) || 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                onSelectCategory(isSelected ? 'all' : cat.id);
                document
                  .getElementById('compare-feed')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`group relative flex h-16 w-40 shrink-0 flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br ${cat.gradient} px-3 py-2 text-start text-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md sm:h-20 sm:w-auto sm:shrink ${
                isSelected ? 'ring-3 ring-orange-400' : ''
              }`}
            >
              <div className="relative z-10 flex items-center justify-between gap-1">
                <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider backdrop-blur-xs">
                  {cat.badge}
                </span>
                {count > 0 && (
                  <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-semibold">
                    {count}
                  </span>
                )}
              </div>

              <div className="pointer-events-none absolute -bottom-1 -right-1 opacity-95 transition-transform duration-300 group-hover:scale-105">
                <CategoryVectorArt categoryId={cat.id} />
              </div>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />

              <div className="relative z-10">
                <div className="truncate text-xs font-extrabold leading-tight sm:text-[13px]">
                  {tCat(cat.id)}
                </div>
                <div className="truncate text-[10px] text-white/85">
                  {cat.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}