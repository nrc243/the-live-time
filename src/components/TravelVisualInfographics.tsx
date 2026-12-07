'use client';
import { useCurrency } from '@/lib/currency';
import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { AttractionCardItem } from './AttractionComparisonExplorer';

type MonumentKey =
  | 'singapore'
  | 'dubai'
  | 'danang'
  | 'tokyo'
  | 'paris'
  | 'sentosa'
  | 'bangkok'
  | 'phuquoc'
  | 'hanoi'
  | 'london'
  | 'rome'
  | 'newyork'
  | 'sydney'
  | 'cairo'
  | 'default';

interface CityVisualConfig {
  monumentKey: MonumentKey;
  monumentLabel: string;
  badge: string;
  cardGradient: string;
  skyGradient: string;
  groundGradient: string;
}

const CITY_VISUALS: Record<string, CityVisualConfig> = {
  Singapore: {
    monumentKey: 'singapore',
    monumentLabel: 'Marina Bay Sands',
    badge: 'SG',
    cardGradient: 'from-rose-600 via-orange-500 to-amber-500',
    skyGradient: 'from-sky-500 via-orange-400 to-amber-300',
    groundGradient: 'from-cyan-700 to-teal-800',
  },
  Dubai: {
    monumentKey: 'dubai',
    monumentLabel: 'Burj Khalifa',
    badge: 'DXB',
    cardGradient: 'from-amber-600 via-orange-600 to-yellow-500',
    skyGradient: 'from-amber-500 via-orange-500 to-rose-500',
    groundGradient: 'from-amber-700 to-orange-900',
  },
  'Da Nang': {
    monumentKey: 'danang',
    monumentLabel: 'Golden Bridge',
    badge: 'DAD',
    cardGradient: 'from-emerald-600 via-teal-600 to-cyan-600',
    skyGradient: 'from-teal-500 via-cyan-500 to-sky-400',
    groundGradient: 'from-emerald-700 to-green-900',
  },
  Tokyo: {
    monumentKey: 'tokyo',
    monumentLabel: 'Mt. Fuji & Pagoda',
    badge: 'TYO',
    cardGradient: 'from-indigo-700 via-purple-600 to-pink-600',
    skyGradient: 'from-indigo-600 via-purple-500 to-pink-400',
    groundGradient: 'from-slate-800 to-indigo-950',
  },
  Paris: {
    monumentKey: 'paris',
    monumentLabel: 'Eiffel Tower',
    badge: 'PAR',
    cardGradient: 'from-slate-800 via-indigo-800 to-blue-700',
    skyGradient: 'from-blue-600 via-indigo-500 to-amber-300',
    groundGradient: 'from-emerald-800 to-slate-900',
  },
  Sentosa: {
    monumentKey: 'sentosa',
    monumentLabel: 'Universal Studios',
    badge: 'SEN',
    cardGradient: 'from-blue-700 via-cyan-600 to-teal-500',
    skyGradient: 'from-sky-400 via-blue-500 to-cyan-300',
    groundGradient: 'from-amber-400 to-teal-700',
  },
  Bangkok: {
    monumentKey: 'bangkok',
    monumentLabel: 'Wat Arun Temple',
    badge: 'BKK',
    cardGradient: 'from-orange-600 via-amber-500 to-yellow-600',
    skyGradient: 'from-amber-500 via-orange-400 to-yellow-300',
    groundGradient: 'from-amber-800 to-stone-900',
  },
  'Phu Quoc': {
    monumentKey: 'phuquoc',
    monumentLabel: 'Kiss Bridge',
    badge: 'PQC',
    cardGradient: 'from-rose-500 via-amber-500 to-cyan-600',
    skyGradient: 'from-rose-500 via-orange-400 to-amber-300',
    groundGradient: 'from-cyan-700 to-blue-900',
  },
  Hanoi: {
    monumentKey: 'hanoi',
    monumentLabel: 'Ha Long Bay',
    badge: 'HAN',
    cardGradient: 'from-teal-700 via-emerald-600 to-cyan-600',
    skyGradient: 'from-cyan-500 via-teal-400 to-emerald-300',
    groundGradient: 'from-teal-800 to-emerald-950',
  },
  London: {
    monumentKey: 'london',
    monumentLabel: 'Big Ben & Eye',
    badge: 'LON',
    cardGradient: 'from-blue-800 via-indigo-700 to-sky-600',
    skyGradient: 'from-slate-600 via-blue-500 to-sky-300',
    groundGradient: 'from-slate-800 to-blue-950',
  },
  Rome: {
    monumentKey: 'rome',
    monumentLabel: 'Colosseum',
    badge: 'ROM',
    cardGradient: 'from-amber-700 via-orange-600 to-stone-600',
    skyGradient: 'from-amber-500 via-orange-400 to-sky-300',
    groundGradient: 'from-stone-700 to-stone-900',
  },
  'New York': {
    monumentKey: 'newyork',
    monumentLabel: 'Statue of Liberty',
    badge: 'NYC',
    cardGradient: 'from-teal-700 via-cyan-700 to-blue-800',
    skyGradient: 'from-sky-500 via-blue-500 to-indigo-400',
    groundGradient: 'from-slate-800 to-cyan-950',
  },
  Sydney: {
    monumentKey: 'sydney',
    monumentLabel: 'Opera House',
    badge: 'SYD',
    cardGradient: 'from-sky-600 via-blue-600 to-indigo-700',
    skyGradient: 'from-sky-400 via-blue-400 to-amber-200',
    groundGradient: 'from-blue-700 to-indigo-950',
  },
  Cairo: {
    monumentKey: 'cairo',
    monumentLabel: 'Pyramids of Giza',
    badge: 'CAI',
    cardGradient: 'from-yellow-600 via-amber-600 to-orange-700',
    skyGradient: 'from-amber-400 via-orange-400 to-yellow-200',
    groundGradient: 'from-amber-700 to-yellow-900',
  },
};

