'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye } from 'lucide-react';
import type { AviationArticleItem } from '@/lib/aviation-types';

export function AviationArticlesGrid({
  locale,
  articles,
}: {
  locale: string;
  articles: AviationArticleItem[];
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

  const recordArticleClick = (id: string) => {
    setDetailClicks((prev) => {
      const next = {
        ...prev,
        [`article:${id}`]: (prev[`article:${id}`] || 0) + 1,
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
      {articles.map((art) => (
        <Link
          key={art.id}
          href={`/${locale}/aviation/articles/${art.slug}`}
          onClick={() => recordArticleClick(art.id)}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-[#0d1528]"
        >
          <div>
            {art.coverImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={art.coverImageUrl}
                alt={art.title}
                className="mb-3 h-40 w-full rounded-xl object-cover"
              />
            )}
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2">
                <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                  {art.category}
                </span>
                <span className="text-slate-400">
                  {art.readTimeMinutes} min read
                </span>
              </div>

              <span
                className="inline-flex items-center gap-1 rounded-md border border-blue-200/80 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-[#60A5FA] dark:border-sky-500/30 dark:bg-sky-950/70 dark:text-sky-300"
                title="Article views"
              >
                <span>{detailClicks[`article:${art.id}`] ?? 0}</span>
                <Eye className="h-3 w-3" />
              </span>
            </div>

            <h2 className="mt-2.5 text-lg font-extrabold leading-snug text-slate-900 dark:text-[#F8FAFC] dark:text-white">
              {art.title}
            </h2>
            {art.summary && (
              <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300">
                {art.summary}
              </p>
            )}
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3 text-xs font-bold text-blue-600 dark:text-[#60A5FA] dark:border-slate-800 dark:text-sky-400">
            Read Full Article &rarr;
          </div>
        </Link>
      ))}
    </div>
  );
}