import { and, eq, or } from 'drizzle-orm';
import { db } from '@/db';
import {
  allowedDomains,
  attractions,
  attractionPartnerDeals,
  brands,
  offers,
} from '@/db/schema';

export type AttractionCategorySlug =
  | 'theme_park'
  | 'landmark'
  | 'museum'
  | 'nature_mountain'
  | 'tour'
  | 'show'
  | 'pass_transport';

export interface ViatorDestinationTarget {
  destId?: string;
  destinationId?: string;
  city: string;
  country: string;
  attractionType?: AttractionCategorySlug;
  categorySlug?: AttractionCategorySlug;
  defaultCategory?: AttractionCategorySlug;
  query?: string;
  limit?: number;
  count?: number;
  start?: number;
}

export const DEFAULT_VIATOR_TARGETS: ViatorDestinationTarget[] = [
  { destId: '828', city: 'Dubai', country: 'UAE', attractionType: 'tour' },
  { destId: '18', city: 'Singapore', country: 'Singapore', attractionType: 'theme_park' },
  { destId: '4680', city: 'Da Nang', country: 'Vietnam', attractionType: 'nature_mountain' },
  { destId: '334', city: 'Tokyo', country: 'Japan', attractionType: 'museum' },
  { destId: '479', city: 'Paris', country: 'France', attractionType: 'landmark' },
  { destId: '343', city: 'Bangkok', country: 'Thailand', attractionType: 'tour' },
  { destId: '737', city: 'London', country: 'United Kingdom', attractionType: 'landmark' },
];

export const GLOBAL_VIATOR_CATALOG: ViatorDestinationTarget[] = [
  ...DEFAULT_VIATOR_TARGETS,
  { destId: '684', city: 'New York', country: 'United States', attractionType: 'landmark' },
  { destId: '511', city: 'Rome', country: 'Italy', attractionType: 'landmark' },
  { destId: '357', city: 'Sydney', country: 'Australia', attractionType: 'landmark' },
  { destId: '782', city: 'Cairo', country: 'Egypt', attractionType: 'tour' },
  { destId: '351', city: 'Hanoi', country: 'Vietnam', attractionType: 'tour' },
  { destId: '22096', city: 'Phu Quoc', country: 'Vietnam', attractionType: 'theme_park' },
  { destId: '335', city: 'Kyoto', country: 'Japan', attractionType: 'tour' },
  { destId: '333', city: 'Osaka', country: 'Japan', attractionType: 'theme_park' },
  { destId: '562', city: 'Barcelona', country: 'Spain', attractionType: 'landmark' },
  { destId: '525', city: 'Amsterdam', country: 'Netherlands', attractionType: 'museum' },
  { destId: '585', city: 'Istanbul', country: 'Turkey', attractionType: 'tour' },
  { destId: '4678', city: 'Bali', country: 'Indonesia', attractionType: 'tour' },
  { destId: '35', city: 'Hong Kong', country: 'Hong Kong', attractionType: 'theme_park' },
  { destId: '973', city: 'Seoul', country: 'South Korea', attractionType: 'tour' },
];

interface ViatorProduct {
  productCode: string;
  title: string;
  flags?: string[];
  productUrl?: string;
  duration?: {
    fixedDurationInMinutes?: number;
    variableDurationFromMinutes?: number;
    variableDurationToMinutes?: number;
  };
  reviews?: {
    combinedAverageRating?: number;
    totalReviews?: number;
  };
  pricing?: {
    currency?: string;
    type?: string;
    summary?: {
      fromPrice?: number;
      fromPriceBeforeDiscount?: number;
    };
    extraChargesSummary?: {
      fromPrice?: number;
      fromPriceBeforeDiscount?: number;
    };
  };
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&amp;/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function sanitizeViatorProductUrl(rawUrl?: string, productCode?: string): string {
  const fallback = productCode
    ? `https://www.viator.com/searchResults/all?text=${encodeURIComponent(productCode)}`
    : 'https://www.viator.com/';

  if (!rawUrl) return fallback;

  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (
      parsed.protocol === 'https:' &&
      (host === 'viator.com' || host.endsWith('.viator.com'))
    ) {
      return parsed.toString();
    }
  } catch {
    // Fall through to safe Viator search URL
  }
  return fallback;
}

