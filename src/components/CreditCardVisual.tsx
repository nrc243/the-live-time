'use client';

import { useState } from 'react';
import { Wifi } from 'lucide-react';
import type { CreditCardItem } from '@/lib/credit-card-types';

function getCardSurfaceGradient(card: CreditCardItem): string {
  const cat = card.cardCategory.toLowerCase();
  const bank = card.issuerBank.toLowerCase();
  if (card.slug.includes('infinia') || card.slug.includes('emeralde')) {
    return 'from-slate-950 via-zinc-900 to-amber-950';
  }
  if (cat.includes('zero forex') || bank.includes('au') || bank.includes('federal')) {
    return 'from-sky-900 via-indigo-950 to-slate-900';
  }
  if (cat.includes('fuel') || bank.includes('idfc')) {
    return 'from-rose-950 via-slate-900 to-amber-950';
  }
  if (cat.includes('cashback') || bank.includes('hsbc') || bank.includes('sbi')) {
    return 'from-indigo-950 via-slate-900 to-emerald-950';
  }
  if (cat.includes('hotel') || bank.includes('american express')) {
    return 'from-slate-800 via-slate-900 to-cyan-950';
  }
  return 'from-slate-900 via-indigo-950 to-slate-800';
}

export function CreditCardVisual({
  card,
  large = false,
}: {
  card: CreditCardItem;
  large?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (card.imageUrl && !imgFailed) {
    return (
      <div
        className={`group/card relative aspect-[1.586/1] w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-100 via-white to-slate-100 p-3 shadow-xs ${
          large ? 'max-w-md' : ''
        }`}
      >
        <img
          src={card.imageUrl}
          alt={card.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full rounded-xl object-contain transition duration-300 group-hover/card:scale-[1.02]"
        />
      </div>
    );
  }

  const grad = getCardSurfaceGradient(card);

  return (
    <div
      className={`relative flex aspect-[1.586/1] w-full flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br ${grad} p-5 text-white shadow-md ${
        large ? 'max-w-md p-6' : ''
      }`}
    >
      {/* Subtle metallic sheen */}
      <div className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-amber-400/10 blur-2xl" />

      <div className="relative flex items-start justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-white/70">
            {card.issuerBank}
          </span>
          <div className="mt-0.5 text-sm font-extrabold tracking-tight text-white sm:text-base">
            {card.name}
          </div>
        </div>
        <Wifi className="h-4 w-4 rotate-90 text-white/60" />
      </div>

      {/* EMV Metallic Chip */}
      <div className="relative my-1 flex items-center gap-3">
        <div className="h-7 w-10 rounded-md border border-amber-200/40 bg-gradient-to-br from-amber-200 via-yellow-300 to-amber-500 shadow-inner" />
        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-amber-200">
          {card.cardCategory}
        </span>
      </div>

      <div className="relative flex items-end justify-between gap-2">
        <div className="font-mono text-[11px] tracking-[0.2em] text-white/65">
          •••• &nbsp;•••• &nbsp;•••• &nbsp;2026
        </div>
        <div className="text-right text-xs font-black tracking-wider text-white/90">
          {card.cardNetwork}
        </div>
      </div>
    </div>
  );
}