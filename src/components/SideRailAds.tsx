// src/components/SideRailAds.tsx
'use client';

import { usePathname } from 'next/navigation';
import { AdSlot } from '@/components/AdSlot';

interface SideRailAdsProps {
  leftSlotId: string;
  rightSlotId: string;
}

export function SideRailAds({ leftSlotId, rightSlotId }: SideRailAdsProps) {
  const pathname = usePathname();

  if (pathname?.includes('/admin')) {
    return null;
  }

  return (
    <>
      {/* Left rail — only visible on wide screens (1600px+) */}
      <aside
        aria-label="Left Advertisement"
        className="fixed left-3 top-24 z-10 hidden w-[160px] min-[1600px]:block"
      >
        <AdSlot
          slotId={leftSlotId}
          format="vertical"
          minHeight={600}
          className="my-0 px-0"
        />
      </aside>

      {/* Right rail — only visible on wide screens (1600px+) */}
      <aside
        aria-label="Right Advertisement"
        className="fixed right-3 top-24 z-10 hidden w-[160px] min-[1600px]:block"
      >
        <AdSlot
          slotId={rightSlotId}
          format="vertical"
          minHeight={600}
          className="my-0 px-0"
        />
      </aside>
    </>
  );
}