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
): Promise<{
  syncedOffers: number;
  updatedDeals: number;
  createdDeals: number;
  clearedDeals: number;
}> {
  const now = new Date();

  const klookBrand = await db.query.brands.findFirst({
    where: eq(brands.slug, 'klook'),
  });

  if (!klookBrand) {
    throw new Error('Brand with slug "klook" was not found in brands table.');
  }

  const activeCampaigns: Array<
    KlookCampaignInput & {
      offerId: string;
      normalizedCode: string;
      parsedExpiry: Date | null;
    }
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
    const cleanTitle = raw.title?.trim() || `Klook Promo (${normalizedCode})`;
    const cleanSummary = raw.summaryNote?.trim() || null;

    const existingOffer = await db.query.offers.findFirst({
      where: or(
        eq(offers.slug, slug),
        and(
          eq(offers.brandId, klookBrand.id),
          eq(offers.couponCode, normalizedCode)
        )
      ),
    });

    let offerId: string;

    if (existingOffer) {
      offerId = existingOffer.id;
      await db
        .update(offers)
        .set({
          title: cleanTitle,
          slug,
          description: cleanSummary,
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
      const [inserted] = await db
        .insert(offers)
        .values({
          title: cleanTitle,
          slug,
          description: cleanSummary,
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
        })
        .returning({ id: offers.id });
      offerId = inserted.id;
    }

    syncedOffers += 1;

    if (!isExpired) {
      activeCampaigns.push({
        ...raw,
        offerId,
        normalizedCode,
        parsedExpiry,
      });
    }
  }

  // Also load any existing active Klook offers from DB so saving one campaign doesn't clear others
  const existingActiveOffers = await db
    .select({
      id: offers.id,
      title: offers.title,
      couponCode: offers.couponCode,
      description: offers.description,
      expiresAt: offers.expiresAt,
    })
    .from(offers)
    .where(
      and(
        eq(offers.brandId, klookBrand.id),
        eq(offers.isActive, true),
        isNotNull(offers.couponCode)
      )
    );

  const seenCodes = new Set(activeCampaigns.map((c) => c.normalizedCode));
  for (const row of existingActiveOffers) {
    const code = row.couponCode?.trim().toUpperCase();
    if (!code || seenCodes.has(code)) continue;
    if (row.expiresAt && new Date(row.expiresAt) <= now) continue;
    seenCodes.add(code);
    activeCampaigns.push({
      code,
      title: row.title || `Klook Promo (${code})`,
      summaryNote: row.description || undefined,
      offerId: row.id,
      normalizedCode: code,
      parsedExpiry: row.expiresAt ? new Date(row.expiresAt) : null,
    });
  }

  // Load all active attractions and existing Klook partner deals
  const [allAttractions, existingKlookDeals] = await Promise.all([
    db
      .select({
        id: attractions.id,
        name: attractions.name,
        city: attractions.city,
        country: attractions.country,
        attractionType: attractions.attractionType,
      })
      .from(attractions)
      .where(eq(attractions.isActive, true)),
    db
      .select({
        dealId: attractionPartnerDeals.id,
        attractionId: attractionPartnerDeals.attractionId,
        currentCode: attractionPartnerDeals.couponCode,
        currentSummary: attractionPartnerDeals.dealSummary,
        ticketTierName: attractionPartnerDeals.ticketTierName,
      })
      .from(attractionPartnerDeals)
      .where(
        and(
          eq(attractionPartnerDeals.brandId, klookBrand.id),
          eq(attractionPartnerDeals.isActive, true)
        )
      ),
  ]);

  const dealByAttractionId = new Map(
    existingKlookDeals.map((d) => [d.attractionId, d])
  );

  let updatedDeals = 0;
  let createdDeals = 0;
  let clearedDeals = 0;

  for (const attr of allAttractions) {
    const existingDeal = dealByAttractionId.get(attr.id);
    const searchableText = `${attr.name} ${existingDeal?.ticketTierName || ''}`.toLowerCase();

    const matched = activeCampaigns.find((camp) => {
      if (!matchesList(attr.country, camp.targetCountries)) return false;
      if (!matchesList(attr.city, camp.targetCities)) return false;
      if (!matchesList(attr.attractionType, camp.targetCategories)) return false;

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
      if (existingDeal) {
        if (
          existingDeal.currentCode !== matched.normalizedCode ||
          (matched.summaryNote && existingDeal.currentSummary !== matched.summaryNote.trim())
        ) {
          await db
            .update(attractionPartnerDeals)
            .set({
              offerId: matched.offerId,
              couponCode: matched.normalizedCode,
              dealSummary: matched.summaryNote?.trim() || existingDeal.currentSummary,
              updatedAt: now,
            })
            .where(eq(attractionPartnerDeals.id, existingDeal.dealId));
          updatedDeals += 1;
        }
      } else {
        await db.insert(attractionPartnerDeals).values({
          attractionId: attr.id,
          brandId: klookBrand.id,
          offerId: matched.offerId,
          ticketTierName: 'Standard Admission & Activity Pass',
          dealPrice: '0',
          currency: 'USD',
          couponCode: matched.normalizedCode,
          dealSummary:
            matched.summaryNote?.trim() ||
            matched.title ||
            'Apply Klook promo code at checkout',
          isActive: true,
          updatedAt: now,
        });
        createdDeals += 1;
      }
    } else if (existingDeal?.currentCode) {
      await db
        .update(attractionPartnerDeals)
        .set({
          couponCode: null,
          updatedAt: now,
        })
        .where(eq(attractionPartnerDeals.id, existingDeal.dealId));
      clearedDeals += 1;
    }
  }

  return { syncedOffers, updatedDeals, createdDeals, clearedDeals };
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
    updatedDeals: result.updatedDeals + result.createdDeals,
  };
}