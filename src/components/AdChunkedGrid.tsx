import type { ReactNode } from 'react';
import { AdSlot } from '@/components/AdSlot';

interface AdChunkedGridProps<T> {
  items: T[];
  cardsPerAd?: number; // 3 rows × 3 columns = 9 cards
  maxAds?: number;
  slotId: string;
  format?: 'auto' | 'horizontal' | 'vertical' | 'rectangle' | 'fluid';
  layoutKey?: string;
  minHeight?: number;
  getKey: (item: T, index: number) => string | number;
  renderItem: (item: T, index: number) => ReactNode;
  gridClassName?: string;
  containerClassName?: string;
}

export function AdChunkedGrid<T>({
  items,
  cardsPerAd = 9,
  maxAds,
  slotId,
  format = 'fluid',
  layoutKey,
  minHeight = 90,
  getKey,
  renderItem,
  gridClassName = 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3',
  containerClassName = 'mx-auto w-full max-w-6xl px-4',
}: AdChunkedGridProps<T>) {
  if (items.length === 0) return null;

  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += cardsPerAd) {
    chunks.push(items.slice(i, i + cardsPerAd));
  }

  let adsRendered = 0;

  return (
    <div className="space-y-6">
      {chunks.map((chunk, chunkIndex) => {
        const isLastChunk = chunkIndex === chunks.length - 1;
        const underCap = maxAds === undefined || adsRendered < maxAds;
        const showAdAfter = Boolean(slotId) && !isLastChunk && underCap;

        if (showAdAfter) {
          adsRendered += 1;
        }

        return (
          <div key={`ad-block-${chunkIndex}`}>
            <div className={gridClassName}>
              {chunk.map((item, idx) => {
                const absoluteIndex = chunkIndex * cardsPerAd + idx;
                return (
                  <div key={getKey(item, absoluteIndex)}>
                    {renderItem(item, absoluteIndex)}
                  </div>
                );
              })}
            </div>

            {showAdAfter ? (
              <div className={containerClassName}>
                <AdSlot
                  slotId={slotId}
                  format={format}
                  layoutKey={layoutKey}
                  minHeight={minHeight}
                />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}