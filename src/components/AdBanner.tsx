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
  minHeight = 90,
  className = '',
}: AdBannerProps) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const insRef = useRef<HTMLModElement | null>(null);
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !slotId) return;
    const container = containerRef.current;
    const ins = insRef.current;
    if (!container || !ins) return;

    container.style.display = 'block';

    // Collapse empty space automatically if AdSense marks this slot unfilled
    const statusObserver = new MutationObserver(() => {
      const status = ins.getAttribute('data-ad-status');
      if (status === 'unfilled') {
        container.style.display = 'none';
      } else if (status === 'filled') {
        container.style.display = 'block';
      }
    });
    statusObserver.observe(ins, {
      attributes: true,
      attributeFilter: ['data-ad-status'],
    });

    const delayMs = instanceId === 'sidebar' ? 0 : 150;
    const timer = window.setTimeout(() => {
      if (ins.getAttribute('data-adsbygoogle-status')) return;
      if (container.offsetWidth === 0) return;

      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      } catch {
        // Ignore duplicate push attempts during React StrictMode remounts
      }
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      statusObserver.disconnect();
    };
  }, [pathname, slotId, instanceId, clientId]);

  if (!clientId || !slotId) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', minHeight }}
      className={`w-full max-w-full overflow-hidden ${className}`}
    >
      <ins
        ref={insRef}
        key={`${pathname}-${slotId}-${instanceId}`}
        className="adsbygoogle"
        style={{ display: 'block', width: '100%', minHeight }}
        data-ad-client={clientId}
        data-ad-slot={slotId}
        data-ad-format={format}
        data-full-width-responsive="true"
        data-adtest={process.env.NODE_ENV !== 'production' ? 'on' : undefined}
      />
    </div>
  );
}