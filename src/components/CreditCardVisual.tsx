'use client';

import { useState } from 'react';
import { Wifi } from 'lucide-react';
import type { CreditCardItem } from '@/lib/credit-card-types';

function getCardTheme(card: CreditCardItem): {
  gradient: string;
  accent: string;
  chip: string;
} {
  const s = card.slug.toLowerCase();
  if (s.includes('infinia')) {
    return {
      gradient: 'from-neutral-950 via-zinc-900 to-amber-950',
      accent: 'text-amber-300',
      chip: 'from-amber-200 via-yellow-300 to-amber-500',
    };
  }
  if (s.includes('regalia')) {
    return {
      gradient: 'from-amber-950 via-stone-900 to-yellow-900',
      accent: 'text-amber-200',
      chip: 'from-amber-100 via-amber-300 to-yellow-500',
    };
  }
  if (s.includes('diners')) {
    return {
      gradient: 'from-slate-950 via-blue-950 to-indigo-950',
      accent: 'text-sky-300',
      chip: 'from-slate-200 via-zinc-300 to-slate-400',
    };
  }
  if (s.includes('emeralde')) {
    return {
      gradient: 'from-emerald-950 via-teal-950 to-slate-950',
      accent: 'text-emerald-300',
      chip: 'from-slate-200 via-zinc-300 to-slate-400',
    };
  }
  if (s.includes('atlas')) {
    return {
      gradient: 'from-zinc-950 via-rose-950 to-neutral-900',
      accent: 'text-rose-200',
      chip: 'from-amber-200 via-yellow-300 to-amber-500',
    };
  }
  if (s.includes('airtel')) {
    return {
      gradient: 'from-red-950 via-rose-900 to-neutral-950',
      accent: 'text-rose-200',
      chip: 'from-slate-200 via-zinc-300 to-slate-400',
    };
  }
  if (s.includes('cashback')) {
    return {
      gradient: 'from-blue-950 via-indigo-900 to-cyan-950',
      accent: 'text-cyan-200',
      chip: 'from-amber-200 via-yellow-300 to-amber-500',
    };
  }
  if (s.includes('pulse')) {
    return {
      gradient: 'from-slate-900 via-rose-950 to-orange-950',
      accent: 'text-orange-200',
      chip: 'from-amber-200 via-yellow-300 to-amber-500',
    };
  }
  if (s.includes('amex') || s.includes('platinum')) {
    return {
      gradient: 'from-slate-700 via-zinc-800 to-slate-900',
      accent: 'text-slate-200',
      chip: 'from-slate-100 via-zinc-300 to-slate-400',
    };
  }
  if (s.includes('scapia')) {
    return {
      gradient: 'from-orange-900 via-rose-950 to-indigo-950',
      accent: 'text-amber-200',
      chip: 'from-amber-200 via-yellow-300 to-amber-500',
    };
  }
  if (s.includes('wealth')) {
    return {
      gradient: 'from-rose-950 via-neutral-900 to-stone-950',
      accent: 'text-amber-200',
      chip: 'from-amber-200 via-yellow-300 to-amber-500',
    };
  }
  if (s.includes('power')) {
    return {
      gradient: 'from-red-950 via-slate-900 to-amber-950',
      accent: 'text-amber-300',
      chip: 'from-amber-200 via-yellow-300 to-amber-500',
    };
  }
  if (s.includes('ixigo')) {
    return {
      gradient: 'from-purple-950 via-indigo-950 to-orange-950',
      accent: 'text-orange-300',
      chip: 'from-amber-200 via-yellow-300 to-amber-500',
    };
  }
  return {
    gradient: 'from-slate-900 via-indigo-950 to-slate-800',
    accent: 'text-amber-200',
    chip: 'from-amber-200 via-yellow-300 to-amber-500',
  };
}

const R2_PUBLIC_BASE = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  'https://pub-2cc7e62dac4e483f99ea3ee1009b49a7.r2.dev'
).replace(/\/+$/, '');

export function CreditCardVisual({
  card,
  large = false,
}: {
  card: CreditCardItem;
  large?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedImageUrl =
    card.imageUrl?.trim() ||
    (R2_PUBLIC_BASE ? `${R2_PUBLIC_BASE}/cards/${card.slug}.png` : null);

  if (resolvedImageUrl && !imgFailed) {
    return (
      <div
        className={`group/card relative aspect-[1.586/1] w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-900/5 shadow-sm dark:border-slate-700/80 ${
          large ? 'max-w-md' : ''
        }`}
      >
        <img
          src={resolvedImageUrl}
          alt={card.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition duration-300 group-hover/card:scale-[1.02]"
        />
      </div>
    );
  }

  const theme = getCardTheme(card);

  return (
    <div
      className={`relative flex aspect-[1.586/1] w-full flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br ${theme.gradient} p-5 text-white shadow-md ${
        large ? 'max-w-md p-6' : ''
      }`}
    >
      <div className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-amber-400/10 blur-2xl" />

      <div className="relative flex items-start justify-between gap-2">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-white/75">
            {card.issuerBank}
          </span>
          <div className="mt-0.5 text-sm font-extrabold tracking-tight text-white sm:text-base">
            {card.name}
          </div>
        </div>
        <Wifi className="h-4 w-4 rotate-90 text-white/65" />
      </div>

      <div className="relative my-1 flex items-center gap-3">
        <div
          className={`h-7 w-10 rounded-md border border-white/30 bg-gradient-to-br ${theme.chip} shadow-inner`}
        />
        <span
          className={`rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wide ${theme.accent}`}
        >
          {card.cardCategory}
        </span>
      </div>

      <div className="relative flex items-end justify-between gap-2">
        <div className="font-mono text-[11px] tracking-[0.2em] text-white/70">
          •••• &nbsp;•••• &nbsp;•••• &nbsp;2026
        </div>
        <div className="text-right text-xs font-black tracking-wider text-white/95">
          {card.cardNetwork}
        </div>
      </div>
    </div>
  );
}