function inferAttractionType(
  title: string,
  fallback?: AttractionCategorySlug
): AttractionCategorySlug {
  const lower = title.toLowerCase();
  if (
    lower.includes('universal studios') ||
    lower.includes('disneyland') ||
    lower.includes('disneysea') ||
    lower.includes('theme park') ||
    lower.includes('waterpark') ||
    lower.includes('legoland')
  ) {
    return 'theme_park';
  }
  if (
    lower.includes('museum') ||
    lower.includes('louvre') ||
    lower.includes('teamlab') ||
    lower.includes('gallery')
  ) {
    return 'museum';
  }
  if (
    lower.includes('burj khalifa') ||
    lower.includes('eiffel') ||
    lower.includes('skywalk') ||
    lower.includes('observation') ||
    lower.includes('deck') ||
    lower.includes('tower')
  ) {
    return 'landmark';
  }
  if (
    lower.includes('cable car') ||
    lower.includes('fuji') ||
    lower.includes('mountain') ||
    lower.includes('gardens by the bay') ||
    lower.includes('ba na hills')
  ) {
    return 'nature_mountain';
  }
  if (
    lower.includes('show') ||
    lower.includes('cruise') ||
    lower.includes('dinner')
  ) {
    return 'show';
  }
  if (
    lower.includes('pass') ||
    lower.includes('rail') ||
    lower.includes('metro') ||
    lower.includes('transfer')
  ) {
    return 'pass_transport';
  }
  return fallback || 'tour';
}

function formatDurationRequirement(
  duration?: ViatorProduct['duration']
): string | null {
  if (!duration) return null;
  const mins =
    duration.fixedDurationInMinutes ??
    duration.variableDurationToMinutes ??
    duration.variableDurationFromMinutes;

  if (!mins || mins <= 0) return null;
  if (mins >= 60) {
    const hours = Math.round(mins / 60);
    return `Estimated experience duration: ~${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }
  return `Estimated experience duration: ~${mins} mins`;
}

async function ensureViatorBrandAndDomain(): Promise<{ id: string }> {
  const existing = await db
    .select({ id: brands.id })
    .from(brands)
    .where(eq(brands.slug, 'viator'))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  await db
    .insert(allowedDomains)
    .values({
      domain: 'viator.com',
      partnerName: 'Viator',
      isActive: true,
    })
    .onConflictDoUpdate({
      target: allowedDomains.domain,
      set: { isActive: true },
    });

  const [created] = await db
    .insert(brands)
    .values({
      name: 'Viator',
      slug: 'viator',
      brandType: 'merchant',
      domain: 'viator.com',
      isActive: true,
    })
    .onConflictDoUpdate({
      target: brands.slug,
      set: { isActive: true, updatedAt: new Date() },
    })
    .returning({ id: brands.id });

  return created;
}

async function fetchViatorProductsForDestination(
  destId: string,
  apiKey: string,
  start = 1,
  count = 10
): Promise<{ products?: ViatorProduct[] }> {
  const buildBody = (currency: 'INR' | 'USD') =>
    JSON.stringify({
      filtering: { destination: String(destId) },
      sorting: { sort: 'TRAVELER_RATING', order: 'DESCENDING' },
      pagination: { start, count },
      currency,
    });

  const headers = {
    Accept: 'application/json;version=2.0',
    'Accept-Language': 'en-US',
    'Content-Type': 'application/json',
    'exp-api-key': apiKey,
  };

  let res = await fetch('https://api.viator.com/partner/products/search', {
    method: 'POST',
    headers,
    body: buildBody('INR'),
    cache: 'no-store',
  });

  if (res.status === 400) {
    res = await fetch('https://api.viator.com/partner/products/search', {
      method: 'POST',
      headers,
      body: buildBody('USD'),
      cache: 'no-store',
    });
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Viator API ${res.status}: ${errText}`);
  }

  return res.json();
}

