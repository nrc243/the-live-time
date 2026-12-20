import { unstable_cache } from 'next/cache';
import landingSnapshot from '@/data/landing-snapshot.json';
import type {
  CardComplimentaryDetail,
  CreditCardItem,
} from '@/lib/credit-card-types';

const CREDIT_CARD_COLUMNS = [
  'id',
  'name',
  'slug',
  'issuer_bank',
  'card_network',
  'card_category',
  'best_used_for',
  'short_description',
  'use_cases',
  'complimentary_benefits',
  'joining_fee',
  'annual_fee',
  'annual_fee_with_gst',
  'fee_waiver_spend',
  'fee_waiver_label',
  'is_lifetime_free',
  'forex_markup',
  'fee_offset_spend',
  'fee_offset_explanation',
  'reward_unit_name',
  'point_value_inr',
  'base_spend_unit',
  'base_points_per_unit',
  'base_earn_label',
  'accelerated_spend_unit',
  'accelerated_points_per_unit',
  'accelerated_earn_label',
  'fast_track_ways',
  'key_features',
  'complimentary_details',
  'redemption_options',
  'transfer_partners',
  'exclusions_notes',
  'rating',
  'image_url',
  'official_url',
  'affiliate_url',
  'click_count',
  'is_featured',
  'is_hero_featured',
  'hero_badge',
  'is_active',
  'sort_order',
  'last_verified_at',
  'created_at',
  'updated_at',
].join(',');

export function resolveCardsSupabaseConfig(): { url: string; key: string } {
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

function toStringArray(val: unknown): string[] {
  return Array.isArray(val) ? val.map(String).filter(Boolean) : [];
}

function toComplimentaryArray(val: unknown): CardComplimentaryDetail[] {
  if (!Array.isArray(val)) return [];
  const list: CardComplimentaryDetail[] = [];
  for (const item of val) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = String(rec.title || '').trim();
    if (!title) continue;
    list.push({
      type: String(rec.type || 'Benefit').trim(),
      title,
      details: String(rec.details || '').trim(),
    });
  }
  return list;
}

function toRedemptionArray(
  val: unknown
): Array<{ channel: string; valueLabel: string; notes: string }> {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const rec = item as Record<string, unknown>;
      return {
        channel: String(rec.channel || 'Reward Portal').trim(),
        valueLabel: String(rec.valueLabel || '').trim(),
        notes: String(rec.notes || '').trim(),
      };
    })
    .filter((x) => Boolean(x.channel));
}

function toTransferPartnersArray(
  val: unknown
): Array<{ program: string; type: string; ratio: string; notes: string }> {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const rec = item as Record<string, unknown>;
      return {
        program: String(rec.program || '').trim(),
        type: String(rec.type || 'Loyalty Programme').trim(),
        ratio: String(rec.ratio || '').trim(),
        notes: String(rec.notes || '').trim(),
      };
    })
    .filter((x) => Boolean(x.program));
}

