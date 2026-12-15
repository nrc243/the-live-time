export interface CardComplimentaryDetail {
  type: string;
  title: string;
  details: string;
}

export interface CardRedemptionOption {
  channel: string;
  valueLabel: string;
  notes: string;
}

export interface CardTransferPartner {
  program: string;
  type: string;
  ratio: string;
  notes: string;
}

export interface CreditCardItem {
  id: string;
  name: string;
  slug: string;
  issuerBank: string;
  cardNetwork: string;
  cardCategory: string;
  bestUsedFor: string;
  shortDescription?: string;
  useCases: string[];
  complimentaryBenefits: string[];
  joiningFee: number;
  annualFee: number;
  annualFeeWithGst: number;
  feeWaiverSpend: number;
  feeWaiverLabel: string;
  isLifetimeFree: boolean;
  forexMarkup: string;
  feeOffsetSpend: number;
  feeOffsetExplanation: string;
  rewardUnitName: string;
  pointValueInr: number;
  baseSpendUnit: number;
  basePointsPerUnit: number;
  baseEarnLabel: string;
  acceleratedSpendUnit: number;
  acceleratedPointsPerUnit: number;
  acceleratedEarnLabel: string;
  fastTrackWays: string[];
  keyFeatures: string[];
  complimentaryDetails: CardComplimentaryDetail[];
  redemptionOptions: CardRedemptionOption[];
  transferPartners: CardTransferPartner[];
  exclusionsNotes: string | null;
  rating: number;
  imageUrl: string | null;
  officialUrl: string | null;
  affiliateUrl: string | null;
  couponCode?: string | null;
  itemType?: 'card' | 'attraction';
  clickCount: number;
  isFeatured: boolean;
  isHeroFeatured?: boolean;
  heroBadge?: string | null;
  isActive: boolean;
  sortOrder: number;
  lastVerifiedAt: string;
  createdAt: string;
  updatedAt: string;
}