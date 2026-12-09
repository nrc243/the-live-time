import { resolveCardsSupabaseConfig } from '@/lib/data/credit-cards';

export interface FeedicoPullOptions {
  page?: number;
  limit?: number;
  updatedSinceUnix?: number;
  includeAllCategories?: boolean;
}

export interface FeedicoPullSummary {
  offersSynced: number;
  offersDeactivated: number;
  cardOffersSynced: number;
}

export interface FeedicoSyncOptions {
  endpoint?: 'coupons' | 'products' | 'both';
  limit?: number;
  maxPages?: number;
}

export interface FeedicoSyncSummary {
  ok: boolean;
  couponsFetched: number;
  couponsUpserted: number;
  productsFetched: number;
  productsUpserted: number;
  pagesProcessed: number;
  errors: string[];
}

interface BrandLookupRow {
  id: string;
  name: string;
  slug: string;
}

const TRAVEL_MERCHANT_MAP: Array<{
  keywords: string[];
  slug: string;
  name: string;
  domain: string;
}> = [
  { keywords: ['klook'], slug: 'klook', name: 'Klook', domain: 'klook.com' },
  { keywords: ['tiqets'], slug: 'tiqets', name: 'Tiqets', domain: 'tiqets.com' },
  { keywords: ['viator'], slug: 'viator', name: 'Viator', domain: 'viator.com' },
  { keywords: ['kkday'], slug: 'kkday', name: 'KKday', domain: 'kkday.com' },
  { keywords: ['getyourguide'], slug: 'getyourguide', name: 'GetYourGuide', domain: 'getyourguide.com' },
  { keywords: ['headout'], slug: 'headout', name: 'Headout', domain: 'headout.com' },
  { keywords: ['booking.com', 'booking'], slug: 'booking', name: 'Booking.com', domain: 'booking.com' },
  { keywords: ['agoda'], slug: 'agoda', name: 'Agoda', domain: 'agoda.com' },
  { keywords: ['makemytrip', 'mmt'], slug: 'makemytrip', name: 'MakeMyTrip', domain: 'makemytrip.com' },
  { keywords: ['yatra'], slug: 'yatra', name: 'Yatra', domain: 'yatra.com' },
  { keywords: ['goibibo'], slug: 'goibibo', name: 'Goibibo', domain: 'goibibo.com' },
  { keywords: ['cleartrip'], slug: 'cleartrip', name: 'Cleartrip', domain: 'cleartrip.com' },
  { keywords: ['easemytrip'], slug: 'easemytrip', name: 'EaseMyTrip', domain: 'easemytrip.com' },
  { keywords: ['trip.com'], slug: 'trip-com', name: 'Trip.com', domain: 'trip.com' },
  { keywords: ['expedia'], slug: 'expedia', name: 'Expedia', domain: 'expedia.com' },
];

function resolveFeedicoBaseUrl(): string {
  const raw = (process.env.FEEDICO_API_BASE_URL || '').trim();
  const base = (raw || 'https://partner.feedico.io').replace(/\/+$/, '');
  return base.replace(/\/api$/i, '');
}

function buildPartnerCatalogUrl(resource: 'coupons' | 'products'): string {
  return `${resolveFeedicoBaseUrl()}/api/catalog/${resource}`;
}

function getFeedicoKey(): string {
  const key = process.env.FEEDICO_API_KEY?.trim();
  if (!key) {
    throw new Error('FEEDICO_API_KEY is not configured in environment');
  }
  return key;
}

function toSlug(raw: string, fallbackPrefix: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 110);
  return clean || `${fallbackPrefix}-${Date.now()}`;
}

function safeHttps(raw: unknown): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:' || u.username || u.password) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function parseNumericPrice(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    if (!cleaned) return null;
    const num = Number(cleaned);
    return Number.isFinite(num) && num > 0 ? num : null;
  }
  return null;
}

function extractRecords(
  payload: unknown,
  keys: string[]
): Array<Record<string, unknown>> {
  if (Array.isArray(payload)) {
    return payload.filter((x): x is Record<string, unknown> =>
      Boolean(x && typeof x === 'object')
    );
  }
  if (!payload || typeof payload !== 'object') return [];
  const rec = payload as Record<string, unknown>;
  for (const k of keys) {
    if (Array.isArray(rec[k])) {
      return (rec[k] as unknown[]).filter((x): x is Record<string, unknown> =>
        Boolean(x && typeof x === 'object')
      );
    }
  }
  return [];
}