function getCityVisual(city: string): CityVisualConfig {
  if (CITY_VISUALS[city]) return CITY_VISUALS[city];
  const lower = city.toLowerCase();
  const matchedKey = Object.keys(CITY_VISUALS).find((k) =>
    lower.includes(k.toLowerCase())
  );
  if (matchedKey) return CITY_VISUALS[matchedKey];
  return {
    monumentKey: 'default',
    monumentLabel: city,
    badge: city.slice(0, 3).toUpperCase(),
    cardGradient: 'from-slate-700 via-slate-800 to-indigo-900',
    skyGradient: 'from-indigo-500 via-sky-500 to-cyan-300',
    groundGradient: 'from-slate-700 to-slate-900',
  };
}

const WORLD_TOUR_STOPS = [
  {
    city: 'Singapore',
    country: 'SG',
    tagline: 'Marina Bay Sands & Universal Studios',
    dealHighlight: 'Save up to 22% + Bank Offer',
  },
  {
    city: 'Dubai',
    country: 'UAE',
    tagline: 'Burj Khalifa At The Top & Desert Safari',
    dealHighlight: 'Instant E-Ticket • Card Deals Live',
  },
  {
    city: 'Da Nang',
    country: 'VN',
    tagline: 'Ba Na Hills & Golden Hands Bridge',
    dealHighlight: 'Multi-OTA Price Drop Spotted',
  },
  {
    city: 'Tokyo',
    country: 'JP',
    tagline: 'Mt. Fuji, teamLab & Rail Passes',
    dealHighlight: 'Compare Viator, Klook & Tiqets',
  },
  {
    city: 'Paris',
    country: 'FR',
    tagline: 'Eiffel Tower & Louvre Skip-the-Line',
    dealHighlight: 'Save up to 24% on Combo Passes',
  },
  {
    city: 'Sentosa',
    country: 'SG',
    tagline: 'Universal Studios & Skyline Luge',
    dealHighlight: 'Compare Multi-Partner Passes',
  },
] as const;

/**
 * Multi-layered, shaded architectural monument illustrations with lighting,
 * reflections, latticework, and depth.
 */
