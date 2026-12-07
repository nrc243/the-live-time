import { connection } from 'next/server';
import { sql } from 'drizzle-orm';
import { db } from '@/db';
import type {
  AttractionCardItem,
  BankOfferItem,
  PartnerDealItem,
} from '@/components/AttractionComparisonExplorer';

export interface LiveComparisonPayload {
  items: AttractionCardItem[];
  featuredBankOffers: Array<
    BankOfferItem & { partnerName: string; offerId?: string }
  >;
  lastSyncedAt: string;
  activeOfferCount: number;
}

interface AttractionRow {
  id: string;
  name: string;
  slug: string;
  attraction_type: string;
  city: string;
  country: string;
  rating: string | number | null;
  ticket_requirements: unknown;
}

interface PartnerDealRow {
  id: string;
  attraction_id: string;
  brand_id: string;
  offer_id: string;
  ticket_tier_name: string;
  deal_price: string | number;
  original_price: string | number | null;
  currency: string | null;
  coupon_code: string | null;
  deal_summary: string | null;
}

interface BrandRow {
  id: string;
  name: string;
  slug: string;
}

interface OfferRow {
  id: string;
  coupon_code: string | null;
  description: string | null;
  first_seen_at: string | Date | null;
  last_verified_at: string | Date | null;
  expires_at: string | Date | null;
  click_count: number | null;
}

interface BankOfferRow {
  id: string;
  partner_brand_id: string | null;
  bank_or_network: string;
  offer_headline: string;
  promo_code: string | null;
  min_spend_note: string | null;
  first_seen_at: string | Date | null;
}

function extractRows<T>(result: unknown): T[] {
  if (Array.isArray(result)) {
    return result as T[];
  }
  if (
    result &&
    typeof result === 'object' &&
    Array.isArray((result as { rows?: unknown }).rows)
  ) {
    return (result as { rows: T[] }).rows;
  }
  return [];
}

function parseStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string' && value.startsWith('[')) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function toIsoOrNull(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export async function getLiveComparisonData(): Promise<LiveComparisonPayload> {
  await connection();
  const now = new Date();

  let lastSyncedAt = now.toISOString();
  try {
    const syncRes = await db.execute(
      sql`SELECT MAX(last_extract_unix) AS max_unix FROM sync_checkpoints`
    );
    const rows = extractRows<{ max_unix?: string | number | null }>(syncRes);
    const maxUnix = Number(rows[0]?.max_unix || 0);
    if (maxUnix > 0) {
      lastSyncedAt = new Date(maxUnix * 1000).toISOString();
    }
  } catch {
    // Fall back to current request timestamp if sync_checkpoints is empty
  }

  const [
    attractionsRes,
    dealsRes,
    brandsRes,
    offersRes,
    bankOffersRes,
  ] = await Promise.all([
    db.execute(sql`
      SELECT id, name, slug, attraction_type, city, country, rating, ticket_requirements
      FROM attractions
      WHERE is_active = true
      ORDER BY rating DESC NULLS LAST, updated_at DESC
    `),
    db.execute(sql`
      SELECT id, attraction_id, brand_id, offer_id, ticket_tier_name, deal_price, original_price, currency, coupon_code, deal_summary
      FROM attraction_partner_deals
      WHERE is_active = true
    `),
    db.execute(sql`
      SELECT id, name, slug
      FROM brands
      WHERE is_active = true
    `),
    db.execute(sql`
      SELECT id, coupon_code, description, first_seen_at, last_verified_at, expires_at, click_count
      FROM offers
      WHERE is_active = true
        AND (expires_at IS NULL OR expires_at > NOW())
    `),
    db.execute(sql`
      SELECT id, partner_brand_id, bank_or_network, offer_headline, promo_code, min_spend_note, first_seen_at
      FROM card_bank_offers
      WHERE is_active = true
        AND (expires_at IS NULL OR expires_at > NOW())
      ORDER BY first_seen_at DESC
    `),
  ]);

  const activeAttractions = extractRows<AttractionRow>(attractionsRes);
  const activeDeals = extractRows<PartnerDealRow>(dealsRes);
  const activeBrands = extractRows<BrandRow>(brandsRes);
  const activeOffers = extractRows<OfferRow>(offersRes);
  const activeBankOffers = extractRows<BankOfferRow>(bankOffersRes);

  const brandById = new Map(activeBrands.map((b) => [b.id, b]));
  const offerById = new Map(activeOffers.map((o) => [o.id, o]));

  const dealsByAttraction = new Map<string, PartnerDealItem[]>();
  for (const deal of activeDeals) {
    if (!deal.attraction_id || !deal.brand_id || !deal.offer_id) continue;
    const brand = brandById.get(deal.brand_id);
    const offer = offerById.get(deal.offer_id);
    if (!brand || !offer) continue;

    const list = dealsByAttraction.get(deal.attraction_id) ?? [];
    list.push({
      id: deal.id,
      offerId: offer.id,
      partnerName: brand.name,
      partnerSlug: brand.slug,
      ticketTierName: deal.ticket_tier_name,
      dealPrice: Number(deal.deal_price),
      originalPrice:
        deal.original_price !== null && deal.original_price !== undefined
          ? Number(deal.original_price)
          : null,
      currency: (deal.currency || 'USD').toUpperCase(),
      couponCode: deal.coupon_code ?? offer.coupon_code ?? null,
      dealSummary: deal.deal_summary ?? offer.description ?? null,
      firstSeenAt: toIsoOrNull(offer.first_seen_at) ?? now.toISOString(),
      lastVerifiedAt: toIsoOrNull(offer.last_verified_at),
      expiresAt: toIsoOrNull(offer.expires_at),
      clickCount: Number(offer.click_count ?? 0),
    });
    dealsByAttraction.set(deal.attraction_id, list);
  }

  const allBankOffers: Array<
    BankOfferItem & { partnerName: string; brandId: string }
  > = [];
  for (const bankOffer of activeBankOffers) {
    if (!bankOffer.partner_brand_id) continue;
    const brand = brandById.get(bankOffer.partner_brand_id);
    if (!brand) continue;

    allBankOffers.push({
      id: bankOffer.id,
      brandId: brand.id,
      partnerSlug: brand.slug,
      partnerName: brand.name,
      bankOrNetwork: bankOffer.bank_or_network,
      offerHeadline: bankOffer.offer_headline,
      promoCode: bankOffer.promo_code ?? null,
      minSpendNote: bankOffer.min_spend_note ?? null,
      firstSeenAt: toIsoOrNull(bankOffer.first_seen_at) ?? now.toISOString(),
    });
  }

  const items: AttractionCardItem[] = [];
  for (const attr of activeAttractions) {
    const partnerDeals = dealsByAttraction.get(attr.id) ?? [];
    if (partnerDeals.length === 0) continue;

    const partnerSlugs = new Set(partnerDeals.map((d) => d.partnerSlug));
    const matchingBankOffers = allBankOffers
      .filter((bo) => partnerSlugs.has(bo.partnerSlug))
      .map(({ brandId: _brandId, ...rest }) => rest);

    items.push({
      id: attr.id,
      name: attr.name,
      slug: attr.slug,
      attractionType: attr.attraction_type,
      city: attr.city,
      country: attr.country,
      rating:
        attr.rating !== null && attr.rating !== undefined
          ? String(attr.rating)
          : null,
      ticketRequirements: parseStringArray(attr.ticket_requirements),
      partnerDeals,
      bankOffers: matchingBankOffers,
    });
  }

  const featuredBankOffers = allBankOffers
    .slice(0, 12)
    .map(({ brandId: _brandId, ...rest }) => rest);

  return {
    items,
    featuredBankOffers,
    lastSyncedAt,
    activeOfferCount: activeOffers.length,
  };
}