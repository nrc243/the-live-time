import { connection } from 'next/server';
import { and, desc, eq, gt, isNull, or, sql } from 'drizzle-orm';
import { db } from '@/db';
import {
  attractions,
  attractionPartnerDeals,
  brands,
  cardBankOffers,
  offers,
} from '@/db/schema';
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
    const rows =
      (syncRes as unknown as { rows?: Array<{ max_unix?: string | number | null }> })
        .rows ?? [];
    const maxUnix = Number(rows[0]?.max_unix || 0);
    if (maxUnix > 0) {
      lastSyncedAt = new Date(maxUnix * 1000).toISOString();
    }
  } catch {
    // Fall back to current request timestamp if sync_checkpoints is empty
  }

  // Query each table independently to avoid duplicate column collapsing in pg_proxy_exec
  const [
    activeAttractions,
    activeDeals,
    activeBrands,
    activeOffers,
    activeBankOffers,
  ] = await Promise.all([
    db
      .select()
      .from(attractions)
      .where(eq(attractions.isActive, true))
      .orderBy(desc(attractions.rating), desc(attractions.updatedAt)),

    db
      .select()
      .from(attractionPartnerDeals)
      .where(eq(attractionPartnerDeals.isActive, true)),

    db
      .select()
      .from(brands)
      .where(eq(brands.isActive, true)),

    db
      .select()
      .from(offers)
      .where(
        and(
          eq(offers.isActive, true),
          or(isNull(offers.expiresAt), gt(offers.expiresAt, now))
        )
      ),

    db
      .select()
      .from(cardBankOffers)
      .where(
        and(
          eq(cardBankOffers.isActive, true),
          or(isNull(cardBankOffers.expiresAt), gt(cardBankOffers.expiresAt, now))
        )
      )
      .orderBy(desc(cardBankOffers.firstSeenAt)),
  ]);

  const brandById = new Map(activeBrands.map((b) => [b.id, b]));
  const offerById = new Map(activeOffers.map((o) => [o.id, o]));

  const dealsByAttraction = new Map<string, PartnerDealItem[]>();
  for (const deal of activeDeals) {
    if (!deal.attractionId || !deal.brandId || !deal.offerId) continue;
    const brand = brandById.get(deal.brandId);
    const offer = offerById.get(deal.offerId);
    if (!brand || !offer) continue;

    const list = dealsByAttraction.get(deal.attractionId) ?? [];
    list.push({
      id: deal.id,
      offerId: offer.id,
      partnerName: brand.name,
      partnerSlug: brand.slug,
      ticketTierName: deal.ticketTierName,
      dealPrice: Number(deal.dealPrice),
      originalPrice: deal.originalPrice ? Number(deal.originalPrice) : null,
      currency: (deal.currency || 'USD').toUpperCase(),
      couponCode: deal.couponCode ?? offer.couponCode ?? null,
      dealSummary: deal.dealSummary ?? offer.description ?? null,
      firstSeenAt: toIsoOrNull(offer.firstSeenAt) ?? now.toISOString(),
      lastVerifiedAt: toIsoOrNull(offer.lastVerifiedAt),
      expiresAt: toIsoOrNull(offer.expiresAt),
      clickCount: offer.clickCount ?? 0,
    });
    dealsByAttraction.set(deal.attractionId, list);
  }

  const allBankOffers: Array<
    BankOfferItem & { partnerName: string; brandId: string }
  > = [];
  for (const bankOffer of activeBankOffers) {
    if (!bankOffer.partnerBrandId) continue;
    const brand = brandById.get(bankOffer.partnerBrandId);
    if (!brand) continue;

    allBankOffers.push({
      id: bankOffer.id,
      brandId: brand.id,
      partnerSlug: brand.slug,
      partnerName: brand.name,
      bankOrNetwork: bankOffer.bankOrNetwork,
      offerHeadline: bankOffer.offerHeadline,
      promoCode: bankOffer.promoCode ?? null,
      minSpendNote: bankOffer.minSpendNote ?? null,
      firstSeenAt: toIsoOrNull(bankOffer.firstSeenAt) ?? now.toISOString(),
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
      attractionType: attr.attractionType,
      city: attr.city,
      country: attr.country,
      rating: attr.rating ? String(attr.rating) : null,
      ticketRequirements: Array.isArray(attr.ticketRequirements)
        ? attr.ticketRequirements
        : [],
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