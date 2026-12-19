import { unstable_cache } from 'next/cache';
import { buildStateAttractionEnrichment } from '@/lib/state-attraction-enricher';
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
  description: string | null;
  rating: string | number | null;
  ticket_requirements: unknown;
  image_url?: string | null;
  updated_at?: string | null;
}

interface PartnerDealRow {
  id: string;
  attraction_id: string;
  brand_id: string;
  offer_id: string;
  partner_type?: string | null;
  ticket_tier_name: string;
  deal_price: string | number | null;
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
  brand_id?: string | null;
  title?: string | null;
  coupon_code: string | null;
  description: string | null;
  first_seen_at: string | null;
  last_verified_at: string | null;
  expires_at: string | null;
  click_count: number | null;
}

interface BankOfferRow {
  id: string;
  partner_brand_id: string | null;
  bank_or_network: string;
  offer_headline: string;
  promo_code: string | null;
  min_spend_note: string | null;
  first_seen_at: string | null;
}

const TRAVEL_OTA_HINTS = [
  'klook',
  'kkday',
  'viator',
  'makemytrip',
  'mmt',
  'yatra',
  'booking',
  'agoda',
  'goibibo',
  'cleartrip',
  'trip',
  'expedia',
  'headout',
  'getyourguide',
  'tiqets',
  'easemytrip',
];

const KLOOK_EXCLUSION_KEYWORDS = [
  'universal studios',
  'disneyland',
  'disneysea',
  'jr pass',
  'swiss travel pass',
  'teamlab',
];

function isTravelOtaBrand(slug: string, name: string): boolean {
  const blob = `${slug} ${name}`.toLowerCase();
  return TRAVEL_OTA_HINTS.some((hint) => blob.includes(hint));
}

const INDIA_ONLY_OTA_SLUGS = [
  'yatra',
  'makemytrip',
  'mmt',
  'goibibo',
  'cleartrip',
  'easemytrip',
];

function isAttractionEligibleForOffer(
  attractionName: string,
  partnerSlug: string,
  offerTitle: string,
  attractionCountry = ''
): boolean {
  const attrLower = attractionName.toLowerCase();
  const slugLower = partnerSlug.toLowerCase();
  const titleLower = offerTitle.toLowerCase();
  const countryLower = attractionCountry.trim().toLowerCase();

  if (
    INDIA_ONLY_OTA_SLUGS.some((ota) => slugLower.includes(ota)) &&
    countryLower !== 'india'
  ) {
    return false;
  }

  if (
    /\b(flight|flights|domestic flight|international flight|airfare|bus ticket|train ticket|cab)\b/i.test(
      titleLower
    ) &&
    !/\b(activity|activities|attraction|tour|pass|sightseeing|all|sitewide|travel|holiday)\b/i.test(
      titleLower
    )
  ) {
    return false;
  }

  if (slugLower.includes('klook')) {
    if (KLOOK_EXCLUSION_KEYWORDS.some((kw) => attrLower.includes(kw))) {
      return false;
    }
  }

  return true;
}

