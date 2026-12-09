import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import {
  attractions,
  attractionPartnerDeals,
  brands,
  offers,
} from '@/db/schema';
import { validateOutboundUrl } from '@/lib/security';

export interface TiqetsSyncOptions {
  city?: string;
  limit?: number;
}

export interface TiqetsSyncResult {
  syncedProducts: number;
  matchedAttractions: number;
  skipped?: boolean;
  reason?: string;
}

interface RawTiqetsProduct {
  id?: string | number;
  title?: string;
  name?: string;
  product_url?: string;
  url?: string;
  checkout_url?: string;
  price?: number | string;
  sale_price?: number | string;
  currency?: string;
  city_name?: string;
  city?: string;
  promo_code?: string;
  summary?: string;
  tagline?: string;
}

export async function pullSyncTiqetsProducts(
  options: TiqetsSyncOptions = {}
): Promise<TiqetsSyncResult> {
  const apiUrl = process.env.TIQETS_API_URL?.trim();
  const apiToken = process.env.TIQETS_API_TOKEN?.trim();

  if (!apiUrl || !apiToken) {
    return {
      syncedProducts: 0,
      matchedAttractions: 0,
      skipped: true,
      reason: 'TIQETS_API_URL or TIQETS_API_TOKEN not configured',
    };
  }

  const limit = Math.min(Math.max(options.limit ?? 25, 1), 100);
  const endpoint = new URL(apiUrl);
  endpoint.searchParams.set('limit', String(limit));
  if (options.city) {
    endpoint.searchParams.set('city', options.city);
  }

  const res = await fetch(endpoint.toString(), {
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'X-API-Key': apiToken,
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Tiqets API responded with HTTP ${res.status}`);
  }

  const payload = (await res.json()) as {
    products?: RawTiqetsProduct[];
    data?: RawTiqetsProduct[];
  };
  const products = Array.isArray(payload.products)
    ? payload.products
    : Array.isArray(payload.data)
      ? payload.data
      : [];

  if (products.length === 0) {
    return { syncedProducts: 0, matchedAttractions: 0 };
  }

  let [tiqetsBrand] = await db
    .select({ id: brands.id })
    .from(brands)
    .where(eq(brands.slug, 'tiqets'))
    .limit(1);

  if (!tiqetsBrand) {
    const [insertedBrand] = await db
      .insert(brands)
      .values({
        name: 'Tiqets',
        slug: 'tiqets',
        domain: 'tiqets.com',
        isActive: true,
      })
      .returning({ id: brands.id });
    tiqetsBrand = insertedBrand;
  }

  const activeAttractions = await db
    .select({
      id: attractions.id,
      name: attractions.name,
      city: attractions.city,
    })
    .from(attractions)
    .where(eq(attractions.isActive, true));

  const now = new Date();
  let syncedProducts = 0;
  let matchedAttractions = 0;

  for (const prod of products) {
    const title = (prod.title || prod.name || '').trim();
    const rawUrl = (
      prod.product_url ||
      prod.checkout_url ||
      prod.url ||
      ''
    ).trim();
    if (!title || !rawUrl) continue;

    const safeUrl = await validateOutboundUrl(rawUrl);
    if (!safeUrl) continue;

    const extId = `tiqets_${String(prod.id ?? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40))}`;
    const slug = extId.replace(/[^a-z0-9-]+/g, '-');
    const rawPrice = Number(prod.sale_price ?? prod.price ?? 0);
    const dealPriceStr =
      Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice.toFixed(2) : '0';
    const currency = (prod.currency || 'USD').trim().toUpperCase().slice(0, 3);
    const couponCode = prod.promo_code?.trim().toUpperCase() || null;
    const summary = (prod.summary || prod.tagline || title).trim();

    const existingOffer = await db.query.offers.findFirst({
      where: eq(offers.slug, slug),
    });

    let offerId: string;
    if (existingOffer) {
      offerId = existingOffer.id;
      await db
        .update(offers)
        .set({
          title,
          description: summary,
          couponCode,
          destinationUrl: safeUrl.toString(),
          sourceNetwork: 'tiqets',
          externalOfferId: extId,
          isVerified: true,
          isActive: true,
          lastVerifiedAt: now,
          updatedAt: now,
        })
        .where(eq(offers.id, existingOffer.id));
    } else {
      const [inserted] = await db
        .insert(offers)
        .values({
          title,
          slug,
          description: summary,
          couponCode,
          destinationUrl: safeUrl.toString(),
          brandId: tiqetsBrand.id,
          sourceNetwork: 'tiqets',
          externalOfferId: extId,
          isVerified: true,
          isActive: true,
          firstSeenAt: now,
          lastVerifiedAt: now,
        })
        .returning({ id: offers.id });
      offerId = inserted.id;
    }

    syncedProducts += 1;

    const prodCity = (prod.city_name || prod.city || '').trim().toLowerCase();
    const titleLower = title.toLowerCase();

    const matchedAttr = activeAttractions.find((attr) => {
      const attrLower = attr.name.toLowerCase();
      const cityMatch =
        !prodCity || attr.city.toLowerCase().includes(prodCity) || prodCity.includes(attr.city.toLowerCase());
      if (!cityMatch) return false;
      const tokens = attrLower
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 4 && !['with', 'from', 'ticket', 'tickets', 'pass', 'tour'].includes(w));
      if (tokens.length === 0) return titleLower.includes(attrLower);
      const hits = tokens.filter((tok) => titleLower.includes(tok)).length;
      return hits >= Math.min(2, tokens.length);
    });

    if (matchedAttr) {
      const existingDeal = await db.query.attractionPartnerDeals.findFirst({
        where: and(
          eq(attractionPartnerDeals.attractionId, matchedAttr.id),
          eq(attractionPartnerDeals.brandId, tiqetsBrand.id)
        ),
      });

      if (existingDeal) {
        await db
          .update(attractionPartnerDeals)
          .set({
            offerId,
            ticketTierName: title,
            dealPrice: dealPriceStr,
            currency,
            couponCode,
            dealSummary: summary,
            isActive: true,
            updatedAt: now,
          })
          .where(eq(attractionPartnerDeals.id, existingDeal.id));
      } else {
        await db.insert(attractionPartnerDeals).values({
          attractionId: matchedAttr.id,
          brandId: tiqetsBrand.id,
          offerId,
          ticketTierName: title,
          dealPrice: dealPriceStr,
          currency,
          couponCode,
          dealSummary: summary,
          isActive: true,
          updatedAt: now,
        });
      }
      matchedAttractions += 1;
    }
  }

  return { syncedProducts, matchedAttractions };
}