export interface AffiliateCategoryOption {
  slug: string;
  label: string;
  description: string;
}

export const AFFILIATE_CATEGORIES: AffiliateCategoryOption[] = [
  {
    slug: 'travel-gear',
    label: 'Travel Gear & Cabin Luggage',
    description: 'Cabin suitcases, travel backpacks, baby carriers & organizers',
  },
  {
    slug: 'esim-connectivity',
    label: 'eSIM, Wi-Fi & Adapters',
    description: 'International data eSIMs, universal power adapters & routers',
  },
  {
    slug: 'credit-cards-finance',
    label: 'Credit Cards & Finance',
    description: 'Travel rewards cards, zero-forex cards & personal finance tools',
  },
  {
    slug: 'flights-hotels',
    label: 'Flights, Hotels & Transit',
    description: 'Flight portals, hotel aggregators, airport transfers & rail passes',
  },
  {
    slug: 'travel-insurance',
    label: 'Travel Insurance & Forex',
    description: 'International trip protection, medical cover & forex cards',
  },
  {
    slug: 'tech-gadgets',
    label: 'Tech, Power & Audio',
    description: 'GaN chargers, power banks, luggage trackers & ANC headphones',
  },
  {
    slug: 'everyday-essentials',
    label: 'Everyday Essentials',
    description: 'Curated lifestyle, productivity & utility recommendations',
  },
];

export function getCategoryLabel(slug: string): string {
  const found = AFFILIATE_CATEGORIES.find(
    (c) => c.slug.toLowerCase() === slug.toLowerCase()
  );
  if (found) return found.label;

  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function getCategoryDescription(slug: string): string {
  const found = AFFILIATE_CATEGORIES.find(
    (c) => c.slug.toLowerCase() === slug.toLowerCase()
  );
  return found?.description || 'Curated, staff-tested gear and verified partner offers';
}

export interface AffiliatePickItem {
  id: string;
  title: string;
  category: string;
  merchantName: string;
  description: string | null;
  badgeText: string | null;
  priceLabel: string | null;
  numericPrice: number | null;
  currency: string;
  imageUrl: string | null;
  destinationUrl: string;
  couponCode: string | null;
  tags: string[];
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
}