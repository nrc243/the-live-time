'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';

export function FreshnessBadge({
  firstSeenAt,
  lastVerifiedAt,
}: {
  firstSeenAt: string;
  lastVerifiedAt?: string | null;
}) {
  const t = useTranslations('Freshness');
  const locale = useLocale();
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
        window.setTimeout(() => {
      setNowMs(Date.now());
    }, 0);
  }, []);

  const formatRelative = (isoDate: string, currentMs: number): string => {
    const diffMs = currentMs - new Date(isoDate).getTime();
    if (diffMs < 60_000) return t('justNow');
    const mins = Math.floor(diffMs / 60_000);
    if (mins < 60) return t('minutesAgo', { count: mins });
    const hours = Math.floor(mins / 60);
    if (hours < 24) return t('hoursAgo', { count: hours });
    const days = Math.floor(hours / 24);
    if (days <= 7) return t('daysAgo', { count: days });
    return new Date(isoDate).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const isNewToday =
    nowMs !== null &&
    nowMs - new Date(firstSeenAt).getTime() < 24 * 60 * 60 * 1000;

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 text-xs">
      {isNewToday && (
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
          {t('newBadge')}
        </span>
      )}
      <span className="text-slate-500" suppressHydrationWarning>
        {t('firstSpotted')}{' '}
        <strong className="font-medium text-slate-700 dark:text-slate-200">
          {nowMs !== null
            ? formatRelative(firstSeenAt, nowMs)
            : new Date(firstSeenAt).toISOString().slice(0, 10)}
        </strong>
      </span>
      {lastVerifiedAt && (
        <span className="text-slate-500 dark:text-slate-300" suppressHydrationWarning>
          • {t('verified')}{' '}
          {nowMs !== null ? formatRelative(lastVerifiedAt, nowMs) : t('today')}
        </span>
      )}
    </div>
  );
}