function resolveSupabaseConfig(): { url: string; key: string } {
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

async function fetchRest<T>(
  url: string,
  key: string,
  pathWithQuery: string
): Promise<T[]> {
  const res = await fetch(`${url}/rest/v1/${pathWithQuery}`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Range: '0-999',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`PostgREST ${pathWithQuery} failed (${res.status}): ${body}`);
  }

  const data = await res.json();
  return Array.isArray(data) ? (data as T[]) : [];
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
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function stripBrandId<T extends { brandId?: unknown }>(
  item: T
): Omit<T, 'brandId'> {
  const copy = { ...item };
  delete copy.brandId;
  return copy as Omit<T, 'brandId'>;
}

function normalizeAttractionImageUrl(raw?: string | null): string | null {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return null;
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return null;
}

const getLiveComparisonDataCached = unstable_cache(
  async (): Promise<LiveComparisonPayload> => {
    const now = new Date();
    const nowIso = now.toISOString();
    // Bucket expiry check to the hour so unstable_cache keys stay stable
    const bucketIso = new Date(
      Math.floor(now.getTime() / 3_600_000) * 3_600_000
    ).toISOString();
    const encodedNow = encodeURIComponent(bucketIso);
    const { url, key } = resolveSupabaseConfig();

    const [
      activeAttractions,
      activeDeals,
      activeBrands,
      activeOffers,
      activeBankOffers,
    ] = await Promise.all([
      fetchRest<AttractionRow>(
        url,
        key,
        'attractions?is_active=eq.true&select=id,name,slug,attraction_type,city,country,description,rating,ticket_requirements,image_url,updated_at&order=rating.desc.nullslast,updated_at.desc'
      ),
      fetchRest<PartnerDealRow>(
        url,
        key,
        'attraction_partner_deals?is_active=eq.true&select=id,attraction_id,brand_id,offer_id,partner_type,ticket_tier_name,deal_price,original_price,currency,coupon_code,deal_summary'
      ),
      fetchRest<BrandRow>(
        url,
        key,
        'brands?is_active=eq.true&select=id,name,slug'
      ),
      fetchRest<OfferRow>(
        url,
        key,
        `offers?is_active=eq.true&or=(expires_at.is.null,expires_at.gt.${encodedNow})&select=id,brand_id,title,coupon_code,description,first_seen_at,last_verified_at,expires_at,click_count`
      ).catch(() =>
        fetchRest<OfferRow>(
          url,
          key,
          `offers?is_active=eq.true&or=(expires_at.is.null,expires_at.gt.${encodedNow})&select=id,title,coupon_code,description,first_seen_at,last_verified_at,expires_at,click_count`
        )
      ),
      fetchRest<BankOfferRow>(
        url,
        key,
        `card_bank_offers?is_active=eq.true&or=(expires_at.is.null,expires_at.gt.${encodedNow})&select=id,partner_brand_id,bank_or_network,offer_headline,promo_code,min_spend_note,first_seen_at&order=first_seen_at.desc`
      ),
    ]);

    const brandById = new Map(activeBrands.map((b) => [b.id, b]));
    const offerById = new Map(activeOffers.map((o) => [o.id, o]));

    const globalOtaByBrandSlug = new Map<
      string,
      { offer: OfferRow; brand: BrandRow }
    >();
    const defaultOfferByBrandSlug = new Map<string, OfferRow>();

    for (const offer of activeOffers) {
      if (!offer.brand_id) continue;
      const brand = brandById.get(offer.brand_id);
      if (!brand) continue;
      if (!isTravelOtaBrand(brand.slug, brand.name)) continue;

      if (!defaultOfferByBrandSlug.has(brand.slug)) {
        defaultOfferByBrandSlug.set(brand.slug, offer);
      }

      if (
        offer.coupon_code &&
        offer.coupon_code.trim().length > 0 &&
        !globalOtaByBrandSlug.has(brand.slug) &&
        globalOtaByBrandSlug.size < 8
      ) {
        globalOtaByBrandSlug.set(brand.slug, { offer, brand });
      }
    }

    const globalOtaCouponOffers = Array.from(globalOtaByBrandSlug.values());

    const dealsByAttraction = new Map<string, PartnerDealItem[]>();
    for (const deal of activeDeals) {
      if (!deal.attraction_id || !deal.brand_id || !deal.offer_id) continue;
      const brand = brandById.get(deal.brand_id);
      const offer = offerById.get(deal.offer_id);
      if (!brand || !offer) continue;

      const partnerSlugLower = brand.slug.toLowerCase();
      const isViator = partnerSlugLower.includes('viator');
      const isManualOverride =
        !isViator &&
        (String(deal.partner_type || '').toLowerCase() === 'manual' ||
          String(deal.deal_summary || '').toLowerCase().includes('manual'));

      const list = dealsByAttraction.get(deal.attraction_id) ?? [];
      list.push({
        id: deal.id,
        offerId: offer.id,
        partnerName: brand.name,
        partnerSlug: brand.slug,
        isViatorBenchmark: isViator,
        isManualOverride,
        ticketTierName: deal.ticket_tier_name,
        dealPrice:
          deal.deal_price !== null &&
            deal.deal_price !== undefined &&
            deal.deal_price !== '' &&
            !Number.isNaN(Number(deal.deal_price))
            ? Number(deal.deal_price)
            : null,
        originalPrice:
          deal.original_price !== null && deal.original_price !== undefined
            ? Number(deal.original_price)
            : null,
        currency: (deal.currency || 'USD').toUpperCase(),
        couponCode: deal.coupon_code ?? offer.coupon_code ?? null,
        dealSummary:
          deal.deal_summary ?? offer.description ?? offer.title ?? null,
        firstSeenAt: toIsoOrNull(offer.first_seen_at) ?? nowIso,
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
        firstSeenAt: toIsoOrNull(bankOffer.first_seen_at) ?? nowIso,
      });
    }

    let maxUpdatedMs = 0;
    for (const attr of activeAttractions) {
      const ts = attr.updated_at ? Date.parse(attr.updated_at) : 0;
      if (Number.isFinite(ts) && ts > maxUpdatedMs) maxUpdatedMs = ts;
    }

    const items: AttractionCardItem[] = [];
    for (const attr of activeAttractions) {
      const baseDeals = dealsByAttraction.get(attr.id) ?? [];
      if (baseDeals.length === 0) continue;

      const mergedDeals: PartnerDealItem[] = [...baseDeals];
      const existingKeys = new Set(
        mergedDeals.map(
          (d) => `${d.partnerSlug}:${(d.couponCode || '').trim().toUpperCase()}`
        )
      );

      for (const { offer, brand } of globalOtaCouponOffers) {
        const code = (offer.coupon_code || '').trim().toUpperCase();
        if (!code) continue;
        const key = `${brand.slug}:${code}`;
        if (existingKeys.has(key)) continue;

        const offerLabel = `${offer.title || ''} ${offer.description || ''}`;
        if (
          !isAttractionEligibleForOffer(
            attr.name,
            brand.slug,
            offerLabel,
            attr.country
          )
        ) {
          continue;
        }

        existingKeys.add(key);
        mergedDeals.push({
          id: `g-${attr.slug}-${brand.slug}`,
          offerId: offer.id,
          partnerName: brand.name,
          partnerSlug: brand.slug,
          isViatorBenchmark: false,
          isManualOverride: false,
          ticketTierName: offer.title || `${brand.name} Promo`,
          dealPrice: null,
          originalPrice: null,
          currency: 'USD',
          couponCode: code,
          dealSummary: offer.description || offer.title || null,
          firstSeenAt: toIsoOrNull(offer.first_seen_at) ?? nowIso,
          lastVerifiedAt: toIsoOrNull(offer.last_verified_at),
          expiresAt: toIsoOrNull(offer.expires_at),
          clickCount: Number(offer.click_count ?? 0),
        });
      }

      for (const bo of allBankOffers.slice(0, 6)) {
        if (!bo.promoCode) continue;
        const hasPartnerDeal = mergedDeals.some(
          (d) => d.partnerSlug === bo.partnerSlug
        );
        if (hasPartnerDeal) continue;

        const fallbackOffer = defaultOfferByBrandSlug.get(bo.partnerSlug);
        if (!fallbackOffer) continue;
        if (
          !isAttractionEligibleForOffer(
            attr.name,
            bo.partnerSlug,
            bo.offerHeadline,
            attr.country
          )
        ) {
          continue;
        }

        mergedDeals.push({
          id: `b-${attr.slug}-${bo.partnerSlug}`,
          offerId: fallbackOffer.id,
          partnerName: bo.partnerName,
          partnerSlug: bo.partnerSlug,
          isViatorBenchmark: false,
          isManualOverride: false,
          ticketTierName: bo.offerHeadline,
          dealPrice: null,
          originalPrice: null,
          currency: 'USD',
          couponCode: null,
          dealSummary: bo.offerHeadline,
          firstSeenAt: bo.firstSeenAt,
          lastVerifiedAt: null,
          expiresAt: null,
          clickCount: Number(fallbackOffer.click_count ?? 0),
        });
      }

      const partnerSlugs = new Set(mergedDeals.map((d) => d.partnerSlug));
      const matchingBankOffers = allBankOffers
        .filter(
          (bo) =>
            partnerSlugs.has(bo.partnerSlug) &&
            isAttractionEligibleForOffer(
              attr.name,
              bo.partnerSlug,
              bo.offerHeadline,
              attr.country
            )
        )
        .slice(0, 4)
        .map((entry) => stripBrandId(entry));

      items.push({
        id: attr.id,
        name: attr.name,
        slug: attr.slug,
        attractionType: attr.attraction_type,
        city: attr.city,
        country: attr.country,
        description: attr.description ?? null,
        rating:
          attr.rating !== null && attr.rating !== undefined
            ? String(attr.rating)
            : null,
        ticketRequirements: parseStringArray(attr.ticket_requirements),
        imageUrl: normalizeAttractionImageUrl(attr.image_url),
        partnerDeals: mergedDeals,
        bankOffers: matchingBankOffers,
      });
    }

    const featuredBankOffers = allBankOffers
      .slice(0, 12)
      .map((entry) => stripBrandId(entry));

    interface StateAttractionDbRow {
      id: string;
      slug: string;
      name: string;
      state_code: string;
      state_name: string;
      region_type: string | null;
      primary_category: string | null;
      tags: string[] | null;
      short_summary: string | null;
      is_unesco: boolean | null;
      latitude: number | null;
      longitude: number | null;
      wikipedia_url: string | null;
      official_url: string | null;
      affiliate_url: string | null;
      coupon_code: string | null;
      rating: number | string | null;
      updated_at: string | null;
      image_url?: string | null;
    }

    const seenSlugs = new Set(items.map((item) => item.slug));
    try {
      const stateRows = await fetchRest<StateAttractionDbRow>(
        url,
        key,
        'state_attractions?is_active=eq.true&select=id,slug,name,state_code,state_name,region_type,primary_category,tags,short_summary,is_unesco,latitude,longitude,wikipedia_url,official_url,affiliate_url,coupon_code,rating,updated_at,image_url&order=is_featured.desc,sort_order.asc,name.asc&limit=1000'
      );

      for (const row of stateRows) {
        const ts = row.updated_at ? Date.parse(row.updated_at) : 0;
        if (Number.isFinite(ts) && ts > maxUpdatedMs) maxUpdatedMs = ts;

        if (!row.slug || seenSlugs.has(row.slug)) continue;
        seenSlugs.add(row.slug);

        const cleanCoupon =
          row.coupon_code && row.coupon_code.trim().length > 0
            ? row.coupon_code.trim()
            : null;

        const directBookingUrl =
          (row.affiliate_url && row.affiliate_url.trim()) ||
          (row.official_url && row.official_url.trim()) ||
          null;
        const hasAffiliate = Boolean(
          row.affiliate_url && row.affiliate_url.trim().length > 0
        );
        const partnerDeals: PartnerDealItem[] = directBookingUrl
          ? [
            {
              id: hasAffiliate ? `sa-deal-${row.id}` : `sa-off-${row.id}`,
              offerId: directBookingUrl,
              partnerName: hasAffiliate
                ? `${row.state_name} Travel`
                : 'Official Site',
              partnerSlug: hasAffiliate
                ? 'india-state-tourism'
                : 'official-site',
              ticketTierName: 'Standard Entry',
              isViatorBenchmark: false,
              isManualOverride: false,
              dealPrice: null,
              originalPrice: null,
              currency: 'INR',
              couponCode: cleanCoupon,
              dealSummary:
                row.short_summary ||
                `Official booking & info for ${row.name}`,
              firstSeenAt: row.updated_at || nowIso,
              expiresAt: null,
              clickCount: 0,
            },
          ]
          : [];

        const reqs: string[] = [
          `${row.state_name} (${row.state_code})`,
          ...(Array.isArray(row.tags) ? row.tags.slice(0, 2) : []),
        ];
        if (row.latitude != null && row.longitude != null) {
          reqs.push(
            `GPS: ${Number(row.latitude).toFixed(2)}, ${Number(row.longitude).toFixed(2)}`
          );
        }

        items.push({
          id: row.id,
          name: row.name,
          slug: row.slug,
          attractionType: row.primary_category || 'landmark',
          city: row.state_name,
          country: 'India',
          description:
            row.short_summary || `${row.name} in ${row.state_name}, India.`,
          rating: row.rating != null ? String(row.rating) : '4.5',
          ticketRequirements: Array.from(new Set(reqs)),
          partnerDeals,
          bankOffers: [],
          imageUrl: normalizeAttractionImageUrl(row.image_url),
        });
      }
    } catch {
      // Keep existing items if state_attractions is unavailable
    }

    const lastSyncedAt =
      maxUpdatedMs > 0 ? new Date(maxUpdatedMs).toISOString() : nowIso;

    return {
      items,
      featuredBankOffers,
      lastSyncedAt,
      activeOfferCount: activeOffers.length,
    };
  },
  ['attractions-live-comparison-v1'],
  { revalidate: 3600, tags: ['attractions', 'attractions-comparison'] }
);

export async function getLiveComparisonData(): Promise<LiveComparisonPayload> {
  return getLiveComparisonDataCached();
}

export interface PublicTransportStop {
  mode: string;
  stationOrStop: string;
  walkOrRideTime?: string;
}

export interface PlatformRatingItem {
  source: string;
  score: string;
  scale?: string;
  reviewsCount?: string;
}

export interface AttractionAboutDetails {
  history?: string;
  locatedIn?: string;
  opened?: string;
  area?: string;
  suggestedDuration?: string;
  whatToExpect?: string;
  tips: string[];
  trivia: string[];
  ratingSource?: string;
}

export interface AttractionDetailItem extends AttractionCardItem {
  aboutDetails: AttractionAboutDetails;
  address: string | null;
  openingHours: string[];
  closures: string[];
  publicTransport: PublicTransportStop[];
  platformRatings: PlatformRatingItem[];
}

interface ExtendedAttractionRow extends AttractionRow {
  address?: string | null;
  opening_hours?: unknown;
  closures?: unknown;
  public_transport?: unknown;
  ratings?: unknown;
  about_details?: unknown;
}

function parseTransportList(value: unknown): PublicTransportStop[] {
  const rawList = Array.isArray(value)
    ? value
    : typeof value === 'string' && value.startsWith('[')
      ? (() => {
        try {
          const p = JSON.parse(value);
          return Array.isArray(p) ? p : [];
        } catch {
          return [];
        }
      })()
      : [];

  return rawList.flatMap((entry): PublicTransportStop[] => {
    if (!entry || typeof entry !== 'object') return [];
    const obj = entry as Record<string, unknown>;
    const stationOrStop = String(
      obj.stationOrStop ?? obj.stop ?? obj.name ?? ''
    ).trim();
    if (!stationOrStop) return [];
    return [
      {
        mode: String(obj.mode ?? obj.type ?? 'Transit').trim(),
        stationOrStop,
        walkOrRideTime: obj.walkOrRideTime
          ? String(obj.walkOrRideTime).trim()
          : obj.duration
            ? String(obj.duration).trim()
            : undefined,
      },
    ];
  });
}

function parseRatingsList(
  value: unknown,
  fallbackRating: string | number | null
): PlatformRatingItem[] {
  const rawList = Array.isArray(value)
    ? value
    : typeof value === 'string' && value.startsWith('[')
      ? (() => {
        try {
          const p = JSON.parse(value);
          return Array.isArray(p) ? p : [];
        } catch {
          return [];
        }
      })()
      : [];

  const parsed: PlatformRatingItem[] = rawList.flatMap(
    (entry): PlatformRatingItem[] => {
      if (!entry || typeof entry !== 'object') return [];
      const obj = entry as Record<string, unknown>;
      const score = String(obj.score ?? obj.rating ?? '').trim();
      if (!score) return [];
      return [
        {
          source: String(obj.source ?? obj.platform ?? 'Rating').trim(),
          score,
          scale: obj.scale ? String(obj.scale).trim() : '5.0',
          reviewsCount: obj.reviewsCount
            ? String(obj.reviewsCount).trim()
            : obj.reviews_count
              ? String(obj.reviews_count).trim()
              : undefined,
        },
      ];
    }
  );

  if (parsed.length > 0) return parsed;
  if (
    fallbackRating !== null &&
    fallbackRating !== undefined &&
    String(fallbackRating).trim() !== ''
  ) {
    return [
      { source: 'Overall Rating', score: String(fallbackRating), scale: '5.0' },
    ];
  }
  return [];
}

const getAttractionBySlugCached = unstable_cache(
  async (cleanSlug: string): Promise<AttractionDetailItem | null> => {
    const { url, key } = resolveSupabaseConfig();
    const encodedSlug = encodeURIComponent(cleanSlug);
    const nowIso = new Date().toISOString();
    const bucketIso = new Date(
      Math.floor(Date.now() / 3_600_000) * 3_600_000
    ).toISOString();
    const encodedNow = encodeURIComponent(bucketIso);

    const extendedQuery = `attractions?is_active=eq.true&slug=eq.${encodedSlug}&select=id,name,slug,attraction_type,city,country,description,rating,ticket_requirements,image_url,address,opening_hours,closures,public_transport,ratings,about_details&limit=1`;
    const basicQuery = `attractions?is_active=eq.true&slug=eq.${encodedSlug}&select=id,name,slug,attraction_type,city,country,description,rating,ticket_requirements,image_url&limit=1`;

    const rows = await fetchRest<ExtendedAttractionRow>(
      url,
      key,
      extendedQuery
    ).catch(() => fetchRest<ExtendedAttractionRow>(url, key, basicQuery));

    const attr = rows[0];
    if (!attr) {
      try {
        interface StateDetailRow {
          id: string;
          slug: string;
          name: string;
          state_code: string;
          state_name: string;
          region_type: string | null;
          primary_category: string | null;
          tags: string[] | null;
          short_summary: string | null;
          is_unesco: boolean | null;
          latitude: number | null;
          longitude: number | null;
          wikipedia_url: string | null;
          official_url: string | null;
          affiliate_url: string | null;
          coupon_code: string | null;
          rating: number | string | null;
          updated_at: string | null;
          image_url?: string | null;
        }

        const stateRows = await fetchRest<StateDetailRow>(
          url,
          key,
          `state_attractions?is_active=eq.true&slug=eq.${encodedSlug}&select=id,slug,name,state_code,state_name,region_type,primary_category,tags,short_summary,is_unesco,latitude,longitude,wikipedia_url,official_url,affiliate_url,coupon_code,rating,updated_at,image_url&limit=1`
        );
        const sRow = stateRows[0];
        if (!sRow) return null;

        const externalUrl =
          (sRow.affiliate_url && sRow.affiliate_url.trim()) ||
          (sRow.official_url && sRow.official_url.trim()) ||
          null;

        const cleanCoupon =
          sRow.coupon_code && sRow.coupon_code.trim().length > 0
            ? sRow.coupon_code.trim()
            : null;

        const reqs: string[] = [
          `${sRow.state_name} (${sRow.state_code})`,
          ...(Array.isArray(sRow.tags) ? sRow.tags.slice(0, 3) : []),
        ];
        if (sRow.latitude != null && sRow.longitude != null) {
          reqs.push(
            `GPS: ${Number(sRow.latitude).toFixed(4)}, ${Number(sRow.longitude).toFixed(4)}`
          );
        }

        const fallbackDeals: PartnerDealItem[] = externalUrl
          ? [
            {
              id: `sa-ext-${sRow.id}`,
              offerId: externalUrl,
              partnerName: sRow.affiliate_url
                ? `${sRow.state_name} Travel`
                : 'Official Site',
              partnerSlug: 'india-state-tourism',
              isViatorBenchmark: false,
              isManualOverride: false,
              ticketTierName: sRow.is_unesco
                ? 'UNESCO World Heritage'
                : sRow.primary_category || 'Landmark Guide',
              dealPrice: null,
              originalPrice: null,
              currency: 'INR',
              couponCode: cleanCoupon,
              dealSummary:
                sRow.short_summary ||
                `${sRow.name} in ${sRow.state_name}, India.`,
              firstSeenAt: toIsoOrNull(sRow.updated_at) ?? nowIso,
              lastVerifiedAt: toIsoOrNull(sRow.updated_at),
              expiresAt: null,
              clickCount: 0,
            },
          ]
          : [];
        const enriched = buildStateAttractionEnrichment(sRow);
        return {
          id: sRow.id,
          name: sRow.name,
          slug: sRow.slug,
          attractionType: sRow.primary_category || 'landmark',
          city: sRow.state_name,
          country: 'India',
          description: enriched.description,
          rating: sRow.rating != null ? String(sRow.rating) : '4.5',
          ticketRequirements: Array.from(new Set(reqs)),
          imageUrl: normalizeAttractionImageUrl(sRow.image_url),
          partnerDeals: fallbackDeals,
          bankOffers: [],
          address: `${sRow.state_name}, India`,
          openingHours: [],
          closures: enriched.closures,
          publicTransport: enriched.publicTransport,
          platformRatings: [],
          aboutDetails: {
            ratingSource: 'Curated',
            suggestedDuration: enriched.suggestedDuration,
            whatToExpect: enriched.whatToExpect,
            history: enriched.history,
            highlights: sRow.is_unesco ? ['UNESCO World Heritage'] : [],
            tips: enriched.tips,
            trivia: enriched.trivia,
          },
        } as AttractionDetailItem;
      } catch {
        return null;
      }
    }

    const [deals, brands, offers, bankOffers] = await Promise.all([
      fetchRest<PartnerDealRow>(
        url,
        key,
        `attraction_partner_deals?is_active=eq.true&attraction_id=eq.${encodeURIComponent(attr.id)}&select=id,attraction_id,brand_id,offer_id,partner_type,ticket_tier_name,deal_price,original_price,currency,coupon_code,deal_summary`
      ),
      fetchRest<BrandRow>(
        url,
        key,
        'brands?is_active=eq.true&select=id,name,slug'
      ),
      fetchRest<OfferRow>(
        url,
        key,
        `offers?is_active=eq.true&or=(expires_at.is.null,expires_at.gt.${encodedNow})&select=id,brand_id,title,coupon_code,description,first_seen_at,last_verified_at,expires_at,click_count`
      ).catch(() =>
        fetchRest<OfferRow>(
          url,
          key,
          `offers?is_active=eq.true&or=(expires_at.is.null,expires_at.gt.${encodedNow})&select=id,title,coupon_code,description,first_seen_at,last_verified_at,expires_at,click_count`
        )
      ),
      fetchRest<BankOfferRow>(
        url,
        key,
        `card_bank_offers?is_active=eq.true&or=(expires_at.is.null,expires_at.gt.${encodedNow})&select=id,partner_brand_id,bank_or_network,offer_headline,promo_code,min_spend_note,first_seen_at&order=first_seen_at.desc`
      ),
    ]);

    const brandById = new Map(brands.map((b) => [b.id, b]));
    const offerById = new Map(offers.map((o) => [o.id, o]));

    const partnerDeals: PartnerDealItem[] = [];
    for (const deal of deals) {
      const brand = brandById.get(deal.brand_id);
      const offer = deal.offer_id ? offerById.get(deal.offer_id) : undefined;
      if (!brand) continue;
      if (deal.offer_id && offerById.size > 0 && !offer) continue;

      const isViator = brand.slug.toLowerCase().includes('viator');
      const isManualOverride =
        !isViator &&
        (String(deal.partner_type || '').toLowerCase() === 'manual' ||
          String(deal.deal_summary || '').toLowerCase().includes('manual'));

      partnerDeals.push({
        id: deal.id,
        offerId: offer?.id || deal.offer_id || deal.id,
        partnerName: brand.name,
        partnerSlug: brand.slug,
        isViatorBenchmark: isViator,
        isManualOverride,
        ticketTierName: deal.ticket_tier_name,
        dealPrice:
          deal.deal_price !== null &&
            deal.deal_price !== undefined &&
            deal.deal_price !== '' &&
            !Number.isNaN(Number(deal.deal_price))
            ? Number(deal.deal_price)
            : null,
        originalPrice:
          deal.original_price !== null && deal.original_price !== undefined
            ? Number(deal.original_price)
            : null,
        currency: (deal.currency || 'USD').toUpperCase(),
        couponCode: deal.coupon_code ?? offer?.coupon_code ?? null,
        dealSummary:
          deal.deal_summary ?? offer?.description ?? offer?.title ?? null,
        firstSeenAt: toIsoOrNull(offer?.first_seen_at) ?? nowIso,
        lastVerifiedAt: toIsoOrNull(offer?.last_verified_at),
        expiresAt: toIsoOrNull(offer?.expires_at),
        clickCount: Number(offer?.click_count ?? 0),
      });
    }

    const partnerSlugs = new Set(partnerDeals.map((d) => d.partnerSlug));
    const matchingBankOffers: BankOfferItem[] = bankOffers
      .flatMap((bo): BankOfferItem[] => {
        const brand = bo.partner_brand_id
          ? brandById.get(bo.partner_brand_id)
          : undefined;
        if (!brand) return [];
        if (
          partnerSlugs.size > 0 &&
          !partnerSlugs.has(brand.slug) &&
          !isTravelOtaBrand(brand.slug, brand.name)
        ) {
          return [];
        }
        return [
          {
            id: bo.id,
            partnerSlug: brand.slug,
            bankOrNetwork: bo.bank_or_network,
            offerHeadline: bo.offer_headline,
            promoCode: bo.promo_code ?? null,
            minSpendNote: bo.min_spend_note ?? null,
            firstSeenAt: toIsoOrNull(bo.first_seen_at) ?? nowIso,
          },
        ];
      })
      .slice(0, 6);

    const rawHours = attr.opening_hours;
    const openingHours = Array.isArray(rawHours)
      ? rawHours.map(String)
      : typeof rawHours === 'string' && rawHours.trim().length > 0
        ? rawHours.startsWith('[')
          ? parseStringArray(rawHours)
          : rawHours
            .split(/\r?\n|\s*\|\s*/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const closures = parseStringArray(attr.closures);

    return {
      id: attr.id,
      name: attr.name,
      slug: attr.slug,
      attractionType: attr.attraction_type,
      city: attr.city,
      country: attr.country,
      description: attr.description ?? null,
      rating:
        attr.rating !== null && attr.rating !== undefined
          ? String(attr.rating)
          : null,
      ticketRequirements: parseStringArray(attr.ticket_requirements),
      imageUrl: normalizeAttractionImageUrl(attr.image_url),
      partnerDeals,
      bankOffers: matchingBankOffers,
      address: attr.address ? String(attr.address) : null,
      openingHours,
      closures,
      publicTransport: parseTransportList(attr.public_transport),
      platformRatings: parseRatingsList(attr.ratings, attr.rating),
      aboutDetails: (() => {
        const rawAbout =
          typeof attr.about_details === 'string'
            ? (() => {
              try {
                return JSON.parse(attr.about_details);
              } catch {
                return null;
              }
            })()
            : attr.about_details;
        const obj =
          rawAbout && typeof rawAbout === 'object'
            ? (rawAbout as Record<string, unknown>)
            : {};
        return {
          history:
            typeof obj.history === 'string' && obj.history.trim()
              ? obj.history.trim()
              : undefined,
          locatedIn:
            typeof obj.locatedIn === 'string' && obj.locatedIn.trim()
              ? obj.locatedIn.trim()
              : undefined,
          opened:
            typeof obj.opened === 'string' && obj.opened.trim()
              ? obj.opened.trim()
              : undefined,
          area:
            typeof obj.area === 'string' && obj.area.trim()
              ? obj.area.trim()
              : undefined,
          suggestedDuration:
            typeof obj.suggestedDuration === 'string' &&
              obj.suggestedDuration.trim()
              ? obj.suggestedDuration.trim()
              : typeof obj.suggested_duration === 'string' &&
                obj.suggested_duration.trim()
                ? obj.suggested_duration.trim()
                : undefined,
          whatToExpect:
            typeof obj.whatToExpect === 'string' && obj.whatToExpect.trim()
              ? obj.whatToExpect.trim()
              : typeof obj.what_to_expect === 'string' &&
                obj.what_to_expect.trim()
                ? obj.what_to_expect.trim()
                : undefined,
          tips: parseStringArray(obj.tips),
          trivia: parseStringArray(obj.trivia),
          ratingSource:
            typeof obj.ratingSource === 'string' && obj.ratingSource.trim()
              ? obj.ratingSource.trim()
              : typeof obj.rating_source === 'string' &&
                obj.rating_source.trim()
                ? obj.rating_source.trim()
                : 'Google',
        };
      })(),
    };
  },
  ['attraction-detail-v1'],
  { revalidate: 3600, tags: ['attractions', 'attraction-detail'] }
);

export async function getAttractionBySlug(
  slug: string
): Promise<AttractionDetailItem | null> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;
  return getAttractionBySlugCached(cleanSlug);
}
export interface AttractionsPageQuery {
  page?: number;
  pageSize?: number;
  category?: string;
  destination?: string; // e.g. "India" or "State Name, India" or "GJ"
  search?: string;
  sortBy?: 'views' | 'bestPrice' | 'rating' | 'name';
}

export interface AttractionsPageResult {
  items: AttractionCardItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  destinations: Array<[string, number]>;
  categoryCounts: Record<string, number>;
  lastSyncedAt: string;
}

export async function getAttractionsPage(
  query: AttractionsPageQuery = {}
): Promise<AttractionsPageResult> {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(48, Math.max(12, Number(query.pageSize) || 24));
  const offset = (page - 1) * pageSize;
  const end = offset + pageSize - 1;

  const { url, key } = resolveSupabaseConfig();
  const category = (query.category || 'all').trim();
  const search = (query.search || '').trim().toLowerCase();
  const destination = (query.destination || 'all').trim();
  const sortBy = query.sortBy || 'views';

  // Fetch trimmed list columns for base attractions + deals scoped to visible IDs
  const orderClause =
    sortBy === 'rating'
      ? 'rating.desc.nullslast,updated_at.desc'
      : sortBy === 'name'
        ? 'name.asc'
        : 'rating.desc.nullslast,updated_at.desc';

  const baseSelect =
    'id,name,slug,attraction_type,city,country,rating,image_url,updated_at';
  const baseFilter =
    category && category !== 'all' && category !== 'landmark'
      ? `is_active=eq.true&attraction_type=ilike.*${encodeURIComponent(category)}*`
      : 'is_active=eq.true';

  const stateSelect =
    'id,slug,name,state_code,state_name,primary_category,is_unesco,rating,image_url,updated_at';
  const stateFilters: string[] = ['is_active=eq.true'];
  if (destination && destination !== 'all') {
    const statePart = destination.split(',')[0].trim();
    if (/^[A-Z]{2}$/i.test(statePart)) {
      stateFilters.push(`state_code=eq.${encodeURIComponent(statePart.toUpperCase())}`);
    } else if (statePart.toLowerCase() !== 'india') {
      stateFilters.push(`state_name=ilike.${encodeURIComponent(statePart)}`);
    }
  }
  if (category && category !== 'all') {
    stateFilters.push(`primary_category=ilike.*${encodeURIComponent(category)}*`);
  }

  const [baseRows, stateRows] = await Promise.all([
    fetchRest<AttractionRow>(
      url,
      key,
      `${'attractions'}?${baseFilter}&select=${baseSelect}&order=${orderClause}&limit=200`
    ).catch(() => []),
    fetchRest<{
      id: string;
      slug: string;
      name: string;
      state_code: string;
      state_name: string;
      primary_category: string | null;
      is_unesco: boolean | null;
      rating: number | string | null;
      image_url?: string | null;
      updated_at?: string | null;
    }>(
      url,
      key,
      `state_attractions?${stateFilters.join('&')}&select=${stateSelect}&order=is_featured.desc,sort_order.asc,name.asc`
    ).catch(() => []),
  ]);

  const seenSlugs = new Set<string>();
  const combined: AttractionCardItem[] = [];
  const destMap = new Map<string, number>();
  const catCounts: Record<string, number> = {};
  let maxUpdatedMs = 0;
  for (const item of combined) {
    const label = [item.city?.trim(), item.country?.trim()]
      .filter(Boolean)
      .join(', ');
    if (label) {
      destMap.set(label, (destMap.get(label) || 0) + 1);
    }
  }
  const destinations = Array.from(destMap.entries()).sort((a, b) => b[1] - a[1]);
  const bumpCat = (type: string) => {
    const t = (type || '').toLowerCase();
    const bucket =
      t.includes('theme') || t.includes('park')
        ? 'theme_park'
        : t.includes('museum') || t.includes('gallery')
          ? 'museum'
          : t.includes('nature') ||
            t.includes('mountain') ||
            t.includes('island') ||
            t.includes('beach')
            ? 'nature_mountain'
            : t.includes('tour') || t.includes('day')
              ? 'tour'
              : t.includes('show') || t.includes('cruise')
                ? 'show'
                : t.includes('pass') || t.includes('transport') || t.includes('rail')
                  ? 'pass_transport'
                  : 'landmark';
    catCounts[bucket] = (catCounts[bucket] || 0) + 1;
  };

  for (const row of baseRows) {
    if (!row.slug || seenSlugs.has(row.slug)) continue;
    seenSlugs.add(row.slug);
    const ts = row.updated_at ? Date.parse(row.updated_at) : 0;
    if (Number.isFinite(ts) && ts > maxUpdatedMs) maxUpdatedMs = ts;

    const destLabel = [row.city, row.country].filter(Boolean).join(', ');
    if (destLabel) destMap.set(destLabel, (destMap.get(destLabel) || 0) + 1);
    bumpCat(row.attraction_type);

    combined.push({
      id: row.id,
      name: row.name,
      slug: row.slug,
      attractionType: row.attraction_type,
      city: row.city,
      country: row.country,
      description: null,
      rating: row.rating != null ? String(row.rating) : null,
      ticketRequirements: [],
      imageUrl: normalizeAttractionImageUrl(row.image_url),
      partnerDeals: [],
      bankOffers: [],
    });
  }

  for (const row of stateRows) {
    if (!row.slug || seenSlugs.has(row.slug)) continue;
    seenSlugs.add(row.slug);
    const ts = row.updated_at ? Date.parse(row.updated_at) : 0;
    if (Number.isFinite(ts) && ts > maxUpdatedMs) maxUpdatedMs = ts;

    const destLabel = `${row.state_name}, India`;
    destMap.set(destLabel, (destMap.get(destLabel) || 0) + 1);
    const attrType = row.primary_category || 'landmark';
    bumpCat(attrType);

    combined.push({
      id: row.id,
      name: row.name,
      slug: row.slug,
      attractionType: attrType,
      city: row.state_name,
      country: 'India',
      description: null,
      rating: row.rating != null ? String(row.rating) : '4.5',
      ticketRequirements: row.is_unesco ? ['UNESCO World Heritage'] : [],
      imageUrl: normalizeAttractionImageUrl(row.image_url),
      partnerDeals: [],
      bankOffers: [],
    });
  }

  const filtered = combined.filter((item) => {
    if (destination && destination !== 'all') {
      const label = [item.city, item.country].filter(Boolean).join(', ');
      if (label !== destination) return false;
    }
    if (search) {
      const hay = `${item.name} ${item.city} ${item.country} ${item.attractionType}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  if (sortBy === 'rating') {
    filtered.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
  } else if (sortBy === 'name') {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  }

  const totalCount = filtered.length;
  const pageItems = filtered.slice(offset, end + 1);

  // Only fetch deals for the visible page's base attraction IDs
  const baseIds = pageItems
    .filter((i) => i.country !== 'India' || baseRows.some((r) => r.id === i.id))
    .map((i) => i.id);

  if (baseIds.length > 0) {
    const inList = baseIds.map((id) => encodeURIComponent(id)).join(',');
    const deals = await fetchRest<PartnerDealRow>(
      url,
      key,
      `attraction_partner_deals?is_active=eq.true&attraction_id=in.(${inList})&select=id,attraction_id,brand_id,offer_id,partner_type,ticket_tier_name,deal_price,original_price,currency,coupon_code`
    ).catch(() => []);

    const dealsById = new Map<string, PartnerDealItem[]>();
    for (const d of deals) {
      const arr = dealsById.get(d.attraction_id) ?? [];
      arr.push({
        id: d.id,
        offerId: d.offer_id,
        partnerName: d.partner_type || 'Partner',
        partnerSlug: (d.partner_type || 'partner').toLowerCase(),
        isViatorBenchmark: String(d.partner_type || '').toLowerCase().includes('viator'),
        isManualOverride: String(d.partner_type || '').toLowerCase() === 'manual',
        ticketTierName: d.ticket_tier_name,
        dealPrice:
          d.deal_price != null && d.deal_price !== '' && !Number.isNaN(Number(d.deal_price))
            ? Number(d.deal_price)
            : null,
        originalPrice: d.original_price != null ? Number(d.original_price) : null,
        currency: (d.currency || 'USD').toUpperCase(),
        couponCode: d.coupon_code ?? null,
        dealSummary: null,
        firstSeenAt: new Date(maxUpdatedMs || Date.now()).toISOString(),
        expiresAt: null,
        clickCount: 0,
      });
      dealsById.set(d.attraction_id, arr);
    }

    for (const item of pageItems) {
      item.partnerDeals = dealsById.get(item.id) ?? [];
    }
  }

  return {
    items: pageItems,
    totalCount,
    page,
    pageSize,
    destinations: Array.from(destMap.entries()).sort((a, b) => b[1] - a[1]),
    categoryCounts: catCounts,
    lastSyncedAt: maxUpdatedMs > 0 ? new Date(maxUpdatedMs).toISOString() : new Date().toISOString(),
  };
}