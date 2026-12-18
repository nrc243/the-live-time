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
    layoutKey?: string;
    minHeight?: number;
    className?: string;
    fullWidth?: boolean;
}

export function AdSlot({
    slotId,
    format = 'auto',
    layoutKey,
    minHeight = 90,
    className = '',
    fullWidth = false,
}: AdSlotProps) {
    const insRef = useRef<HTMLModElement | null>(null);
    const pushedRef = useRef(false);
    const pathname = usePathname();
    const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
    const containerWidthClass = fullWidth
        ? 'mx-auto w-full max-w-none px-4 flex justify-center'
        : 'mx-auto w-full max-w-6xl px-4 flex justify-center';
    const isFluid = format === 'fluid';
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
            className={`my-6 ${containerWidthClass} ${className}`}
            style={isFluid ? undefined : { minHeight }}
            aria-label="Advertisement"
        >
            <ins
                ref={insRef}
                className="adsbygoogle mx-auto block w-full"
                style={isFluid ? { display: 'block', marginInline: 'auto' } : { display: 'block', minHeight, marginInline: 'auto' }}
                data-ad-client={clientId}
                data-ad-slot={slotId}
                data-ad-format={format}
                {...(isFluid && layoutKey ? { 'data-ad-layout-key': layoutKey } : {})}
                {...(!isFluid ? { 'data-full-width-responsive': 'true' } : {})}
            />
        </div>
    );
}