async function fetchFeedicoPage(
  apiKey: string,
  resource: 'coupons' | 'products',
  bodyPayload: Record<string, unknown>
): Promise<{ records: Array<Record<string, unknown>>; hasMore: boolean }> {
  const url = buildPartnerCatalogUrl(resource);
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(bodyPayload),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `Feedico ${resource} (${url}) failed (${res.status}): ${errText.slice(0, 240)}`
    );
  }

  const json = await res.json();
  const preferredKeys =
    resource === 'coupons'
      ? ['coupons', 'items', 'data', 'results']
      : ['products', 'items', 'data', 'results'];
  const records = extractRecords(json, preferredKeys);
  const recObj =
    json && typeof json === 'object' ? (json as Record<string, unknown>) : {};
  const meta =
    recObj.meta && typeof recObj.meta === 'object'
      ? (recObj.meta as Record<string, unknown>)
      : recObj.pagination && typeof recObj.pagination === 'object'
        ? (recObj.pagination as Record<string, unknown>)
        : null;

  const limit = Number(bodyPayload.limit ?? 10);
  const hasMore =
    Boolean(
      recObj.hasMore ?? recObj.has_more ?? meta?.hasMore ?? meta?.has_more
    ) || records.length >= limit;

  return { records, hasMore };
}

async function loadBrandMap(
  url: string,
  key: string
): Promise<Map<string, BrandLookupRow>> {
  const res = await fetch(
    `${url}/rest/v1/brands?is_active=eq.true&select=id,name,slug`,
    {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: 'no-store',
    }
  );
  const map = new Map<string, BrandLookupRow>();
  if (!res.ok) return map;
  const rows = (await res.json()) as BrandLookupRow[];
  for (const row of rows) {
    map.set(row.slug.toLowerCase(), row);
  }
  return map;
}