function RealisticMonumentArt({
  monument,
  idPrefix,
  className = 'h-28 w-44',
}: {
  monument: MonumentKey;
  idPrefix: string;
  className?: string;
}) {
  if (monument === 'dubai') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        <defs>
          <linearGradient id={`${idPrefix}-burj-left`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-burj-right`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-sail`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
        </defs>

        {/* Sun glow */}
        <circle cx="145" cy="48" r="34" fill="#FDE68A" opacity="0.32" />

        {/* Burj Al Arab sail silhouette on left */}
        <path
          d="M46 135V72c18 10 28 32 28 63H46z"
          fill={`url(#${idPrefix}-sail)`}
          opacity="0.92"
        />
        <path d="M46 72v63h5V72h-5z" fill="#38BDF8" />
        <path d="M48 92h22M48 106h24M48 120h25" stroke="#64748B" strokeWidth="1.2" />

        {/* Burj Khalifa Tiered Y-setbacks (Lit Left Face) */}
        <path
          d="M144 4h2v22h3v18h4v20h5v22h6v24h6v25h-26V4z"
          fill={`url(#${idPrefix}-burj-left)`}
        />
        {/* Burj Khalifa Shaded Right Face */}
        <path
          d="M146 4h2v22h3v18h4v20h5v22h6v24h6v25h-26V4z"
          transform="translate(292,0) scale(-1,1)"
          fill={`url(#${idPrefix}-burj-right)`}
        />
        {/* Glass curtain-wall vertical ribs */}
        <path
          d="M145 10v125M141 44v91M149 44v91M136 66v69M154 66v69M130 88v47M160 88v47"
          stroke="#E2E8F0"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        {/* Spire beacon */}
        <circle cx="145" cy="4" r="2" fill="#FEF08A" />

        {/* Modern Downtown Towers */}
        <rect x="92" y="92" width="16" height="43" rx="1" fill="#334155" />
        <rect x="94" y="95" width="5" height="38" fill="#94A3B8" opacity="0.5" />
        <rect x="180" y="98" width="18" height="37" rx="1" fill="#1E293B" />
        <rect x="182" y="101" width="6" height="32" fill="#64748B" opacity="0.5" />
      </svg>
    );
  }

  if (monument === 'singapore') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        <defs>
          <linearGradient id={`${idPrefix}-mbs-tower`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="55%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-skypark`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="70%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
        </defs>

        {/* Singapore Flyer Ferris Wheel */}
        <g opacity="0.9">
          <circle cx="46" cy="74" r="28" stroke="#F8FAFC" strokeWidth="2.5" />
          <circle cx="46" cy="74" r="22" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />
          <path d="M46 46v56M18 74h56M26 54l40 40M66 54 26 94" stroke="#E2E8F0" strokeWidth="1" />
          <path d="M36 128 46 74l10 54" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
        </g>

        {/* Marina Bay Sands 3 Iconic Sloped Towers */}
        {[84, 122, 160].map((x, idx) => (
          <g key={idx}>
            <path
              d={`M${x + 6} 44h16l6 84H${x}l6-84z`}
              fill={`url(#${idPrefix}-mbs-tower)`}
            />
            {/* Glass atrium vertical stripes */}
            <path
              d={`M${x + 11} 46v80M${x + 17} 46v80`}
              stroke="#0F172A"
              strokeOpacity="0.35"
              strokeWidth="1.2"
            />
          </g>
        ))}

        {/* Cantilevered SkyPark Boat Deck */}
        <path
          d="M72 37c42-8 94-8 134 2-6 7-18 9-34 9H84c-8 0-12-4-12-11z"
          fill={`url(#${idPrefix}-skypark)`}
        />
        {/* Infinity Pool turquoise glow */}
        <path d="M90 36h76" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />

        {/* ArtScience Museum Lotus */}
        <path
          d="M54 128c-4-12 2-22 10-24 2 8 4 16 4 24H54zm12 0c0-10 4-20 10-22 4 8 4 16 2 22H66z"
          fill="#FFFFFF"
        />

        {/* Marina Bay Water Reflection Shimmer */}
        <rect x="10" y="128" width="200" height="12" fill="#0E7490" opacity="0.55" />
        <path
          d="M30 132h40M90 134h65M130 131h50"
          stroke="#BAE6FD"
          strokeOpacity="0.6"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (monument === 'danang') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        <defs>
          <linearGradient id={`${idPrefix}-mtn`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#065F46" />
            <stop offset="100%" stopColor="#022C22" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-hand`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#D6D3D1" />
            <stop offset="55%" stopColor="#A8A29E" />
            <stop offset="100%" stopColor="#57534E" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-goldbridge`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FACC15" />
          </linearGradient>
        </defs>

        {/* Ba Na Hills Misty Mountains */}
        <path d="M0 135 58 46l56 89H0z" fill={`url(#${idPrefix}-mtn)`} opacity="0.75" />
        <path d="M84 135 152 34l68 101H84z" fill={`url(#${idPrefix}-mtn)`} />

        {/* Left Giant Sculpted Stone Hand */}
        <path
          d="M52 135c2-24 6-42 12-52 3-5 8-6 10-1 2 4-1 12-2 16 4-8 10-12 13-8 3 3-1 12-4 18 5-6 10-8 12-4 2 4-3 14-8 22-4 6-6 9-6 9H52z"
          fill={`url(#${idPrefix}-hand)`}
        />
        {/* Stone cracks & moss */}
        <path d="M64 94c2 8 1 18-2 26M74 96c0 9-2 16-5 24" stroke="#44403C" strokeWidth="1.2" />

        {/* Right Giant Sculpted Stone Hand */}
        <path
          d="M168 135c-2-24-6-42-12-52-3-5-8-6-10-1-2 4 1 12 2 16-4-8-10-12-13-8-3 3 1 12 4 18-5-6-10-8-12-4-2 4 3 14 8 22 4 6 6 9 6 9h27z"
          fill={`url(#${idPrefix}-hand)`}
        />
        <path d="M156 94c-2 8-1 18 2 26M146 96c0 9 2 16 5 24" stroke="#44403C" strokeWidth="1.2" />

        {/* Curved Golden Walkway (Cầu Vàng) */}
        <path
          d="M24 94c54-22 118-22 172 0v9c-54-21-118-21-172 0v-9z"
          fill={`url(#${idPrefix}-goldbridge)`}
        />
        {/* Golden Railings */}
        <path
          d="M24 89c54-22 118-22 172 0"
          stroke="#FEF08A"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
      </svg>
    );
  }

  if (monument === 'tokyo') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        <defs>
          <linearGradient id={`${idPrefix}-fuji`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
        </defs>

        {/* Mt. Fuji */}
        <path d="M18 135 92 38h24l74 97H18z" fill={`url(#${idPrefix}-fuji)`} />
        {/* Snow Cap with jagged volcanic ridges */}
        <path
          d="M74 62 92 38h24l18 24-11-5-8 7-11-7-10 7-9-6-11 4z"
          fill="#FFFFFF"
        />

        {/* 5-Tiered Crimson Chureito Pagoda */}
        <g transform="translate(132, 22)">
          {/* Spire */}
          <path d="M24 0v14" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
          {/* 5 Curved Pagoda Roofs */}
          {[14, 30, 46, 62, 78].map((y, idx) => {
            const halfW = 14 + idx * 3;
            return (
              <g key={idx}>
                <path
                  d={`M${24 - halfW} ${y + 7}Q24 ${y + 2} ${24} ${y}Q24 ${y + 2} ${24 + halfW} ${y + 7}H${24 - halfW}z`}
                  fill="#1E293B"
                />
                <rect
                  x={24 - (halfW - 5)}
                  y={y + 7}
                  width={(halfW - 5) * 2}
                  height="9"
                  fill="#DC2626"
                />
                <rect
                  x={24 - (halfW - 8)}
                  y={y + 9}
                  width={(halfW - 8) * 2}
                  height="5"
                  fill="#FEF3C7"
                />
              </g>
            );
          })}
        </g>

        {/* Sakura Cherry Blossom Foreground */}
        <circle cx="34" cy="118" r="18" fill="#F472B6" opacity="0.85" />
        <circle cx="52" cy="124" r="14" fill="#FBCFE8" opacity="0.9" />
      </svg>
    );
  }

  if (monument === 'paris') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        <defs>
          <linearGradient id={`${idPrefix}-eiffel`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="45%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
        </defs>

        {/* Warm Sunset Glow behind Tower */}
        <circle cx="136" cy="70" r="46" fill="#FDE047" opacity="0.22" />

        {/* Eiffel Tower Outer Sloped Silhouette */}
        <path
          d="M134 6h4l3 34c3 28 12 60 33 95h-17c-8-16-14-24-21-24s-13 8-21 24H98c21-35 30-67 33-95l3-34z"
          fill={`url(#${idPrefix}-eiffel)`}
        />

        {/* Inner Cutout & Wrought-Iron Lattice Cross-Bracing */}
        <path d="M136 42l-7 32h14l-7-32zm-10 42-8 24h36l-8-24h-20z" fill="#1E293B" opacity="0.55" />
        <path
          d="M126 74h20M118 104h36M129 56l14 14M143 56l-14 14M121 84l26 18M147 84l-26 18"
          stroke="#FEF3C7"
          strokeOpacity="0.7"
          strokeWidth="1.4"
        />

        {/* First & Second Observation Decks */}
        <rect x="122" y="72" width="28" height="4" rx="1" fill="#F59E0B" />
        <rect x="112" y="102" width="48" height="5" rx="1" fill="#F59E0B" />

        {/* Louvre Glass Pyramid */}
        <path d="M44 135 68 102l24 33H44z" fill="#BAE6FD" opacity="0.75" />
        <path d="M68 102 58 135M68 102l10 33M52 122h32" stroke="#FFFFFF" strokeWidth="1" />
      </svg>
    );
  }

  if (monument === 'sentosa') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        <defs>
          <radialGradient id={`${idPrefix}-globe`} cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="55%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </radialGradient>
        </defs>

        {/* Universal Studios Rotating Globe */}
        <circle cx="136" cy="68" r="36" fill={`url(#${idPrefix}-globe)`} />
        {/* Stylized Continents */}
        <path
          d="M118 52c8-4 18 0 22 8 3 6-4 14-12 16-8 2-16-6-14-14 1-4 2-8 4-10zm30 14c6-2 14 2 14 10 0 6-6 12-12 10-6-2-8-16-2-20z"
          fill="#4ADE80"
          opacity="0.85"
        />
        {/* Golden Orbital Ring */}
        <ellipse
          cx="136"
          cy="70"
          rx="48"
          ry="13"
          transform="rotate(-14 136 70)"
          stroke="#FACC15"
          strokeWidth="4.5"
        />
        {/* Pedestal Base */}
        <path d="M120 104h32l8 28h-48l8-28z" fill="#334155" />

        {/* Sentosa Beach Palm Tree */}
        <path d="M48 132c2-24 8-46 16-62" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
        <path
          d="M64 70c-14-6-26-2-32 6M64 70c-10-14-22-14-30-8M64 70c14-8 26-4 32 4M64 70c10-14 22-14 28-6"
          stroke="#16A34A"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (monument === 'bangkok') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        {/* Wat Arun Central & Side Prang Spires */}
        <path
          d="M132 14h4l6 34h8l10 42h10l12 45H86l12-45h10l10-42h8l6-34z"
          fill="#FEF3C7"
        />
        <path
          d="M114 54h40M106 76h56M96 98h76M88 118h92"
          stroke="#D97706"
          strokeWidth="2.5"
        />
        {/* Side Prangs */}
        <path d="M74 62h4l12 73H62l12-73zm116 0h4l12 73h-28l12-73z" fill="#FDE68A" />
      </svg>
    );
  }

  if (monument === 'phuquoc') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        {/* Sunset Sun */}
        <circle cx="136" cy="78" r="24" fill="#FDE047" opacity="0.85" />
        {/* Kiss Bridge Two Curved Arms Meeting Over Sea */}
        <path
          d="M28 124c28-36 68-46 104-42v9c-32-3-66 8-90 33H28z"
          fill="#F8FAFC"
        />
        <path
          d="M204 124c-24-36-52-46-66-42v9c14-3 36 8 52 33h14z"
          fill="#F8FAFC"
        />
        <rect x="0" y="122" width="220" height="18" fill="#0369A1" opacity="0.65" />
      </svg>
    );
  }

  if (monument === 'hanoi') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        {/* Ha Long Bay Limestone Karst Pillars */}
        <path d="M48 122 64 48h16l18 74H48z" fill="#065F46" />
        <path d="M108 122 128 32h22l22 90h-64z" fill="#047857" />
        <path d="M164 122 178 64h14l14 58h-42z" fill="#064E3B" />
        {/* Traditional Junk Boat */}
        <path d="M84 118h34l-6 8H90l-6-8zm16-24 14 22H94l6-22z" fill="#F59E0B" />
        <rect x="0" y="122" width="220" height="18" fill="#0D9488" opacity="0.6" />
      </svg>
    );
  }

  if (monument === 'london') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        {/* London Eye */}
        <circle cx="72" cy="78" r="32" stroke="#F8FAFC" strokeWidth="2.5" />
        <path d="M72 46v64M40 78h64M50 56l44 44M94 56 50 100" stroke="#E2E8F0" strokeWidth="1" />
        {/* Big Ben (Elizabeth Tower) */}
        <path d="M148 10 156 34h-16l8-24z" fill="#1E293B" />
        <rect x="136" y="34" width="24" height="101" fill="#D97706" />
        <circle cx="148" cy="52" r="8" fill="#FEF9C3" stroke="#1E293B" strokeWidth="2" />
        <path d="M148 48v4h3" stroke="#1E293B" strokeWidth="1.5" />
      </svg>
    );
  }

  if (monument === 'rome') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        {/* Colosseum Tiered Arches */}
        <path d="M42 54h136v81H42V54z" fill="#D97706" />
        <path d="M118 42h60v93h-60V42z" fill="#B45309" />
        {[52, 74, 96, 118, 140, 162].map((x) => (
          <g key={x}>
            <rect x={x} y="66" width="10" height="18" rx="5" fill="#451A03" />
            <rect x={x} y="96" width="10" height="22" rx="5" fill="#451A03" />
          </g>
        ))}
      </svg>
    );
  }

  if (monument === 'newyork') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        {/* Empire State Building */}
        <path d="M78 14h4v22h6v18h8v81H64V54h8V36h6V14z" fill="#475569" />
        {/* Statue of Liberty */}
        <rect x="132" y="106" width="32" height="29" fill="#94A3B8" />
        <path d="M138 106 144 54h10l6 52h-22z" fill="#34D399" />
        <path d="M154 56 166 32" stroke="#34D399" strokeWidth="4" strokeLinecap="round" />
        <circle cx="166" cy="28" r="4" fill="#FACC15" />
        <circle cx="149" cy="46" r="6" fill="#34D399" />
      </svg>
    );
  }

  if (monument === 'sydney') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        {/* Sydney Opera House Overlapping Sails */}
        <path d="M36 124c8-38 32-56 54-58-6 22-4 40 2 58H36z" fill="#FFFFFF" />
        <path d="M78 124c10-46 38-68 64-72-8 26-6 48 2 72H78z" fill="#F1F5F9" />
        <path d="M128 124c10-32 30-48 52-50-6 18-4 34 2 50h-54z" fill="#E2E8F0" />
        <rect x="0" y="124" width="220" height="16" fill="#0284C7" opacity="0.65" />
      </svg>
    );
  }

  if (monument === 'cairo') {
    return (
      <svg viewBox="0 0 220 140" className={className} fill="none">
        {/* Great Pyramids of Giza (Lit & Shaded Faces) */}
        <path d="M116 32 54 128h62V32z" fill="#FACC15" />
        <path d="M116 32 178 128h-62V32z" fill="#CA8A04" />
        <path d="M164 58 120 128h44V58z" fill="#FDE047" />
        <path d="M164 58 208 128h-44V58z" fill="#A16207" />
      </svg>
    );
  }

  // Default Global Landmark Skyline
  return (
    <svg viewBox="0 0 220 140" className={className} fill="none">
      <rect x="38" y="64" width="24" height="71" rx="2" fill="#CBD5E1" />
      <rect x="70" y="42" width="28" height="93" rx="2" fill="#F8FAFC" />
      <path d="M118 22 132 48v87h-28V48l14-26z" fill="#E2E8F0" />
      <rect x="142" y="56" width="26" height="79" rx="2" fill="#94A3B8" />
    </svg>
  );
}