function decodeHtmlEntities(val: string): string {
  return val
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&(apos|#039|#39);/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
}

function buildCardOneLiner(
  r: Record<string, unknown>,
  bestUsedFor: string,
  baseEarnLabel: string
): string {
  const explicit = decodeHtmlEntities(String(r.short_description || ''));
  if (explicit) return explicit;

  const slug = String(r.slug || '').toLowerCase();
  if (slug.includes('rbl-indianoil-xtra') || slug.includes('indianoil-xtra')) {
    return 'Up to 8.5% savings on IndianOil fuel + 1% surcharge waiver';
  }
  if (slug.includes('regalia-gold')) {
    return '5X SmartBuy travel rewards + 12 airport lounges/yr';
  }
  if (slug.includes('infinia')) {
    return '16.5%–33% SmartBuy travel return + unlimited lounges';
  }
  if (slug.includes('diners-black')) {
    return '10%–33% SmartBuy rewards + unlimited global lounges';
  }
  if (slug.includes('hsbc-live')) {
    return '10% cashback on dining, groceries & food delivery';
  }
  if (slug.includes('tiger')) {
    return '1:1 Air India transfers + 8 domestic & 2 intl lounges';
  }
  if (slug.includes('myzone')) {
    return 'Buy 1 Get 1 movie tickets + Swiggy & OTT perks';
  }
  if (slug.includes('scapia')) {
    return 'Zero forex markup + unlimited domestic lounges';
  }
  if (slug.includes('atlas')) {
    return '5 EDGE Miles/₹100 on travel + 1:2 airline/hotel transfers';
  }
  if (slug.includes('sbi-cashback')) {
    return '5% direct cashback on online spends across merchants';
  }
  if (slug.includes('airtel')) {
    return '25% off Airtel bills + 10% cashback on utilities & dining';
  }
  if (slug.includes('ixigo')) {
    return 'Zero forex markup + 10% off flights, hotels & buses';
  }

  const raw = decodeHtmlEntities(
    bestUsedFor || baseEarnLabel || String(r.card_category || '')
  );
  const firstClause = raw.split(/[.;|]/)[0]?.trim() || raw;
  if (firstClause.length <= 64) return firstClause;
  const commaPart = firstClause.split(',')[0]?.trim() || firstClause;
  return commaPart.length <= 64
    ? commaPart
    : commaPart.slice(0, 61).trimEnd() + '…';
}

export function mapCreditCardRow(r: Record<string, unknown>): CreditCardItem {
  return {
    id: String(r.id || ''),
    name: String(r.name || ''),
    slug: String(r.slug || ''),
    issuerBank: String(r.issuer_bank || ''),
    cardNetwork: String(r.card_network || 'Visa'),
    cardCategory: String(r.card_category || 'Travel & Miles'),
    bestUsedFor: decodeHtmlEntities(String(r.best_used_for || '')),
    shortDescription: buildCardOneLiner(
      r,
      String(r.best_used_for || ''),
      String(r.base_earn_label || '')
    ),
    useCases: toStringArray(r.use_cases),
    complimentaryBenefits: toStringArray(r.complimentary_benefits),
    joiningFee: Number(r.joining_fee || 0),
    annualFee: Number(r.annual_fee || 0),
    annualFeeWithGst: Number(r.annual_fee_with_gst || 0),
    feeWaiverSpend: Number(r.fee_waiver_spend || 0),
    feeWaiverLabel: String(r.fee_waiver_label || 'Lifetime Free'),
    isLifetimeFree: Boolean(r.is_lifetime_free),
    forexMarkup: String(r.forex_markup || '3.5% + GST'),
    feeOffsetSpend: Number(r.fee_offset_spend || 0),
    feeOffsetExplanation: String(r.fee_offset_explanation || ''),
    rewardUnitName: String(r.reward_unit_name || 'Reward Points'),
    pointValueInr: Number(r.point_value_inr || 0.5),
    baseSpendUnit: Math.max(1, Number(r.base_spend_unit || 150)),
    basePointsPerUnit: Math.max(0.01, Number(r.base_points_per_unit || 4)),
    baseEarnLabel: String(r.base_earn_label || ''),
    acceleratedSpendUnit: Math.max(1, Number(r.accelerated_spend_unit || 150)),
    acceleratedPointsPerUnit: Math.max(
      0.01,
      Number(r.accelerated_points_per_unit || 20)
    ),
    acceleratedEarnLabel: String(r.accelerated_earn_label || ''),
    fastTrackWays: toStringArray(r.fast_track_ways),
    keyFeatures: toStringArray(r.key_features),
    complimentaryDetails: toComplimentaryArray(r.complimentary_details),
    redemptionOptions: toRedemptionArray(r.redemption_options),
    transferPartners: toTransferPartnersArray(r.transfer_partners),
    exclusionsNotes: r.exclusions_notes ? String(r.exclusions_notes) : null,
    rating: Number(r.rating || 4.5),
    imageUrl: r.image_url ? String(r.image_url) : null,
    officialUrl: r.official_url ? String(r.official_url) : null,
    affiliateUrl: r.affiliate_url ? String(r.affiliate_url) : null,
    clickCount: Number(r.click_count || 0),
    isFeatured: Boolean(r.is_featured),
    isHeroFeatured: Boolean(r.is_hero_featured),
    heroBadge: r.hero_badge ? String(r.hero_badge) : null,
    isActive: r.is_active !== false,
    sortOrder: Number(r.sort_order || 0),
    lastVerifiedAt: String(
      r.last_verified_at || r.updated_at || new Date().toISOString()
    ),
    createdAt: String(r.created_at || new Date().toISOString()),
    updatedAt: String(r.updated_at || new Date().toISOString()),
  };
}

const memoryCache = new Map<string, { expiresAt: number; data: unknown }>();
const inFlight = new Map<string, Promise<unknown>>();
const TTL_MS = 15 * 60 * 1000;

function getSnapshotFallbackCards(): CreditCardItem[] {
  const raw = Array.isArray(landingSnapshot?.creditCards)
    ? (landingSnapshot.creditCards as Array<Record<string, unknown>>)
    : [];
  return raw.map((c) =>
    mapCreditCardRow({
      id: c.id,
      name: c.name,
      slug: c.slug,
      issuer_bank: c.issuerBank,
      card_network: c.cardNetwork,
      card_category: c.cardCategory,
      best_used_for: c.bestUsedFor,
      short_description: c.shortDescription,
      complimentary_benefits: c.complimentaryBenefits,
      annual_fee: c.annualFee,
      is_lifetime_free: c.isLifetimeFree,
      base_earn_label: c.baseEarnLabel,
      accelerated_earn_label: c.acceleratedEarnLabel,
      image_url: c.imageUrl,
      official_url: c.officialUrl,
      affiliate_url: c.affiliateUrl,
      is_featured: c.isFeatured,
      is_hero_featured: c.isHeroFeatured,
      hero_badge: c.heroBadge,
      sort_order: c.sortOrder,
      is_active: true,
    })
  );
}

async function cachedSupabaseJson<T>(
  url: string,
  headers: HeadersInit
): Promise<T> {
  const now = Date.now();
  const hit = memoryCache.get(url);
  if (hit && hit.expiresAt > now) {
    return hit.data as T;
  }

  const existing = inFlight.get(url);
  if (existing) {
    return existing as Promise<T>;
  }

  const task = (async () => {
    try {
      const res = await fetch(url, {
        headers,
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        throw new Error(`Supabase error ${res.status}`);
      }

      const data = (await res.json()) as T;
      memoryCache.set(url, { expiresAt: Date.now() + TTL_MS, data });
      return data;
    } catch (err) {
      if (hit) {
        return hit.data as T;
      }
      throw err;
    } finally {
      inFlight.delete(url);
    }
  })();

  inFlight.set(url, task);
  return task;
}

const getPublicCreditCardsCached = unstable_cache(
  async (): Promise<CreditCardItem[]> => {
    const { url, key } = resolveCardsSupabaseConfig();
    const endpoint = `${url}/rest/v1/credit_cards?is_active=eq.true&select=${CREDIT_CARD_COLUMNS}&order=is_featured.desc,sort_order.asc,name.asc`;
    const headers: HeadersInit = {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Range: '0-499',
    };

    const data =
      await cachedSupabaseJson<Array<Record<string, unknown>>>(
        endpoint,
        headers
      );
    return Array.isArray(data) ? data.map(mapCreditCardRow) : [];
  },
  ['credit-cards-public-list-v2'],
  { revalidate: 3600, tags: ['credit-cards'] }
);

export async function getPublicCreditCards(): Promise<CreditCardItem[]> {
  try {
    const cards = await getPublicCreditCardsCached();
    return cards.length > 0 ? cards : getSnapshotFallbackCards();
  } catch {
    return getSnapshotFallbackCards();
  }
}

export async function getCreditCardSearchIndex() {
  const cards = await getPublicCreditCards();
  return cards.map(({ id, slug, name, issuerBank, bestUsedFor }) => ({
    id,
    slug,
    name,
    issuerBank,
    bestUsedFor,
  }));
}

const getPublicCreditCardBySlugCached = unstable_cache(
  async (cleanSlug: string): Promise<CreditCardItem | null> => {
    const { url, key } = resolveCardsSupabaseConfig();
    const endpoint = `${url}/rest/v1/credit_cards?slug=eq.${encodeURIComponent(cleanSlug)}&is_active=eq.true&select=${CREDIT_CARD_COLUMNS}&limit=1`;
    const headers: HeadersInit = {
      apikey: key,
      Authorization: `Bearer ${key}`,
    };

    const rows =
      await cachedSupabaseJson<Array<Record<string, unknown>>>(
        endpoint,
        headers
      );
    return rows[0] ? mapCreditCardRow(rows[0]) : null;
  },
  ['credit-cards-by-slug-v2'],
  { revalidate: 3600, tags: ['credit-cards'] }
);

export async function getPublicCreditCardBySlug(
  slug: string
): Promise<CreditCardItem | null> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;

  try {
    const card = await getPublicCreditCardBySlugCached(cleanSlug);
    if (card) return card;
  } catch {
    // Fall through to local snapshot fallback on HTTP 402 or network timeout
  }

  return (
    getSnapshotFallbackCards().find((c) => c.slug === cleanSlug) ?? null
  );
}