async function resolveTravelBrandId(
  sbUrl: string,
  sbKey: string,
  brandMap: Map<string, BrandLookupRow>,
  item: Record<string, unknown>
): Promise<string | null> {
  const merchantBlob = [
    item.merchantName,
    item.merchant,
    item.merchantDomain,
    item.domain,
    item.websiteUrl,
    item.store,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (!merchantBlob) return null;

  const matched = TRAVEL_MERCHANT_MAP.find((entry) =>
    entry.keywords.some((kw) => merchantBlob.includes(kw))
  );
  if (!matched) {
    return null;
  }

  const existing = brandMap.get(matched.slug);
  if (existing) {
    return existing.id;
  }

  const createRes = await fetch(`${sbUrl}/rest/v1/brands?on_conflict=slug`, {
    method: 'POST',
    headers: {
      apikey: sbKey,
      Authorization: `Bearer ${sbKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify([
      {
        name: matched.name,
        slug: matched.slug,
        domain: matched.domain,
        is_active: true,
      },
    ]),
  });

  if (!createRes.ok) return null;
  const created = (await createRes.json()) as BrandLookupRow[];
  if (created[0]) {
    brandMap.set(matched.slug, created[0]);
    return created[0].id;
  }
  return null;
}

function detectBankOrNetwork(text: string): string | null {
  const banks = [
    'HDFC Bank',
    'ICICI Bank',
    'SBI Card',
    'Axis Bank',
    'American Express',
    'IDFC FIRST',
    'AU Bank',
    'IndusInd',
    'Kotak',
    'HSBC',
    'Standard Chartered',
    'RBL Bank',
    'YES Bank',
    'RuPay',
    'Visa',
    'Mastercard',
  ];
  const lower = text.toLowerCase();
  for (const bank of banks) {
    if (lower.includes(bank.toLowerCase())) return bank;
  }
  return null;
}

async function upsertOfferFromFeedico(
  sbUrl: string,
  sbKey: string,
  brandMap: Map<string, BrandLookupRow>,
  item: Record<string, unknown>,
  includeAllCategories = false
): Promise<{ synced: boolean; deactivated: boolean; cardOfferSynced: boolean }> {
  const brandId = await resolveTravelBrandId(sbUrl, sbKey, brandMap, item);
  if (!brandId && !includeAllCategories) {
    return { synced: false, deactivated: false, cardOfferSynced: false };
  }

  const merchant = String(item.merchantName || item.merchant || '').trim();
  const rawTitle = String(
    item.title || item.name || item.offerTitle || 'Feedico Deal'
  ).trim();
  const displayTitle =
    merchant && !rawTitle.toLowerCase().includes(merchant.toLowerCase())
      ? `${merchant}: ${rawTitle}`
      : rawTitle;
  const code =
    String(item.code || item.couponCode || item.coupon_code || '')
      .trim()
      .toUpperCase() || null;
  const extId = String(
    item.id || item.goSlug || item.uuid || code || rawTitle
  ).trim();
  const slug = toSlug(`feedico-${extId}`, 'feedico-offer');
  const destUrl =
    safeHttps(item.goUrl) ||
    safeHttps(item.go_url) ||
    safeHttps(item.websiteUrl) ||
    safeHttps(item.url) ||
    'https://partner.feedico.io';

  const nowIso = new Date().toISOString();
  const expiresRaw = item.endsAt || item.expiresAt || item.expires_at || null;
  const parsedExpiry =
    expiresRaw && !Number.isNaN(new Date(String(expiresRaw)).getTime())
      ? new Date(String(expiresRaw))
      : null;
  const isExpired =
    parsedExpiry !== null && parsedExpiry.getTime() <= Date.now();
  const statusStr = String(item.status || '').toLowerCase();
  const isDeactivated =
    isExpired || statusStr === 'inactive' || statusStr === 'expired';

  const descriptionParts = [
    item.description ? String(item.description).trim() : '',
    item.terms ? `Terms: ${String(item.terms).trim()}` : '',
  ].filter(Boolean);

  const row: Record<string, unknown> = {
    title: displayTitle.slice(0, 240),
    slug,
    description: descriptionParts.length
      ? descriptionParts.join(' - ').slice(0, 1000)
      : null,
    coupon_code: code,
    destination_url: destUrl,
    source_network: 'feedico',
    external_offer_id: extId.slice(0, 180),
    is_verified: true,
    is_active: !isDeactivated,
    last_verified_at: nowIso,
    expires_at: parsedExpiry ? parsedExpiry.toISOString() : null,
    updated_at: nowIso,
  };
  if (brandId) {
    row.brand_id = brandId;
  }

  const res = await fetch(`${sbUrl}/rest/v1/offers?on_conflict=slug`, {
    method: 'POST',
    headers: {
      apikey: sbKey,
      Authorization: `Bearer ${sbKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify([row]),
  });

  let cardOfferSynced = false;
  const bank = detectBankOrNetwork(
    `${displayTitle} ${String(item.description || '')}`
  );
  if (res.ok && !isDeactivated && bank && brandId) {
    const cardRes = await fetch(`${sbUrl}/rest/v1/card_bank_offers`, {
      method: 'POST',
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify([
        {
          partner_brand_id: brandId,
          bank_or_network: bank,
          offer_headline: displayTitle.slice(0, 220),
          promo_code: code,
          min_spend_note: item.minOrder
            ? `Min order: ${String(item.minOrder)}`
            : null,
          is_active: true,
          first_seen_at: nowIso,
          expires_at: parsedExpiry ? parsedExpiry.toISOString() : null,
        },
      ]),
    });
    cardOfferSynced = cardRes.ok;
  }

  return {
    synced: res.ok && !isDeactivated,
    deactivated: res.ok && isDeactivated,
    cardOfferSynced,
  };
}

async function upsertProductPickFromFeedico(
  sbUrl: string,
  sbKey: string,
  item: Record<string, unknown>
): Promise<boolean> {
  const title = String(item.title || item.name || '').trim();
  if (!title) return false;

  const numericPrice = parseNumericPrice(
    item.price ?? item.salePrice ?? item.sale_price ?? item.amount
  );
  const currency = String(item.currency || 'INR').toUpperCase().slice(0, 8);
  const destUrl =
    safeHttps(item.goUrl) ||
    safeHttps(item.go_url) ||
    safeHttps(item.websiteUrl) ||
    safeHttps(item.url) ||
    'https://partner.feedico.io';
  const imgUrl =
    safeHttps(item.imageUrl) ||
    safeHttps(item.image_url) ||
    safeHttps(item.logoUrl) ||
    safeHttps(item.image) ||
    null;

  const nowIso = new Date().toISOString();
  const row: Record<string, unknown> = {
    title: title.slice(0, 240),
    category: String(item.category || 'General').slice(0, 80),
    merchant_name: String(
      item.merchantName || item.merchant || item.store || item.brand || 'Feedico'
    ).slice(0, 120),
    description: item.description ? String(item.description).slice(0, 1000) : null,
    badge_text: 'Feedico',
    price_label: numericPrice
      ? `${currency} ${numericPrice.toLocaleString('en-IN')}`
      : null,
    numeric_price: numericPrice,
    currency,
    image_url: imgUrl,
    destination_url: destUrl,
    is_active: true,
    updated_at: nowIso,
  };

  const res = await fetch(`${sbUrl}/rest/v1/affiliate_picks`, {
    method: 'POST',
    headers: {
      apikey: sbKey,
      Authorization: `Bearer ${sbKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify([row]),
  });

  return res.ok;
}

async function recordSyncCheckpoint(
  sbUrl: string,
  sbKey: string,
  provider: string,
  recordsCount: number
): Promise<void> {
  const unixNow = Math.floor(Date.now() / 1000);
  await fetch(`${sbUrl}/rest/v1/sync_checkpoints?on_conflict=provider`, {
    method: 'POST',
    headers: {
      apikey: sbKey,
      Authorization: `Bearer ${sbKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify([
      {
        provider,
        last_extract_unix: unixNow,
        last_records_count: recordsCount,
        updated_at: new Date().toISOString(),
      },
    ]),
  }).catch(() => {});
}

export async function purgeTestFeedicoOffers(): Promise<number> {
  const { url: sbUrl, key: sbKey } = resolveCardsSupabaseConfig();
  const res = await fetch(
    `${sbUrl}/rest/v1/offers?source_network=eq.feedico`,
    {
      method: 'DELETE',
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
        Prefer: 'return=representation',
      },
    }
  );
  if (!res.ok) return 0;
  const deleted = (await res.json()) as unknown[];
  return Array.isArray(deleted) ? deleted.length : 0;
}

export async function pullSyncFeedicoOffers(
  options: FeedicoPullOptions = {}
): Promise<FeedicoPullSummary> {
  const apiKey = getFeedicoKey();
  const { url: sbUrl, key: sbKey } = resolveCardsSupabaseConfig();

  const page = Math.max(1, Number(options.page ?? 1));
  const limit = Math.min(50, Math.max(1, Number(options.limit ?? 25)));
  const bodyPayload: Record<string, unknown> = { page, limit };
  if (options.updatedSinceUnix) {
    bodyPayload.updatedSince = options.updatedSinceUnix;
  }

  const { records } = await fetchFeedicoPage(
    apiKey,
    'coupons',
    bodyPayload
  );

  const brandMap = await loadBrandMap(sbUrl, sbKey);
  const summary: FeedicoPullSummary = {
    offersSynced: 0,
    offersDeactivated: 0,
    cardOffersSynced: 0,
  };

  for (const rec of records) {
    const res = await upsertOfferFromFeedico(
      sbUrl,
      sbKey,
      brandMap,
      rec,
      Boolean(options.includeAllCategories)
    );
    if (res.synced) summary.offersSynced += 1;
    if (res.deactivated) summary.offersDeactivated += 1;
    if (res.cardOfferSynced) summary.cardOffersSynced += 1;
  }

  return summary;
}

export async function syncFeedicoBatch(
  options: FeedicoSyncOptions = {}
): Promise<FeedicoSyncSummary> {
  const apiKey = getFeedicoKey();
  const { url: sbUrl, key: sbKey } = resolveCardsSupabaseConfig();

  const endpoint = options.endpoint ?? 'both';
  const limit = Math.min(50, Math.max(1, Number(options.limit ?? 25)));
  const maxPages = Math.min(20, Math.max(1, Number(options.maxPages ?? 3)));

  const summary: FeedicoSyncSummary = {
    ok: true,
    couponsFetched: 0,
    couponsUpserted: 0,
    productsFetched: 0,
    productsUpserted: 0,
    pagesProcessed: 0,
    errors: [],
  };

  const brandMap = await loadBrandMap(sbUrl, sbKey);

  if (endpoint === 'coupons' || endpoint === 'both') {
    for (let page = 1; page <= maxPages; page += 1) {
      try {
        const { records, hasMore } = await fetchFeedicoPage(
          apiKey,
          'coupons',
          { page, limit }
        );
        summary.pagesProcessed += 1;
        summary.couponsFetched += records.length;

        for (const rec of records) {
          const res = await upsertOfferFromFeedico(
            sbUrl,
            sbKey,
            brandMap,
            rec,
            false
          );
          if (res.synced) summary.couponsUpserted += 1;
        }

        if (!hasMore || records.length === 0) break;
      } catch (err) {
        summary.ok = false;
        summary.errors.push(err instanceof Error ? err.message : String(err));
        break;
      }
    }
  }

  if (endpoint === 'products' || endpoint === 'both') {
    for (let page = 1; page <= maxPages; page += 1) {
      try {
        const { records, hasMore } = await fetchFeedicoPage(
          apiKey,
          'products',
          { page, limit }
        );
        summary.pagesProcessed += 1;
        summary.productsFetched += records.length;

        for (const rec of records) {
          const ok = await upsertProductPickFromFeedico(sbUrl, sbKey, rec);
          if (ok) summary.productsUpserted += 1;
        }

        if (!hasMore || records.length === 0) break;
      } catch (err) {
        summary.ok = false;
        summary.errors.push(err instanceof Error ? err.message : String(err));
        break;
      }
    }
  }

  await recordSyncCheckpoint(
    sbUrl,
    sbKey,
    'feedico',
    summary.couponsUpserted + summary.productsUpserted
  );

  return summary;
}