function HappyTouristCharacter() {
  return (
    <svg
      viewBox="0 0 120 130"
      className="h-28 w-28 drop-shadow-md"
      fill="none"
    >
      {/* Backpack */}
      <rect x="26" y="54" width="22" height="36" rx="9" fill="#F97316" />
      <rect x="29" y="62" width="14" height="14" rx="4" fill="#FB923C" />

      {/* Legs walking joyfully */}
      <path
        d="M48 92 40 116"
        stroke="#1E293B"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M64 92 75 114"
        stroke="#1E293B"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {/* Sneakers */}
      <rect x="31" y="112" width="15" height="7" rx="3.5" fill="#FFFFFF" />
      <rect x="69" y="110" width="15" height="7" rx="3.5" fill="#FFFFFF" />

      {/* Torso / T-shirt */}
      <rect x="40" y="52" width="32" height="42" rx="12" fill="#38BDF8" />
      {/* Camera strap & camera */}
      <path d="M43 54 68 82" stroke="#0F172A" strokeWidth="3" />
      <rect x="55" y="70" width="16" height="12" rx="3" fill="#1E293B" />
      <circle cx="63" cy="76" r="3.5" fill="#FACC15" />

      {/* Waving Left Arm */}
      <path
        d="M41 60 22 40"
        stroke="#FDBA74"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Right Arm holding Golden Ticket */}
      <path
        d="M71 60 90 48"
        stroke="#FDBA74"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <g transform="translate(84, 34) rotate(-14)">
        <rect
          x="0"
          y="0"
          width="24"
          height="14"
          rx="3"
          fill="#FACC15"
          stroke="#CA8A04"
          strokeWidth="1.5"
        />
        <line
          x1="7"
          y1="2"
          x2="7"
          y2="12"
          stroke="#CA8A04"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />
      </g>

      {/* Head */}
      <circle cx="56" cy="34" r="16" fill="#FDBA74" />
      {/* Happy Eyes & Big Smile */}
      <path
        d="M49 32c1.5-2 3.5-2 5 0"
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M59 32c1.5-2 3.5-2 5 0"
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M50 39c3 4 9 4 12 0"
        stroke="#1E293B"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      {/* Rosy cheeks */}
      <circle cx="47" cy="37" r="2.2" fill="#FB7185" opacity="0.7" />
      <circle cx="65" cy="37" r="2.2" fill="#FB7185" opacity="0.7" />

      {/* Sun Hat */}
      <ellipse cx="56" cy="21" rx="22" ry="5" fill="#FDE047" />
      <path d="M42 21c2-9 26-9 28 0H42z" fill="#FACC15" />
      <rect x="43" y="18" width="26" height="3" rx="1.5" fill="#F97316" />
    </svg>
  );
}

