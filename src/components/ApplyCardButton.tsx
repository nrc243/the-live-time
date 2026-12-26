'use client';

import { ArrowUpRight } from 'lucide-react';

interface ApplyCardButtonProps {
  cardId: string;
  affiliateUrl?: string | null;
  officialUrl?: string | null;
  label?: string;
  className?: string;
}

export function trackCardApplyClick(cardId: string) {
  const key = `card:${cardId}`;
  try {
    const raw = localStorage.getItem('tlt_detail_clicks_v1');
    const prev = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    const next = { ...prev, [key]: (prev[key] || 0) + 1 };
    localStorage.setItem('tlt_detail_clicks_v1', JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function ApplyCardButton({
  cardId,
  affiliateUrl,
  officialUrl,
  label = 'Apply on Official Partner Portal',
  className = 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700 dark:text-indigo-300',
}: ApplyCardButtonProps) {
  const href = affiliateUrl?.trim() || officialUrl?.trim() || '#';

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onClick={() => {
        trackCardApplyClick(cardId);
        try {
          fetch(href, { method: 'GET', cache: 'no-store', keepalive: true }).catch(() => {});
        } catch {
          // ignore network errors
        }
      }}
      className={className}
    >
      <span>{label}</span>
      <ArrowUpRight className="h-4 w-4" />
    </a>
  );
}