import attractionsJson from '@/data/attractions.json';
import stateAttractionsJson from '@/data/state-attractions.json';
import partnerDealsJson from '@/data/attraction-partner-deals.json';
import offersJson from '@/data/offers.json';
import bankOffersJson from '@/data/card-bank-offers.json';
import brandsJson from '@/data/brands.json';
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
  address?: string | null;
  opening_hours?: unknown;
  closures?: unknown;
  public_transport?: unknown;
  ratings?: unknown;
  about_details?: unknown;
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
  expires_at?: string | null;
}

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

const INDIA_ONLY_OTA_SLUGS = [
  'yatra',
  'makemytrip',
  'mmt',
  'goibibo',
  'cleartrip',
  'easemytrip',
];

function asArray<T>(raw: unknown): T[] {
  return Array.isArray(raw) ? (raw as T[]) : [];
}

const STATIC_ATTRACTIONS = asArray<AttractionRow>(attractionsJson);
const STATIC_STATE_ATTRACTIONS = asArray<StateAttractionDbRow>(stateAttractionsJson);
const STATIC_DEALS = asArray<PartnerDealRow>(partnerDealsJson);
const STATIC_OFFERS = asArray<OfferRow>(offersJson);
const STATIC_BANK_OFFERS = asArray<BankOfferRow>(bankOffersJson);
const STATIC_BRANDS = asArray<BrandRow>(brandsJson);

function isTravelOtaBrand(slug: string, name: string): boolean {
  const blob = `${slug} ${name}`.toLowerCase();
  return TRAVEL_OTA_HINTS.some((hint) => blob.includes(hint));
}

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

function isNotExpired(expiresAt: unknown, nowMs: number): boolean {
  if (!expiresAt) return true;
  const ts = Date.parse(String(expiresAt));
  return Number.isNaN(ts) ? true : ts > nowMs;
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

function buildComparisonPayload(): LiveComparisonPayload {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const activeAttractions = STATIC_ATTRACTIONS;
  const activeDeals = STATIC_DEALS;
  const activeBrands = STATIC_BRANDS;
  const activeOffers = STATIC_OFFERS.filter((o) =>
    isNotExpired(o.expires_at, nowMs)
  );
  const activeBankOffers = STATIC_BANK_OFFERS.filter((bo) =>
    isNotExpired(bo.expires_at, nowMs)
  );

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
    if (!brand || !isTravelOtaBrand(brand.slug, brand.name)) continue;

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
      if (mergedDeals.some((d) => d.partnerSlug === bo.partnerSlug)) continue;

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

  const seenSlugs = new Set(items.map((item) => item.slug));
  for (const row of STATIC_STATE_ATTRACTIONS) {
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
          partnerSlug: hasAffiliate ? 'india-state-tourism' : 'official-site',
          ticketTierName: 'Standard Entry',
          isViatorBenchmark: false,
          isManualOverride: false,
          dealPrice: null,
          originalPrice: null,
          currency: 'INR',
          couponCode: cleanCoupon,
          dealSummary:
            row.short_summary || `Official booking & info for ${row.name}`,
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

  return {
    items,
    featuredBankOffers,
    lastSyncedAt:
      maxUpdatedMs > 0 ? new Date(maxUpdatedMs).toISOString() : nowIso,
    activeOfferCount: activeOffers.length,
  };
}

export async function getLiveComparisonData(): Promise<LiveComparisonPayload> {
  return buildComparisonPayload();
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

export async function getAttractionBySlug(
  slug: string
): Promise<AttractionDetailItem | null> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const attr = STATIC_ATTRACTIONS.find((r) => r.slug === cleanSlug);

  if (!attr) {
    const sRow = STATIC_STATE_ATTRACTIONS.find((r) => r.slug === cleanSlug);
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
            sRow.short_summary || `${sRow.name} in ${sRow.state_name}, India.`,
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
        tips: enriched.tips,
        trivia: enriched.trivia,
      },
    } as AttractionDetailItem;
  }

  const brandById = new Map(STATIC_BRANDS.map((b) => [b.id, b]));
  const activeOffers = STATIC_OFFERS.filter((o) =>
    isNotExpired(o.expires_at, nowMs)
  );
  const offerById = new Map(activeOffers.map((o) => [o.id, o]));
  const deals = STATIC_DEALS.filter((d) => d.attraction_id === attr.id);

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
  const matchingBankOffers: BankOfferItem[] = STATIC_BANK_OFFERS.filter((bo) =>
    isNotExpired(bo.expires_at, nowMs)
  )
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
  const aboutObj =
    rawAbout && typeof rawAbout === 'object'
      ? (rawAbout as Record<string, unknown>)
      : {};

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
    closures: parseStringArray(attr.closures),
    publicTransport: parseTransportList(attr.public_transport),
    platformRatings: parseRatingsList(attr.ratings, attr.rating),
    aboutDetails: {
      history:
        typeof aboutObj.history === 'string' && aboutObj.history.trim()
          ? aboutObj.history.trim()
          : undefined,
      locatedIn:
        typeof aboutObj.locatedIn === 'string' && aboutObj.locatedIn.trim()
          ? aboutObj.locatedIn.trim()
          : undefined,
      opened:
        typeof aboutObj.opened === 'string' && aboutObj.opened.trim()
          ? aboutObj.opened.trim()
          : undefined,
      area:
        typeof aboutObj.area === 'string' && aboutObj.area.trim()
          ? aboutObj.area.trim()
          : undefined,
      suggestedDuration:
        typeof aboutObj.suggestedDuration === 'string' &&
          aboutObj.suggestedDuration.trim()
          ? aboutObj.suggestedDuration.trim()
          : typeof aboutObj.suggested_duration === 'string' &&
            aboutObj.suggested_duration.trim()
            ? aboutObj.suggested_duration.trim()
            : undefined,
      whatToExpect:
        typeof aboutObj.whatToExpect === 'string' &&
          aboutObj.whatToExpect.trim()
          ? aboutObj.whatToExpect.trim()
          : typeof aboutObj.what_to_expect === 'string' &&
            aboutObj.what_to_expect.trim()
            ? aboutObj.what_to_expect.trim()
            : undefined,
      tips: parseStringArray(aboutObj.tips),
      trivia: parseStringArray(aboutObj.trivia),
      ratingSource:
        typeof aboutObj.ratingSource === 'string' &&
          aboutObj.ratingSource.trim()
          ? aboutObj.ratingSource.trim()
          : typeof aboutObj.rating_source === 'string' &&
            aboutObj.rating_source.trim()
            ? aboutObj.rating_source.trim()
            : 'Google',
    },
  };
}

