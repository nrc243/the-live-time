'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

interface AdBannerProps {
  slotId: string;
  format?: 'auto' | 'horizontal' | 'vertical' | 'rectangle';
  minHeight?: number;
  className?: string;
}

export function AdBanner({
  slotId,
  format = 'auto',
  minHeight = 100,
  className = '',
}: AdBannerProps) {
  const pathname = usePathname();
  const pushedRef = useRef<string | null>(null);
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !slotId) return;
    const renderKey = `${pathname}:${slotId}`;
    if (pushedRef.current === renderKey) return;

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = renderKey;
    } catch {
      // Ignore duplicate push attempts during React StrictMode remounts
    }
  }, [pathname, slotId, clientId]);

  if (!clientId) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50/70 p-2 text-center ${className}`}
    >
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        Advertisement
      </span>
      <div style={{ minHeight }}>
        <ins
          key={`${pathname}-${slotId}`}
          className="adsbygoogle block"
          style={{ display: 'block', minHeight }}
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format={format}
          data-full-width-responsive="true"
          data-adtest={
            process.env.NODE_ENV !== 'production' ? 'on' : undefined
          }
        />
      </div>
    </aside>
  );
}