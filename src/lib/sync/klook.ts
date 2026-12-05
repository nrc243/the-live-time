import { and, desc, eq, isNotNull, or } from 'drizzle-orm';
import { db } from '@/db';
import {
  attractions,
  attractionPartnerDeals,
  brands,
  offers,
} from '@/db/schema';
import { validateOutboundUrl } from '@/lib/security';

export interface KlookCampaignInput {
  code: string;
  title: string;
  affiliateUrl?: string;
  targetCountries?: string[];
  targetCities?: string[];
  targetCategories?: string[];
  excludedKeywords?: string[];
  summaryNote?: string;
  expiresAt?: string | null;
}

const DEFAULT_KLOOK_EXCLUSIONS = [
  'universal studios',
  'disneyland',
  'disneysea',
  'jr pass',
  'swiss travel pass',
  'teamlab',
];

function matchesList(value: string | null | undefined, allowed?: string[]): boolean {
  if (!allowed || allowed.length === 0) return true;
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return allowed.some((item) => normalized.includes(item.trim().toLowerCase()));
}

export async function syncKlookCampaigns(
  campaigns: KlookCampaignInput[]
): Promise<{ syncedOffers: number; updatedDeals: number; clearedDeals: number }> {
  const now = new Date();

  const klookBrand = await db.query.brands.findFirst({
    where: eq(brands.slug, 'klook'),
  });

  if (!klookBrand) {
    throw new Error('Brand with slug "klook" was not found in brands table.');
  }

  const activeCampaigns: Array<
    KlookCampaignInput & { normalizedCode: string; parsedExpiry: Date | null }
  > = [];

  let syncedOffers = 0;

  for (const raw of campaigns) {
    const normalizedCode = raw.code?.trim().toUpperCase();
    if (!normalizedCode) continue;

    const slug = `klook-${normalizedCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const parsedExpiry = raw.expiresAt ? new Date(raw.expiresAt) : null;
    const isExpired = parsedExpiry !== null && parsedExpiry <= now;

    const candidateUrl = raw.affiliateUrl?.trim() || 'https://www.klook.com/';
    const safeUrl = await validateOutboundUrl(candidateUrl);
    const destinationUrl = safeUrl ? safeUrl.toString() : 'https://www.klook.com/';

    const existingOffer = await db.query.offers.findFirst({
      where: or(
        eq(offers.slug, slug),
        and(
          eq(offers.brandId, klookBrand.id),
          eq(offers.couponCode, normalizedCode)
        )
      ),
    });

    if (existingOffer) {
      await db
        .update(offers)
        .set({
          title: raw.title.trim() || `Klook Promo (${normalizedCode})`,
          slug,
          description: raw.summaryNote?.trim() || null,
          couponCode: normalizedCode,
          destinationUrl,
          sourceNetwork: 'klook',
          externalOfferId: slug,
          isVerified: true,
          isActive: !isExpired,
          lastVerifiedAt: now,
          expiresAt: parsedExpiry,
          updatedAt: now,
        })
        .where(eq(offers.id, existingOffer.id));
    } else {
      await db.insert(offers).values({
        title: raw.title.trim() || `Klook Promo (${normalizedCode})`,
        slug,
        description: raw.summaryNote?.trim() || null,
        couponCode: normalizedCode,
        destinationUrl,
        brandId: klookBrand.id,
        sourceNetwork: 'klook',
        externalOfferId: slug,
        isVerified: true,
        isActive: !isExpired,
        firstSeenAt: now,
        lastVerifiedAt: now,
        expiresAt: parsedExpiry,
      });
    }
  }

  // Match active Klook campaign codes to eligible Klook attraction deals
  const klookDeals = await db
    .select({
      dealId: attractionPartnerDeals.id,
      currentCode: attractionPartnerDeals.couponCode,
      currentSummary: attractionPartnerDeals.dealSummary,
      ticketTierName: attractionPartnerDeals.ticketTierName,
      attractionName: attractions.name,
      city: attractions.city,
      country: attractions.country,
      attractionType: attractions.attractionType,
    })
    .from(attractionPartnerDeals)
    .innerJoin(attractions, eq(attractionPartnerDeals.attractionId, attractions.id))
    .where(
      and(
        eq(attractionPartnerDeals.brandId, klookBrand.id),
        eq(attractionPartnerDeals.isActive, true)
      )
    );

  let updatedDeals = 0;
  let clearedDeals = 0;

  for (const deal of klookDeals) {
    const searchableText = `${deal.attractionName} ${deal.ticketTierName}`.toLowerCase();

    const matched = activeCampaigns.find((camp) => {
      if (!matchesList(deal.country, camp.targetCountries)) return false;
      if (!matchesList(deal.city, camp.targetCities)) return false;
      if (!matchesList(deal.attractionType, camp.targetCategories)) return false;

      const exclusions =
        camp.excludedKeywords !== undefined
          ? camp.excludedKeywords
          : DEFAULT_KLOOK_EXCLUSIONS;

      const isExcluded = exclusions.some(
        (kw) => kw.trim() && searchableText.includes(kw.trim().toLowerCase())
      );
      return !isExcluded;
    });

    if (matched) {
      if (deal.currentCode !== matched.normalizedCode) {
        await db
          .update(attractionPartnerDeals)
          .set({
            couponCode: matched.normalizedCode,
            dealSummary: matched.summaryNote?.trim() || deal.currentSummary,
            updatedAt: now,
          })
          .where(eq(attractionPartnerDeals.id, deal.dealId));
        updatedDeals += 1;
      }
    } else if (deal.currentCode) {
      // Clear codes that no longer match an active campaign
      await db
        .update(attractionPartnerDeals)
        .set({
          couponCode: null,
          updatedAt: now,
        })
        .where(eq(attractionPartnerDeals.id, deal.dealId));
      clearedDeals += 1;
    }
  }

  return { syncedOffers, updatedDeals, clearedDeals };
}

export async function getActiveKlookCampaigns() {
  const klookBrand = await db.query.brands.findFirst({
    where: eq(brands.slug, 'klook'),
  });
  if (!klookBrand) return [];

  return db
    .select({
      id: offers.id,
      title: offers.title,
      couponCode: offers.couponCode,
      destinationUrl: offers.destinationUrl,
      expiresAt: offers.expiresAt,
      lastVerifiedAt: offers.lastVerifiedAt,
      clickCount: offers.clickCount,
    })
    .from(offers)
    .where(
      and(
        eq(offers.brandId, klookBrand.id),
        eq(offers.isActive, true),
        isNotNull(offers.couponCode)
      )
    )
    .orderBy(desc(offers.lastVerifiedAt));
}

export async function revokeKlookCampaignCode(code: string): Promise<void> {
  const normalizedCode = code.trim().toUpperCase();
  const now = new Date();

  const klookBrand = await db.query.brands.findFirst({
    where: eq(brands.slug, 'klook'),
  });
  if (!klookBrand) return;

  await db
    .update(offers)
    .set({ isActive: false, updatedAt: now })
    .where(
      and(
        eq(offers.brandId, klookBrand.id),
        eq(offers.couponCode, normalizedCode)
      )
    );

  await db
    .update(attractionPartnerDeals)
    .set({ couponCode: null, updatedAt: now })
    .where(
      and(
        eq(attractionPartnerDeals.brandId, klookBrand.id),
        eq(attractionPartnerDeals.couponCode, normalizedCode)
      )
    );
}

/**
 * Optional automated feed sync for cron (`mode=fast`) once KLOOK_FEED_URL is added to .env
 */
export async function pullSyncKlookFeed(): Promise<{
  syncedOffers: number;
  updatedDeals: number;
}> {
  const feedUrl = process.env.KLOOK_FEED_URL;
  if (!feedUrl) {
    return { syncedOffers: 0, updatedDeals: 0 };
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (process.env.KLOOK_API_KEY) {
    headers['Authorization'] = `Bearer ${process.env.KLOOK_API_KEY}`;
  }

  const res = await fetch(feedUrl, { headers, cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Klook feed responded with HTTP ${res.status}`);
  }

  const payload = await res.json();
  const list: KlookCampaignInput[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.campaigns)
      ? payload.campaigns
      : [];

  const result = await syncKlookCampaigns(list);
  return {
    syncedOffers: result.syncedOffers,
    updatedDeals: result.updatedDeals,
  };
}