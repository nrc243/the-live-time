export type AviationEntityKey =
  | 'articles'
  | 'aircrafts'
  | 'lounges'
  | 'airlines'
  | 'credit_cards';

export interface AviationArticleItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string | null;
  content: string;
  coverImageUrl: string | null;
  authorName: string;
  readTimeMinutes: number;
  tags: string[];
  isFeatured: boolean;
  isPublished: boolean;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AviationAircraftItem {
  id: string;
  modelName: string;
  slug: string;
  manufacturer: string;
  bodyType: string;
  typicalSeats: string | null;
  rangeKm: number | null;
  cruiseSpeed: string | null;
  cabinHighlights: string | null;
  notableOperators: string[];
  operatingCountries: string[];
  imageUrl: string | null;
  imageCredit: string | null;
  imageSourceUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface AviationLoungeItem {
  id: string;
  loungeName: string;
  airportCode: string;
  airportName: string;
  city: string;
  country: string;
  terminal: string | null;
  accessNetworks: string[];
  eligibleCardsNote: string | null;
  amenities: string[];
  operatingHours: string | null;
  rating: number | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface AviationAirlineItem {
  id: string;
  name: string;
  iataCode: string | null;
  icaoCode: string | null;
  country: string;
  region: string | null;
  airlineType: string;
  alliance: string | null;
  hubAirports: string[];
  loyaltyProgram: string | null;
  websiteUrl: string | null;
  logoUrl: string | null;
  notes: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface AviationCreditCardItem {
  id: string;
  cardName: string;
  issuerBank: string;
  country: string;
  cardNetwork: string | null;
  airlinePartner: string | null;
  annualFee: string | null;
  rewardRate: string | null;
  loungeBenefit: string | null;
  forexMarkup: string | null;
  welcomeBenefit: string | null;
  highlights: string[];
  applyUrl: string | null;
  badgeText: string | null;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface AviationBundle {
  articles: AviationArticleItem[];
  aircrafts: AviationAircraftItem[];
  lounges: AviationLoungeItem[];
  airlines: AviationAirlineItem[];
  creditCards: AviationCreditCardItem[];
}