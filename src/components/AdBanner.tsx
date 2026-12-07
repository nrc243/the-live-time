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
  instanceId?: string;
  format?: 'auto' | 'horizontal' | 'vertical' | 'rectangle';
  minHeight?: number;
  className?: string;
}

export function AdBanner({
  slotId,
  instanceId = 'default',
  format = 'auto',
  className = '',
}: AdBannerProps) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef<string | null>(null);
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !slotId) return;
    const renderKey = `${pathname}:${slotId}:${instanceId}`;
    if (pushedRef.current === renderKey) return;

    const pushAd = () => {
      if (pushedRef.current === renderKey) return;
      const el = containerRef.current;
      const ins = insRef.current;
      if (!el || !ins || el.offsetWidth === 0) return;

      if (ins.getAttribute('data-adsbygoogle-status')) {
        pushedRef.current = renderKey;
        return;
      }

      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushedRef.current = renderKey;
      } catch {
        // Ignore duplicate push attempts during React StrictMode remounts
      }
    };

    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      const timer = window.setTimeout(pushAd, 150);
      return () => window.clearTimeout(timer);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          window.setTimeout(pushAd, 120);
        }
      },
      { rootMargin: '300px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [pathname, slotId, instanceId, clientId]);

  if (!clientId || !slotId) {
    return null;
  }

  return (
    <div ref={containerRef} className={`w-full overflow-hidden ${className}`}>
      <ins
        ref={insRef}
        key={`${pathname}-${slotId}-${instanceId}`}
        className="adsbygoogle"
        style={{ display: 'block', width: '100%' }}
        data-ad-client={clientId}
        data-ad-slot={slotId}
        data-ad-format={format}
        data-full-width-responsive="true"
        data-adtest={process.env.NODE_ENV !== 'production' ? 'on' : undefined}
      />
    </div>
  );
}