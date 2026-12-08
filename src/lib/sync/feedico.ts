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

async function resolveDefaultBrandId(
  url: string,
  key: string
): Promise<string | null> {
  const res = await fetch(
    `${url}/rest/v1/brands?is_active=eq.true&select=id,slug&limit=1`,
    {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: 'no-store',
    }
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{ id: string }>;
  return rows[0]?.id ?? null;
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
  defaultBrandId: string | null,
  item: Record<string, unknown>
): Promise<{ synced: boolean; deactivated: boolean; cardOfferSynced: boolean }> {
  const merchant = String(item.merchantName || item.merchant || '').trim();
  const rawTitle = String(
    item.title || item.name || item.offerTitle || 'Feedico Deal'
  ).trim();
  const displayTitle = merchant && !rawTitle.toLowerCase().includes(merchant.toLowerCase())
    ? `${merchant}: ${rawTitle}`
    : rawTitle;
  const code =
    String(item.code || item.couponCode || item.coupon_code || '')
      .trim()
      .toUpperCase() || null;
  const extId = String(item.id || item.goSlug || item.uuid || code || rawTitle).trim();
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
  const isExpired = parsedExpiry !== null && parsedExpiry.getTime() <= Date.now();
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
    description: descriptionParts.length ? descriptionParts.join(' • ').slice(0, 1000) : null,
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
  if (defaultBrandId) {
    row.brand_id = defaultBrandId;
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
  if (res.ok && !isDeactivated && bank && defaultBrandId) {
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
          partner_brand_id: defaultBrandId,
          bank_or_network: bank,
          offer_headline: displayTitle.slice(0, 220),
          promo_code: code,
          min_spend_note: item.minOrder ? `Min order: ${String(item.minOrder)}` : null,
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

export async function pullSyncFeedicoOffers(
  options: FeedicoPullOptions = {}
): Promise<FeedicoPullSummary> {
  const apiKey = getFeedicoKey();
  const { url: sbUrl, key: sbKey } = resolveCardsSupabaseConfig();

  const page = Math.max(1, Number(options.page ?? 1));
  const limit = Math.min(50, Math.max(1, Number(options.limit ?? 10)));
  const bodyPayload: Record<string, unknown> = { page, limit };
  if (options.updatedSinceUnix) {
    bodyPayload.updatedSince = options.updatedSinceUnix;
  }

  const { records } = await fetchFeedicoPage(
    apiKey,
    'coupons',
    bodyPayload
  );

  const defaultBrandId = await resolveDefaultBrandId(sbUrl, sbKey);
  const summary: FeedicoPullSummary = {
    offersSynced: 0,
    offersDeactivated: 0,
    cardOffersSynced: 0,
  };

  for (const rec of records) {
    const res = await upsertOfferFromFeedico(sbUrl, sbKey, defaultBrandId, rec);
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
  const limit = Math.min(50, Math.max(1, Number(options.limit ?? 10)));
  const maxPages = Math.min(20, Math.max(1, Number(options.maxPages ?? 1)));

  const summary: FeedicoSyncSummary = {
    ok: true,
    couponsFetched: 0,
    couponsUpserted: 0,
    productsFetched: 0,
    productsUpserted: 0,
    pagesProcessed: 0,
    errors: [],
  };

  const defaultBrandId = await resolveDefaultBrandId(sbUrl, sbKey);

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
            defaultBrandId,
            rec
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