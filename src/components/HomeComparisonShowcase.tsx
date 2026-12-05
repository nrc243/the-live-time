'use client';

import { useState } from 'react';
import {
  AttractionComparisonExplorer,
  type AttractionCardItem,
  type BankOfferItem,
} from './AttractionComparisonExplorer';
import {
  DestinationSpotlightGrid,
  HowItWorksInfographic,
} from './TravelVisualInfographics';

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
  const [selectedCity, setSelectedCity] = useState<string>('all');

  return (
    <>
      <DestinationSpotlightGrid
        items={items}
        selectedCity={selectedCity}
        onSelectCity={setSelectedCity}
      />

      <HowItWorksInfographic />

      <AttractionComparisonExplorer
        items={items}
        featuredBankOffers={featuredBankOffers}
        lastSyncedAt={lastSyncedAt}
        activeOfferCount={activeOfferCount}
        externalCity={selectedCity}
        onCityChange={setSelectedCity}
      />
    </>
  );
}