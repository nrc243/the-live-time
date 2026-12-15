'use client';

import { useEffect, useState } from 'react';
import { Eye, Star } from 'lucide-react';
import type { AviationCreditCardItem } from '@/lib/aviation-types';

export function AirlineCreditCardsGrid({
  creditCards,
}: {
  creditCards: AviationCreditCardItem[];
}) {
  const [detailClicks, setDetailClicks] = useState<Record<string, number>>({});

  useEffect(() => {
    const syncClicks = () => {
      try {
        const saved = JSON.parse(
          localStorage.getItem('tlt_detail_clicks_v1') || '{}'
        );
        if (saved && typeof saved === 'object') setDetailClicks(saved);
      } catch {
        // ignore
      }
    };
    syncClicks();
    window.addEventListener('storage', syncClicks);
    window.addEventListener('focus', syncClicks);
    return () => {
      window.removeEventListener('storage', syncClicks);
      window.removeEventListener('focus', syncClicks);
    };
  }, []);

  const recordDetailClick = (id: string) => {
    setDetailClicks((prev) => {
      const next = {
        ...prev,
        [`airline-card:${id}`]: (prev[`airline-card:${id}`] || 0) + 1,
      };
      try {
        localStorage.setItem('tlt_detail_clicks_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {creditCards.map((card) => (
        <article
          key={card.id}
          className={`flex flex-col justify-between rounded-2xl border bg-white dark:bg-[#111827] p-5 shadow-xs dark:bg-[#0d1528] ${
            card.isFeatured
              ? 'border-blue-300 ring-1 ring-blue-100 dark:border-sky-500/40 dark:ring-sky-900/40'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-slate-900 px-2.5 py-0.5 font-bold text-white dark:bg-slate-800">
                  {card.issuerBank}
                </span>
                {card.badgeText && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800">
                    {card.badgeText}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <span
                  className="inline-flex items-center gap-1 rounded-md border border-blue-200/80 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-[#60A5FA] dark:border-sky-500/30 dark:bg-sky-950/70 dark:text-sky-300"
                  title="Detail views"
                >
                  <span>{detailClicks[`airline-card:${card.id}`] ?? 0}</span>
                  <Eye className="h-3 w-3" />
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-extrabold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                  <span>{card.isFeatured ? '4.8' : '4.5'}</span>
                </span>
              </div>
            </div>

            <h2 className="mt-2.5 text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
              {card.cardName}
            </h2>
            {card.airlinePartner && (
              <p className="mt-0.5 text-xs font-semibold text-blue-600 dark:text-[#60A5FA] dark:text-sky-400">
                Partners: {card.airlinePartner}
              </p>
            )}

            <dl className="mt-3 space-y-2 rounded-xl bg-slate-50 dark:bg-[#090D16] p-3 text-xs dark:bg-[#0b1120]">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-500 dark:text-slate-300">Annual Fee</dt>
                <dd className="font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                  {card.annualFee || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-500 dark:text-slate-300">Forex Markup</dt>
                <dd className="font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                  {card.forexMarkup || '—'}
                </dd>
              </div>
              {card.rewardRate && (
                <div>
                  <dt className="text-slate-500 dark:text-slate-500 dark:text-slate-300">Rewards</dt>
                  <dd className="font-semibold text-slate-800 dark:text-[#F8FAFC] dark:text-slate-200">
                    {card.rewardRate}
                  </dd>
                </div>
              )}
              {card.loungeBenefit && (
                <div>
                  <dt className="text-slate-500 dark:text-slate-500 dark:text-slate-300">Lounge Access</dt>
                  <dd className="font-semibold text-slate-800 dark:text-[#F8FAFC] dark:text-slate-200">
                    {card.loungeBenefit}
                  </dd>
                </div>
              )}
            </dl>

            {card.highlights.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {card.highlights.map((h) => (
                  <li key={h}>&bull; {h}</li>
                ))}
              </ul>
            )}
          </div>

          {card.applyUrl && (
            <a
              href={card.applyUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => recordDetailClick(card.id)}
              className="mt-4 inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"
            >
              View Details &rarr;
            </a>
          )}
        </article>
      ))}
    </div>
  );
}