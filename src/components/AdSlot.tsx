'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

declare global {
    interface Window {
        adsbygoogle?: Array<Record<string, unknown>>;
    }
}

interface AdSlotProps {
    slotId: string;
    format?: 'auto' | 'horizontal' | 'vertical' | 'rectangle' | 'fluid';
    minHeight?: number;
    className?: string;
}

export function AdSlot({
    slotId,
    format = 'auto',
    minHeight = 90,
    className = '',
}: AdSlotProps) {
    const insRef = useRef<HTMLModElement | null>(null);
    const pushedRef = useRef(false);
    const pathname = usePathname();
    const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

    useEffect(() => {
        if (!clientId || !slotId || pushedRef.current) return;
        const ins = insRef.current;
        if (!ins || ins.getAttribute('data-adsbygoogle-status')) return;

        pushedRef.current = true;
        try {
            window.adsbygoogle = window.adsbygoogle || [];
            window.adsbygoogle.push({});
        } catch {
            // Ignore ad-blocker or Strict Mode errors
        }
    }, [clientId, slotId]);

    if (!clientId || !slotId || pathname?.includes('/admin')) {
        return null;
    }

    return (
        <div
            className={`mx-auto my-6 w-full max-w-6xl px-4 ${className}`}
            style={{ minHeight }}
            aria-label="Advertisement"
        >
            <ins
                ref={insRef}
                className="adsbygoogle block w-full"
                style={{ display: 'block', minHeight }}
                data-ad-client={clientId}
                data-ad-slot={slotId}
                data-ad-format={format}
                data-full-width-responsive="true"
            />
        </div>
    );
}