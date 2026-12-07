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

interface SupabaseRestConfig {
  url: string;
  key: string;
}

function resolveSupabaseRestConfig(): SupabaseRestConfig {
  const explicit =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  let url = '';
  if (explicit) {
    url = explicit.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  } else {
    const dbUrl = process.env.DATABASE_URL || '';
    const match = dbUrl.match(/postgres\.([a-z0-9]+)/i);
    if (match?.[1]) {
      url = `https://${match[1]}.supabase.co`;
    }
  }

  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';

  if (!url || !key) {
    throw new Error('Supabase URL or API key is missing in environment');
  }

  return { url, key };
}

async function sbRequest<T>(
  sb: SupabaseRestConfig,
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${sb.url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: sb.key,
      Authorization: `Bearer ${sb.key}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(
      `Supabase PostgREST ${init.method || 'GET'} ${path} failed (${res.status}): ${body.slice(0, 240)}`
    );
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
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

async function ensureViatorBrandAndDomain(
  sb: SupabaseRestConfig
): Promise<{ id: string }> {
  const existing = await sbRequest<Array<{ id: string }>>(
    sb,
    'brands?slug=eq.viator&select=id&limit=1'
  );

  if (existing?.[0]?.id) {
    return existing[0];
  }

  await sbRequest<null>(sb, 'allowed_domains?on_conflict=domain', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify([
      {
        domain: 'viator.com',
        partner_name: 'Viator',
        is_active: true,
      },
    ]),
  });

  const created = await sbRequest<Array<{ id: string }>>(
    sb,
    'brands?on_conflict=slug&select=id',
    {
      method: 'POST',
      headers: {
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify([
        {
          name: 'Viator',
          slug: 'viator',
          brand_type: 'merchant',
          domain: 'viator.com',
          is_active: true,
          updated_at: new Date().toISOString(),
        },
      ]),
    }
  );

  if (!created?.[0]?.id) {
    throw new Error('Failed to create or retrieve Viator brand record');
  }

  return created[0];
}

async function fetchViatorProductsForDestination(
  destId: string,
  apiKey: string,
  start = 1,
  count = 6
): Promise<{ products?: ViatorProduct[] }> {
  const res = await fetch('https://api.viator.com/partner/products/search', {
    method: 'POST',
    headers: {
      Accept: 'application/json;version=2.0',
      'Accept-Language': 'en-US',
      'Content-Type': 'application/json',
      'exp-api-key': apiKey,
    },
    body: JSON.stringify({
      filtering: { destination: String(destId) },
      sorting: { sort: 'TRAVELER_RATING', order: 'DESCENDING' },
      pagination: { start, count },
      currency: 'USD',
    }),
    cache: 'no-store',
  });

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
  skipReasons: { noPrice: number; noAttraction: number; noOffer: number };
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
      skipReasons: { noPrice: 0, noAttraction: 0, noOffer: 0 },
    };
  }

  const sb = resolveSupabaseRestConfig();
  const viatorBrand = await ensureViatorBrandAndDomain(sb);

  const pageOffset =
    typeof options === 'number'
      ? Math.max(1, options)
      : Math.max(1, options?.pageOffset ?? options?.page ?? 1);
  const count =
    typeof options === 'object' && options?.limit
      ? options.limit
      : target.count ?? target.limit ?? 5;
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

  const nowIso = new Date().toISOString();
  let syncedOffers = 0;
  let updatedDeals = 0;
  const skipReasons = { noPrice: 0, noAttraction: 0, noOffer: 0 };

  for (const product of products) {
    if (!product.productCode || !product.title) continue;

    const fromPrice = Number(
      product.pricing?.extraChargesSummary?.fromPrice ??
        product.pricing?.summary?.fromPrice ??
        0
    );
    if (!Number.isFinite(fromPrice) || fromPrice <= 0) {
      skipReasons.noPrice += 1;
      continue;
    }

    const beforeDiscount = Number(
      product.pricing?.extraChargesSummary?.fromPriceBeforeDiscount ??
        product.pricing?.summary?.fromPriceBeforeDiscount ??
        0
    );

    const hasFreeCancellation = Boolean(
      product.flags?.includes('FREE_CANCELLATION')
    );

    const returnedCurrency = (product.pricing?.currency || 'USD').toUpperCase();
    const isGroupPriced =
      product.pricing?.type === 'UNIT' ||
      Boolean(product.pricing?.summary?.fromPriceBeforeDiscount);

    const dealSummary = [
      'Instant mobile voucher',
      hasFreeCancellation ? 'Free cancellation' : null,
      isGroupPriced ? 'From price \u2022 Varies by group size' : null,
    ]
      .filter(Boolean)
      .join(' \u2022 ');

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

    const attractionRows = await sbRequest<Array<{ id: string }>>(
      sb,
      'attractions?on_conflict=slug&select=id',
      {
        method: 'POST',
        headers: {
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify([
          {
            name: product.title.trim(),
            slug: attractionSlug,
            attraction_type: inferAttractionType(
              product.title,
              target.attractionType ||
                target.categorySlug ||
                target.defaultCategory
            ),
            city: target.city,
            country: target.country,
            ...(ratingValue ? { rating: ratingValue } : {}),
            ticket_requirements: ticketRequirements,
            external_attraction_id: product.productCode,
            is_active: true,
            updated_at: nowIso,
          },
        ]),
      }
    );

    const attraction = attractionRows?.[0];
    if (!attraction?.id) {
      skipReasons.noAttraction += 1;
      continue;
    }

    const offerRows = await sbRequest<Array<{ id: string }>>(
      sb,
      'offers?on_conflict=slug&select=id',
      {
        method: 'POST',
        headers: {
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify([
          {
            title: product.title.trim(),
            slug: offerSlug,
            description: dealSummary,
            destination_url: destinationUrl,
            brand_id: viatorBrand.id,
            source_network: 'viator',
            external_offer_id: externalOfferId,
            is_verified: true,
            is_active: true,
            last_verified_at: nowIso,
            updated_at: nowIso,
          },
        ]),
      }
    );

    const offer = offerRows?.[0];
    if (!offer?.id) {
      skipReasons.noOffer += 1;
      continue;
    }
    syncedOffers += 1;

    const existingDeals = await sbRequest<Array<{ id: string }>>(
      sb,
      `attraction_partner_deals?attraction_id=eq.${encodeURIComponent(String(attraction.id))}&brand_id=eq.${encodeURIComponent(String(viatorBrand.id))}&select=id&limit=1`
    );

    const formattedOriginal =
      beforeDiscount > fromPrice ? beforeDiscount.toFixed(2) : null;

    if (existingDeals?.[0]?.id) {
      await sbRequest<null>(
        sb,
        `attraction_partner_deals?id=eq.${encodeURIComponent(String(existingDeals[0].id))}`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({
            offer_id: offer.id,
            deal_price: fromPrice.toFixed(2),
            original_price: formattedOriginal,
            currency: returnedCurrency,
            deal_summary: dealSummary,
            is_active: true,
            updated_at: nowIso,
          }),
        }
      );
    } else {
      await sbRequest<null>(sb, 'attraction_partner_deals', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify([
          {
            attraction_id: attraction.id,
            brand_id: viatorBrand.id,
            offer_id: offer.id,
            ticket_tier_name: 'Standard Admission / Experience Pass',
            deal_price: fromPrice.toFixed(2),
            original_price: formattedOriginal,
            currency: returnedCurrency,
            deal_summary: dealSummary,
            is_active: true,
          },
        ]),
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
    skipReasons,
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