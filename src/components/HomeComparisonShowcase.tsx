'use client';

import { useState } from 'react';
import {
  AttractionComparisonExplorer,
  type AttractionCardItem,
  type BankOfferItem,
} from './AttractionComparisonExplorer';
import { CategorySpotlightStrip } from './CategorySpotlightStrip';

export function HomeComparisonShowcase({
  items,
  featuredBankOffers,
  lastSyncedAt,
  activeOfferCount,
}: {
  items: AttractionCardItem[];
  featuredBankOffers: Array<BankOfferItem & { partnerName: string }>;
  lastSyncedAt: string;
  activeOfferCount: number;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  return (
    <>
      <CategorySpotlightStrip
        items={items}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />
      <AttractionComparisonExplorer
        items={items}
        featuredBankOffers={featuredBankOffers}
        lastSyncedAt={lastSyncedAt}
        activeOfferCount={activeOfferCount}
        externalCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
      />
    </>
  );
}