export function HeroSavingsInfographic({
  totalAttractions,
  totalBankOffers,
  mediaSrc,
}: {
  totalAttractions: number;
  totalBankOffers: number;
  mediaSrc?: string;
}) {
  const t = useTranslations('Visuals');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % WORLD_TOUR_STOPS.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const currentStop = WORLD_TOUR_STOPS[activeIndex];
  const visual = getCityVisual(currentStop.city);
  const isGif = mediaSrc?.toLowerCase().endsWith('.gif');

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-900 shadow-lg">
      <style>{`
        @keyframes tltTouristBounce {
          0%, 100% { transform: translateY(0px) rotate(-1deg); }
          50% { transform: translateY(-7px) rotate(2deg); }
        }
        @keyframes tltPlaneGlide {
          0% { transform: translate(-12px, 6px) rotate(-8deg); opacity: 0.8; }
          50% { transform: translate(8px, -6px) rotate(-2deg); opacity: 1; }
          100% { transform: translate(-12px, 6px) rotate(-8deg); opacity: 0.8; }
        }
        @keyframes tltCloudDrift {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(12px); }
        }
      `}</style>

      {mediaSrc ? (
        <div className="relative h-64 w-full">
          {isGif ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={mediaSrc}
              alt="Happy travelers exploring global destinations"
              className="h-full w-full object-cover"
            />
          ) : (
            <video
              src={mediaSrc}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/25 to-transparent" />
        </div>
      ) : (
        <div
          className={`relative h-64 w-full bg-gradient-to-br ${visual.skyGradient} transition-all duration-700`}
        >
          {/* Story-reel progress bars */}
          <div className="absolute inset-x-3 top-3 z-20 flex gap-1.5">
            {WORLD_TOUR_STOPS.map((stop, idx) => (
              <button
                key={stop.city}
                type="button"
                aria-label={`Jump to ${stop.city}`}
                onClick={() => setActiveIndex(idx)}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/35"
              >
                <div
                  className={`h-full rounded-full bg-white transition-all duration-500 ${idx <= activeIndex ? 'w-full' : 'w-0'
                    }`}
                />
              </button>
            ))}
          </div>

          {/* Top Live Reel Controls */}
          <div className="absolute inset-x-3.5 top-6 z-20 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/60 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
              <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
              <span>WORLD TOUR LIVE • {visual.monumentLabel.toUpperCase()}</span>
            </span>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
              className="rounded-full bg-slate-950/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs hover:bg-slate-950/80"
            >
              {isPlaying ? '❚❚' : '▶'}
            </button>
          </div>

          {/* Drifting Clouds */}
          <div
            className="pointer-events-none absolute left-6 top-14 opacity-80"
            style={{ animation: 'tltCloudDrift 6s ease-in-out infinite' }}
          >
            <svg viewBox="0 0 80 32" className="h-7 w-16 text-white/85" fill="currentColor">
              <path d="M22 28h38a10 10 0 0 0 2-19.8A14 14 0 0 0 35 6a11 11 0 0 0-13 22z" />
            </svg>
          </div>

          {/* Animated Airplane gliding along route */}
          <div
            className="pointer-events-none absolute right-6 top-14 z-20"
            style={{ animation: 'tltPlaneGlide 4s ease-in-out infinite' }}
          >
            <div className="flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-slate-900 shadow-sm">
              <span>✈️</span>
              <span>{currentStop.city}</span>
            </div>
          </div>

          {/* Detailed Shaded Monument Illustration on Right */}
          <div className="pointer-events-none absolute bottom-12 right-1 z-10">
            <RealisticMonumentArt
              monument={visual.monumentKey}
              idPrefix={`hero-${visual.monumentKey}`}
              className="h-36 w-56 drop-shadow-md"
            />
          </div>

          {/* Curved Planet Horizon */}
          <div
            className={`absolute -inset-x-10 -bottom-16 h-32 rounded-t-[100%] bg-gradient-to-r ${visual.groundGradient} transition-colors duration-700`}
          />

          {/* Happy Tourist Character + Floating Deal Speech Card */}
          <div className="absolute bottom-12 left-2.5 z-20 flex items-end gap-1.5">
            <div style={{ animation: 'tltTouristBounce 2.2s ease-in-out infinite' }}>
              <HappyTouristCharacter />
            </div>

            <div className="mb-3 max-w-[190px] rounded-2xl rounded-bl-xs bg-white/95 p-2.5 text-slate-900 shadow-md backdrop-blur-xs">
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-orange-100 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-orange-700">
                  {currentStop.country}
                </span>
                <span className="truncate text-xs font-extrabold">
                  {currentStop.city}
                </span>
              </div>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-600">
                {currentStop.tagline}
              </p>
              <div className="mt-1 inline-block rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                {currentStop.dealHighlight}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Live Counter Strip */}
      <div className="relative z-20 flex items-center justify-between bg-slate-900 px-4 py-2.5 text-xs text-white">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
            {t('totalSavedBadge')}
          </span>
          <span className="hidden text-slate-300 sm:inline">
            {t('heroBadge2')}
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <span className="rounded-md bg-white/10 px-2 py-1 font-bold text-orange-300">
            {totalAttractions} Attractions
          </span>
          <span className="rounded-md bg-white/10 px-2 py-1 font-bold text-indigo-300">
            {totalBankOffers} Card Deals
          </span>
        </div>
      </div>
    </div>
  );
}

export function DestinationSpotlightGrid({
  items,
  selectedCity,
  onSelectCity,
}: {
  items: AttractionCardItem[];
  selectedCity: string;
  onSelectCity: (city: string) => void;
}) {
  const t = useTranslations('Visuals');

  const topDestinations = useMemo(() => {
    const map = new Map<
      string,
      { city: string; country: string; count: number; minPrice: number; currency: string }
    >();

    for (const item of items) {
      if (!item.partnerDeals.length) continue;
      const pricedDeals = item.partnerDeals.filter(
        (d) => typeof d.dealPrice === 'number' && d.dealPrice > 0
      );
      const lowestDeal =
        pricedDeals.length > 0
          ? pricedDeals.reduce((min, d) =>
              (d.dealPrice ?? Infinity) < (min.dealPrice ?? Infinity) ? d : min
            )
          : null;
      const lowestPrice =
        typeof lowestDeal?.dealPrice === 'number' ? lowestDeal.dealPrice : null;
      const existing = map.get(item.city);
      if (!existing) {
        map.set(item.city, {
          city: item.city,
          country: item.country,
          count: 1,
          minPrice: lowestPrice ?? 0,
          currency: lowestDeal?.currency ?? 'USD',
        });
      } else {
        existing.count += 1;
        if (
          lowestPrice !== null &&
          (existing.minPrice === 0 || lowestPrice < existing.minPrice)
        ) {
          existing.minPrice = lowestPrice;
          existing.currency = lowestDeal?.currency ?? existing.currency;
        }
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [items]);

  if (topDestinations.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
            {t('destinationsHeading')}
          </h2>
          <p className="text-xs text-slate-500">
            {t('destinationsSubheading')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {topDestinations.map((dest) => {
          const visual = getCityVisual(dest.city);
          const isSelected = selectedCity === dest.city;
          const { formatPrice } = useCurrency();
          return (
            <button
              key={dest.city}
              type="button"
              onClick={() => {
                onSelectCity(isSelected ? 'all' : dest.city);
                document
                  .getElementById('compare-feed')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`group relative flex h-40 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${visual.cardGradient} p-3.5 text-start text-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${isSelected ? 'ring-4 ring-orange-400/70' : ''
                }`}
            >
              {/* Top Airport/City Badge */}
              <div className="relative z-10 flex items-center justify-between">
                <span className="rounded-md bg-black/30 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider backdrop-blur-xs">
                  {visual.badge}
                </span>
              </div>

              {/* Realistic Shaded Monument Artwork in Background */}
              <div className="pointer-events-none absolute -bottom-1 -right-2 opacity-95 transition-transform duration-300 group-hover:scale-105">
                <RealisticMonumentArt
                  monument={visual.monumentKey}
                  idPrefix={`card-${dest.city.toLowerCase().replace(/\s+/g, '-')}`}
                  className="h-28 w-40"
                />
              </div>

              {/* Subtle bottom scrim for crisp text legibility */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />

              {/* City, Monument Name & Starting Rate */}
              <div className="relative z-10 mt-auto">
                <div className="text-sm font-extrabold leading-tight drop-shadow-xs">
                  {dest.city}
                </div>
                <div className="truncate text-[10px] font-medium text-white/90">
                  {visual.monumentLabel} • {t('experiencesLabel', { count: dest.count })}
                </div>
                <div className="mt-1.5 inline-block rounded-lg bg-black/35 px-2 py-0.5 text-[11px] font-bold backdrop-blur-xs">
                  {t('fromPriceLabel', {
                    currency: '',
                    price: formatPrice(dest.minPrice, dest.currency),
                  }).trim()}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function HowItWorksInfographic() {
  const t = useTranslations('Visuals');

  const steps = [
    {
      title: t('step1Title'),
      desc: t('step1Desc'),
      accent: 'bg-orange-100 text-orange-700',
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      ),
    },
    {
      title: t('step2Title'),
      desc: t('step2Desc'),
      accent: 'bg-indigo-100 text-indigo-700',
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
        </svg>
      ),
    },
    {
      title: t('step3Title'),
      desc: t('step3Desc'),
      accent: 'bg-emerald-100 text-emerald-700',
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M7 17 17 7M7 7h10v10" />
        </svg>
      ),
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-slate-500">
          {t('howTitle')}
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="relative flex items-start gap-3.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${step.accent}`}
              >
                {step.icon}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}