export interface AttractionsPageQuery {
  page?: number;
  pageSize?: number;
  category?: string;
  destination?: string;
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

  const category = (query.category || 'all').trim().toLowerCase();
  const search = (query.search || '').trim().toLowerCase();
  const destination = (query.destination || 'all').trim();
  const sortBy = query.sortBy || 'views';

  const seenSlugs = new Set<string>();
  const combined: AttractionCardItem[] = [];
  const destMap = new Map<string, number>();
  const catCounts: Record<string, number> = {};
  let maxUpdatedMs = 0;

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
                : t.includes('pass') ||
                  t.includes('transport') ||
                  t.includes('rail')
                  ? 'pass_transport'
                  : 'landmark';
    catCounts[bucket] = (catCounts[bucket] || 0) + 1;
  };

  const baseRows = STATIC_ATTRACTIONS.filter((row) =>
    category && category !== 'all' && category !== 'landmark'
      ? String(row.attraction_type || '').toLowerCase().includes(category)
      : true
  );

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

  const statePart =
    destination && destination !== 'all'
      ? destination.split(',')[0].trim()
      : '';
  const stateRows = STATIC_STATE_ATTRACTIONS.filter((row) => {
    if (statePart) {
      if (/^[A-Z]{2}$/i.test(statePart)) {
        if (String(row.state_code || '').toUpperCase() !== statePart.toUpperCase())
          return false;
      } else if (statePart.toLowerCase() !== 'india') {
        if (
          !String(row.state_name || '')
            .toLowerCase()
            .includes(statePart.toLowerCase())
        )
          return false;
      }
    }
    if (category && category !== 'all') {
      if (
        !String(row.primary_category || '')
          .toLowerCase()
          .includes(category)
      )
        return false;
    }
    return true;
  });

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
      const hay =
        `${item.name} ${item.city} ${item.country} ${item.attractionType}`.toLowerCase();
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

  const brandById = new Map(STATIC_BRANDS.map((b) => [b.id, b]));
  const pageIds = new Set(pageItems.map((i) => i.id));
  const dealsById = new Map<string, PartnerDealItem[]>();
  const fallbackIso = new Date(maxUpdatedMs || Date.now()).toISOString();

  for (const d of STATIC_DEALS) {
    if (!pageIds.has(d.attraction_id)) continue;
    const brand = brandById.get(d.brand_id);
    const arr = dealsById.get(d.attraction_id) ?? [];
    arr.push({
      id: d.id,
      offerId: d.offer_id,
      partnerName: brand?.name || d.partner_type || 'Partner',
      partnerSlug: (brand?.slug || d.partner_type || 'partner').toLowerCase(),
      isViatorBenchmark: String(d.partner_type || '')
        .toLowerCase()
        .includes('viator'),
      isManualOverride:
        String(d.partner_type || '').toLowerCase() === 'manual',
      ticketTierName: d.ticket_tier_name,
      dealPrice:
        d.deal_price != null &&
          d.deal_price !== '' &&
          !Number.isNaN(Number(d.deal_price))
          ? Number(d.deal_price)
          : null,
      originalPrice:
        d.original_price != null ? Number(d.original_price) : null,
      currency: (d.currency || 'USD').toUpperCase(),
      couponCode: d.coupon_code ?? null,
      dealSummary: d.deal_summary ?? null,
      firstSeenAt: fallbackIso,
      expiresAt: null,
      clickCount: 0,
    });
    dealsById.set(d.attraction_id, arr);
  }

  for (const item of pageItems) {
    item.partnerDeals = dealsById.get(item.id) ?? [];
  }

  return {
    items: pageItems,
    totalCount,
    page,
    pageSize,
    destinations: Array.from(destMap.entries()).sort((a, b) => b[1] - a[1]),
    categoryCounts: catCounts,
    lastSyncedAt: fallbackIso,
  };
}