export async function pullSyncViatorDestination(
  target: ViatorDestinationTarget,
  options?: number | { pageOffset?: number; page?: number; limit?: number }
): Promise<{
  syncedOffers: number;
  updatedDeals: number;
  synced: number;
  created: number;
  updated: number;
  fetched: number;
}> {
  const apiKey = process.env.VIATOR_API_KEY;
  if (!apiKey) {
    return {
      syncedOffers: 0,
      updatedDeals: 0,
      synced: 0,
      created: 0,
      updated: 0,
      fetched: 0,
    };
  }

  const viatorBrand = await ensureViatorBrandAndDomain();

  const pageOffset =
    typeof options === 'number'
      ? Math.max(1, options)
      : Math.max(1, options?.pageOffset ?? options?.page ?? 1);
  const count =
    typeof options === 'object' && options?.limit
      ? options.limit
      : target.count ?? target.limit ?? 8;
  const start =
    typeof target.start === 'number' && target.start > 0
      ? target.start
      : (pageOffset - 1) * count + 1;

  const destinationId = target.destId || target.destinationId || '828';
  const payload = await fetchViatorProductsForDestination(
    destinationId,
    apiKey,
    start,
    count
  );
  const products = Array.isArray(payload?.products) ? payload.products : [];

  const now = new Date();
  let syncedOffers = 0;
  let updatedDeals = 0;

  for (const product of products) {
    if (!product.productCode || !product.title) continue;

    const fromPrice = Number(
      product.pricing?.extraChargesSummary?.fromPrice ??
        product.pricing?.summary?.fromPrice ??
        0
    );
    if (!Number.isFinite(fromPrice) || fromPrice <= 0) continue;

    const beforeDiscount = Number(
      product.pricing?.extraChargesSummary?.fromPriceBeforeDiscount ??
        product.pricing?.summary?.fromPriceBeforeDiscount ??
        0
    );

    const hasFreeCancellation = Boolean(
      product.flags?.includes('FREE_CANCELLATION')
    );

    const returnedCurrency = (product.pricing?.currency || 'INR').toUpperCase();
    const isGroupPriced =
      product.pricing?.type === 'UNIT' ||
      Boolean(product.pricing?.summary?.fromPriceBeforeDiscount);

    const dealSummary = [
      'Instant mobile voucher',
      hasFreeCancellation ? 'Free cancellation' : null,
      isGroupPriced ? 'From price • Varies by group size' : null,
    ]
      .filter(Boolean)
      .join(' • ');

    const durationReq = formatDurationRequirement(product.duration);
    const ticketRequirements = [
      'Instant mobile e-ticket confirmation upon booking',
      hasFreeCancellation
        ? 'Free cancellation available up to 24 hours before start time'
        : null,
      durationReq,
    ].filter((item): item is string => Boolean(item));

    const ratingValue = product.reviews?.combinedAverageRating
      ? product.reviews.combinedAverageRating.toFixed(1)
      : null;

    const attractionSlug = slugify(`${target.city}-${product.title}`);
    const externalOfferId = `viator-${product.productCode}`;
    const offerSlug = slugify(externalOfferId);
    const destinationUrl = sanitizeViatorProductUrl(
      product.productUrl,
      product.productCode
    );

    let attraction = await db
      .select({ id: attractions.id, rating: attractions.rating })
      .from(attractions)
      .where(
        or(
          eq(attractions.externalAttractionId, product.productCode),
          eq(attractions.slug, attractionSlug),
          and(
            eq(attractions.name, product.title.trim()),
            eq(attractions.city, target.city)
          )
        )
      )
      .limit(1)
      .then((rows) => rows[0]);

    if (attraction) {
      await db
        .update(attractions)
        .set({
          externalAttractionId: product.productCode,
          rating: ratingValue ?? attraction.rating,
          ticketRequirements,
          updatedAt: now,
        })
        .where(eq(attractions.id, attraction.id));
    } else {
      const [inserted] = await db
        .insert(attractions)
        .values({
          name: product.title.trim(),
          slug: attractionSlug,
          attractionType: inferAttractionType(
            product.title,
            target.attractionType ||
              target.categorySlug ||
              target.defaultCategory
          ),
          city: target.city,
          country: target.country,
          rating: ratingValue,
          ticketRequirements,
          externalAttractionId: product.productCode,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: attractions.id, rating: attractions.rating });
      attraction = inserted;
    }

    if (!attraction) continue;

    let offer = await db
      .select({ id: offers.id })
      .from(offers)
      .where(
        or(
          eq(offers.externalOfferId, externalOfferId),
          eq(offers.slug, offerSlug)
        )
      )
      .limit(1)
      .then((rows) => rows[0]);

    if (offer) {
      await db
        .update(offers)
        .set({
          title: product.title.trim(),
          destinationUrl,
          isActive: true,
          isVerified: true,
          lastVerifiedAt: now,
          updatedAt: now,
        })
        .where(eq(offers.id, offer.id));
    } else {
      const [insertedOffer] = await db
        .insert(offers)
        .values({
          title: product.title.trim(),
          slug: offerSlug,
          description: dealSummary,
          destinationUrl,
          brandId: viatorBrand.id,
          sourceNetwork: 'viator',
          externalOfferId,
          isVerified: true,
          isActive: true,
          firstSeenAt: now,
          lastVerifiedAt: now,
        })
        .returning({ id: offers.id });
      offer = insertedOffer;
    }

    if (!offer) continue;
    syncedOffers += 1;

    const existingDeal = await db
      .select({ id: attractionPartnerDeals.id })
      .from(attractionPartnerDeals)
      .where(
        and(
          eq(attractionPartnerDeals.attractionId, attraction.id),
          eq(attractionPartnerDeals.brandId, viatorBrand.id)
        )
      )
      .limit(1)
      .then((rows) => rows[0]);

    const formattedOriginal =
      beforeDiscount > fromPrice ? beforeDiscount.toFixed(2) : null;

    if (existingDeal) {
      await db
        .update(attractionPartnerDeals)
        .set({
          offerId: offer.id,
          dealPrice: fromPrice.toFixed(2),
          originalPrice: formattedOriginal,
          currency: returnedCurrency,
          dealSummary,
          isActive: true,
          updatedAt: now,
        })
        .where(eq(attractionPartnerDeals.id, existingDeal.id));
    } else {
      await db.insert(attractionPartnerDeals).values({
        attractionId: attraction.id,
        brandId: viatorBrand.id,
        offerId: offer.id,
        ticketTierName: 'Standard Admission / Experience Pass',
        dealPrice: fromPrice.toFixed(2),
        originalPrice: formattedOriginal,
        currency: returnedCurrency,
        dealSummary,
        isActive: true,
      });
    }

    updatedDeals += 1;
  }

  return {
    syncedOffers,
    updatedDeals,
    synced: syncedOffers,
    created: syncedOffers,
    updated: updatedDeals,
    fetched: products.length,
  };
}

export async function syncViatorDeals(): Promise<{
  syncedOffers: number;
  updatedDeals: number;
}> {
  let syncedOffers = 0;
  let updatedDeals = 0;

  for (const target of DEFAULT_VIATOR_TARGETS) {
    const res = await pullSyncViatorDestination(target);
    syncedOffers += res.syncedOffers;
    updatedDeals += res.updatedDeals;
  }

  return { syncedOffers, updatedDeals };
}

export const pullSyncViatorDeals = syncViatorDeals;