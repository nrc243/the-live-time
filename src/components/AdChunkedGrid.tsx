import type { ReactNode } from 'react';
import { AdSlot } from '@/components/AdSlot';

interface AdChunkedGridProps<T> {
  items: T[];
  chunkSize: number;
  slotId: string;
  getKey: (item: T, index: number) => string | number;
  renderItem: (item: T, index: number) => ReactNode;
  gridClassName?: string;
  minHeight?: number;
}

export function AdChunkedGrid<T>({
  items,
  chunkSize,
  slotId,
  getKey,
  renderItem,
  gridClassName = 'grid grid-cols-1 gap-6 md:grid-cols-3',
  minHeight = 90,
}: AdChunkedGridProps<T>) {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }

  return (
    <>
      {chunks.map((chunk, chunkIndex) => {
        const isLastChunk = chunkIndex === chunks.length - 1;
        const shouldShowAdAfter = !isLastChunk && Boolean(slotId);

        return (
          <div key={`chunk-${chunkIndex}`}>
            <div className={gridClassName}>
              {chunk.map((item, idx) => (
                <div key={getKey(item, chunkIndex * chunkSize + idx)}>
                  {renderItem(item, chunkIndex * chunkSize + idx)}
                </div>
              ))}
            </div>
            {shouldShowAdAfter ? (
              <AdSlot
                slotId={slotId}
                format="horizontal"
                minHeight={minHeight}
              />
            ) : null}
          </div>
        );
      })}
    </>
  );
}