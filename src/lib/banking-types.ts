export type BankCategory =
  | 'Public Sector Bank'
  | 'Private Bank'
  | 'Neo Bank'
  | 'Small Finance Bank'
  | 'Payments Bank'
  | 'Co-operative Bank'
  | 'Foreign Bank';

export interface BankProductItem {
  category: string;
  name: string;
  highlight: string;
  applyUrl?: string;
}

export interface BankingInstitutionItem {
  id: string;
  name: string;
  slug: string;
  bankCategory: BankCategory | string;
  isScheduled: boolean;
  isDigitalOnly: boolean;
  isZeroBalance: boolean;
  headOffice: string;
  approxCustomers: string | null;
  branchesCount: number;
  branchesDisplay: string | null;
  foundedYear: number | null;
  rating: number;
  interestRateMax: number;
  interestRateLabel: string;
  minBalanceAmount: number;
  minBalanceLabel: string;
  heroProductName: string;
  heroProductSummary: string | null;
  heroProductPerks: string[];
  productsOffered: BankProductItem[];
  keyHighlights: string[];
  bankTrivia: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  affiliateUrl: string | null;
  badgeText: string | null;
  clickCount: number;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}