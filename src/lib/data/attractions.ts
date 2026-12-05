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

  const [
    activeAttractions,
    dealRows,
    bankOfferRows,
    activeOffersCountRes,
  ] = await Promise.all([
    db
      .select()
      .from(attractions)
      .where(eq(attractions.isActive, true))
      .orderBy(desc(attractions.rating), desc(attractions.updatedAt)),

    db
      .select({
        deal: attractionPartnerDeals,
        brand: brands,
        offer: offers,
      })
      .from(attractionPartnerDeals)
      .innerJoin(brands, eq(attractionPartnerDeals.brandId, brands.id))
      .innerJoin(offers, eq(attractionPartnerDeals.offerId, offers.id))
      .where(
        and(
          eq(attractionPartnerDeals.isActive, true),
          eq(offers.isActive, true),
          or(isNull(offers.expiresAt), gt(offers.expiresAt, now))
        )
      ),

    db
      .select({
        bankOffer: cardBankOffers,
        brand: brands,
      })
      .from(cardBankOffers)
      .innerJoin(brands, sql`${cardBankOffers.partnerBrandId} = ${brands.id}`)
      .where(
        and(
          eq(cardBankOffers.isActive, true),
          or(isNull(cardBankOffers.expiresAt), gt(cardBankOffers.expiresAt, now))
        )
      )
      .orderBy(desc(cardBankOffers.firstSeenAt)),

    db
      .select({ count: sql<number>`count(*)::int` })
      .from(offers)
      .where(
        and(
          eq(offers.isActive, true),
          or(isNull(offers.expiresAt), gt(offers.expiresAt, now))
        )
      ),
  ]);

  const dealsByAttraction = new Map<string, PartnerDealItem[]>();
  for (const row of dealRows) {
    const attractionId = row.deal.attractionId;
    if (!attractionId) continue;

    const list = dealsByAttraction.get(attractionId) ?? [];
    list.push({
      id: row.deal.id,
      offerId: row.offer.id,
      partnerName: row.brand.name,
      partnerSlug: row.brand.slug,
      ticketTierName: row.deal.ticketTierName,
      dealPrice: Number(row.deal.dealPrice),
      originalPrice: row.deal.originalPrice
        ? Number(row.deal.originalPrice)
        : null,
      currency: (row.deal.currency || 'USD').toUpperCase(),
      couponCode: row.deal.couponCode ?? row.offer.couponCode ?? null,
      dealSummary: row.deal.dealSummary ?? row.offer.description ?? null,
      firstSeenAt: row.offer.firstSeenAt.toISOString(),
      lastVerifiedAt: row.offer.lastVerifiedAt
        ? row.offer.lastVerifiedAt.toISOString()
        : null,
      expiresAt: row.offer.expiresAt ? row.offer.expiresAt.toISOString() : null,
      clickCount: row.offer.clickCount ?? 0,
    });
    dealsByAttraction.set(attractionId, list);
  }

  const allBankOffers: Array<
    BankOfferItem & { partnerName: string; brandId: string }
  > = [];
  for (const row of bankOfferRows) {
    allBankOffers.push({
      id: row.bankOffer.id,
      brandId: row.brand.id,
      partnerSlug: row.brand.slug,
      partnerName: row.brand.name,
      bankOrNetwork: row.bankOffer.bankOrNetwork,
      offerHeadline: row.bankOffer.offerHeadline,
      promoCode: row.bankOffer.promoCode ?? null,
      minSpendNote: row.bankOffer.minSpendNote ?? null,
      firstSeenAt: row.bankOffer.firstSeenAt.toISOString(),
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
    activeOfferCount: activeOffersCountRes[0]?.count ?? 0,
  };
}