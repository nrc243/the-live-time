import { sanitizePlainText, validateOutboundUrl } from '@/lib/security';

const DEFAULT_FEEDICO_URL = 'https://api.feedico.com/v1/offers';

export interface FeedicoSyncOptions {
  page?: number;
  limit?: number;
  updatedSinceUnix?: number;
  includeAllCategories?: boolean;
}

export interface FeedicoSyncSummary {
  fetched: number;
  matched: number;
  offersSynced: number;
  offersDeactivated: number;
  cardOffersSynced: number;
  skippedUnapprovedDomain: number;
}

interface RawFeedicoOffer {
  id?: string | number;
  offer_id?: string | number;
  merchant?: string;
  store?: string;
  brand?: string;
  merchant_domain?: string;
  domain?: string;
  title?: string;
  description?: string;
  terms?: string;
  code?: string | null;
  coupon_code?: string | null;
  url?: string;
  affiliate_url?: string;
  tracking_url?: string;
  deep_link?: string;
  status?: string;
  end_date?: string | null;
  expires_at?: string | null;
  category?: string;
  categories?: string | string[];
  goUrl?: string;
  go_url?: string;
}

interface SupabaseRestConfig {
  url: string;
  key: string;
}

const TRAVEL_KEYWORDS = [
  'klook',
  'thrillophilia',
  'headout',
  'tiqets',
  'viator',
  'getyourguide',
  'makemytrip',
  'easemytrip',
  'cleartrip',
  'goibibo',
  'yatra',
  'agoda',
  'booking.com',
  'ixigo',
  'bookmyshow',
  'attraction',
  'theme park',
  'museum',
  'sightseeing',
  'tour',
  'activity',
  'activities',
  'travel',
];

const PARTNER_ALIAS_MAP: Record<
  string,
  { slug: string; name: string; domain: string }
> = {
  klook: { slug: 'klook', name: 'Klook', domain: 'klook.com' },
  tiqets: { slug: 'tiqets', name: 'Tiqets', domain: 'tiqets.com' },
  viator: { slug: 'viator', name: 'Viator', domain: 'viator.com' },
  getyourguide: {
    slug: 'getyourguide',
    name: 'GetYourGuide',
    domain: 'getyourguide.com',
  },
  thrillophilia: {
    slug: 'thrillophilia',
    name: 'Thrillophilia',
    domain: 'thrillophilia.com',
  },
  headout: { slug: 'headout', name: 'Headout', domain: 'headout.com' },
  makemytrip: {
    slug: 'makemytrip',
    name: 'MakeMyTrip',
    domain: 'makemytrip.com',
  },
  easemytrip: {
    slug: 'easemytrip',
    name: 'EaseMyTrip',
    domain: 'easemytrip.com',
  },
  cleartrip: { slug: 'cleartrip', name: 'Cleartrip', domain: 'cleartrip.com' },
  goibibo: { slug: 'goibibo', name: 'Goibibo', domain: 'goibibo.com' },
  yatra: { slug: 'yatra', name: 'Yatra', domain: 'yatra.com' },
  bookmyshow: {
    slug: 'bookmyshow',
    name: 'BookMyShow',
    domain: 'bookmyshow.com',
  },
};

const BANK_PATTERNS: Array<{
  pattern: RegExp;
  label: string;
  cardType: 'credit' | 'debit' | 'credit_or_debit';
}> = [
  { pattern: /\bhdfc\b/i, label: 'HDFC Bank Cards', cardType: 'credit_or_debit' },
  { pattern: /\bicici\b/i, label: 'ICICI Bank Cards', cardType: 'credit_or_debit' },
  { pattern: /\bsbi\b/i, label: 'SBI Card', cardType: 'credit' },
  { pattern: /\baxis\b/i, label: 'Axis Bank Cards', cardType: 'credit_or_debit' },
  { pattern: /\b(amex|american express)\b/i, label: 'American Express Cards', cardType: 'credit' },
  { pattern: /\bidfc\b/i, label: 'IDFC FIRST Bank Cards', cardType: 'credit_or_debit' },
  { pattern: /\bau\s*(bank|small finance|ixigo)\b/i, label: 'AU Bank Cards', cardType: 'credit_or_debit' },
  { pattern: /\bindusind\b/i, label: 'IndusInd Bank Cards', cardType: 'credit_or_debit' },
  { pattern: /\brbl\b/i, label: 'RBL Bank Cards', cardType: 'credit_or_debit' },
  { pattern: /\bfederal\b/i, label: 'Federal Bank Cards', cardType: 'credit_or_debit' },
  { pattern: /\bkotak\b/i, label: 'Kotak Mahindra Bank Cards', cardType: 'credit_or_debit' },
  { pattern: /\byes\s*bank\b/i, label: 'Yes Bank Cards', cardType: 'credit_or_debit' },
  { pattern: /\brupay\b/i, label: 'RuPay Credit/Debit Cards', cardType: 'credit_or_debit' },
  { pattern: /\bvisa\b/i, label: 'Visa Cards', cardType: 'credit_or_debit' },
  { pattern: /\bmastercard\b/i, label: 'Mastercard', cardType: 'credit_or_debit' },
];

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

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function normalizeMerchant(rawMerchant: string, rawDomain?: string) {
  const domainSource = (rawDomain || rawMerchant)
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .trim();

  const brandBase = domainSource.includes('.')
    ? domainSource.split('.')[0]
    : toSlug(rawMerchant);

  if (PARTNER_ALIAS_MAP[brandBase]) {
    return PARTNER_ALIAS_MAP[brandBase];
  }

  const displayName =
    rawMerchant && !rawMerchant.includes('.')
      ? sanitizePlainText(rawMerchant)
      : brandBase.charAt(0).toUpperCase() + brandBase.slice(1);

  return {
    slug: toSlug(brandBase),
    name: displayName,
    domain: domainSource.includes('.') ? domainSource : `${brandBase}.com`,
  };
}

function isTravelOffer(item: RawFeedicoOffer): boolean {
  const cats = Array.isArray(item.categories)
    ? item.categories.join(' ')
    : item.categories || item.category || '';

  const haystack =
    `${item.merchant || ''} ${item.store || ''} ${item.brand || ''} ${item.title || ''} ${item.description || ''} ${cats}`.toLowerCase();

  return TRAVEL_KEYWORDS.some((kw) => haystack.includes(kw));
}

function detectBankOffer(text: string) {
  for (const entry of BANK_PATTERNS) {
    if (entry.pattern.test(text)) {
      return entry;
    }
  }
  return null;
}

function extractMinSpendNote(text: string): string | null {
  const match = text.match(
    /(?:min(?:imum)?\.?\s*(?:spend|booking|transaction|order)\s*(?:of|:)?\s*(?:rs\.?|inr|\u20b9|\$)\s*[\d,]+)/i
  );
  return match ? match[0].trim() : null;
}

export async function pullSyncFeedicoOffers(
  options: FeedicoSyncOptions = {}
): Promise<FeedicoSyncSummary> {
  const apiKey = process.env.FEEDICO_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'FEEDICO_API_KEY is not configured in environment variables'
    );
  }

  const sb = resolveSupabaseRestConfig();
  const baseUrl = (
    process.env.FEEDICO_API_BASE_URL || DEFAULT_FEEDICO_URL
  ).trim();

  const url = new URL(baseUrl);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('format', 'json');
  if (options.page) {
    url.searchParams.set('page', String(options.page));
  }
  if (options.limit) {
    url.searchParams.set('limit', String(Math.min(options.limit, 250)));
  }
  if (options.updatedSinceUnix) {
    url.searchParams.set('updated_since', String(options.updatedSinceUnix));
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'X-API-Key': apiKey,
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `Feedico API returned HTTP ${response.status}: ${errText.slice(0, 200)}`
    );
  }

  const rawText = await response.text(); if (rawText.trimStart().startsWith("<")) { throw new Error("Feedico endpoint returned HTML instead of JSON (API feed not active yet)"); } const payload = JSON.parse(rawText) as {
    status?: boolean | string;
    error?: string;
    message?: string;
    data?: RawFeedicoOffer[];
    offers?: RawFeedicoOffer[];
    coupons?: RawFeedicoOffer[];
  };

  if (payload.status === false || payload.status === 'error') {
    throw new Error(
      `Feedico API error: ${payload.error || payload.message || 'Unknown error'}`
    );
  }

  const rawList: RawFeedicoOffer[] = Array.isArray(payload.offers)
    ? payload.offers
    : Array.isArray(payload.data)
      ? payload.data
      : Array.isArray(payload.coupons)
        ? payload.coupons
        : [];

  let matched = 0;
  let offersSynced = 0;
  let offersDeactivated = 0;
  let cardOffersSynced = 0;
  let skippedUnapprovedDomain = 0;
  const brandCache = new Map<string, string>();

  for (const raw of rawList) {
    const rawId = raw.id ?? raw.offer_id;
    if (!rawId || !raw.title) continue;

    const externalOfferId = `feedico_${String(rawId)}`;
    const statusLower = (raw.status || '').toLowerCase();

    // Deactivate expired or suspended offers
    if (
      statusLower === 'suspended' ||
      statusLower === 'expired' ||
      statusLower === 'inactive'
    ) {
      const deactivated = await sbRequest<Array<{ id: string }>>(
        sb,
        `offers?source_network=eq.feedico&external_offer_id=eq.${encodeURIComponent(externalOfferId)}&is_active=eq.true&select=id`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            is_active: false,
            updated_at: new Date().toISOString(),
          }),
        }
      );

      if (Array.isArray(deactivated) && deactivated.length > 0) {
        offersDeactivated += deactivated.length;
      }
      continue;
    }

    if (!options.includeAllCategories && !isTravelOffer(raw)) continue;
    matched++;

    const partner = normalizeMerchant(
      raw.merchant || raw.store || raw.brand || 'partner',
      raw.merchant_domain || raw.domain
    );

    const cleanTitle = sanitizePlainText(raw.title);
    const cleanDesc = sanitizePlainText(raw.description || raw.terms || '');
    const rawCode = raw.code || raw.coupon_code || null;
    const cleanCode = rawCode
      ? sanitizePlainText(rawCode).toUpperCase()
      : null;

    const candidateUrl =
      raw.goUrl ||
      raw.go_url ||
      raw.affiliate_url ||
      raw.tracking_url ||
      raw.deep_link ||
      raw.url ||
      '';
    if (!candidateUrl) continue;

    // Validate HTTPS + allowed_domains before persisting
    const safeUrl = await validateOutboundUrl(candidateUrl);
    if (!safeUrl) {
      skippedUnapprovedDomain++;
      continue;
    }

    const expiryRaw = raw.end_date || raw.expires_at;
    const parsedExpiry = expiryRaw ? new Date(expiryRaw) : null;
    const validExpiry =
      parsedExpiry && !Number.isNaN(parsedExpiry.getTime())
        ? parsedExpiry
        : null;

    // 1. Resolve or upsert canonical partner brand
    let brandId = brandCache.get(partner.slug);
    if (!brandId) {
      const existingBrands = await sbRequest<Array<{ id: string }>>(
        sb,
        `brands?slug=eq.${encodeURIComponent(partner.slug)}&select=id&limit=1`
      );
      if (existingBrands?.[0]?.id) {
        brandId = existingBrands[0].id;
      } else {
        const createdBrands = await sbRequest<Array<{ id: string }>>(
          sb,
          'brands?on_conflict=slug&select=id',
          {
            method: 'POST',
            headers: {
              Prefer: 'resolution=merge-duplicates,return=representation',
            },
            body: JSON.stringify([
              {
                name: partner.name,
                slug: partner.slug,
                domain: partner.domain,
                brand_type: 'merchant',
              },
            ]),
          }
        );
        brandId = createdBrands?.[0]?.id;
      }

      if (!brandId) {
        throw new Error(`Failed to resolve brand ID for slug: ${partner.slug}`);
      }
      brandCache.set(partner.slug, brandId);
    }

    // 2. Upsert into offers table
    const existingOffers = await sbRequest<Array<{ id: string }>>(
      sb,
      `offers?source_network=eq.feedico&external_offer_id=eq.${encodeURIComponent(externalOfferId)}&select=id&limit=1`
    );

    const nowIso = new Date().toISOString();
    const expiryIso = validExpiry ? validExpiry.toISOString() : null;

    if (!existingOffers?.[0]?.id) {
      await sbRequest<null>(sb, 'offers', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify([
          {
            title: cleanTitle,
            slug: `fdo-${partner.slug}-${String(rawId)}`,
            description: cleanDesc || null,
            offer_type: cleanCode ? 'coupon' : 'deal',
            coupon_code: cleanCode,
            destination_url: safeUrl.toString(),
            brand_id: brandId,
            source_network: 'feedico',
            external_offer_id: externalOfferId,
            expires_at: expiryIso,
            is_verified: true,
            is_active: true,
          },
        ]),
      });
    } else {
      await sbRequest<null>(
        sb,
        `offers?id=eq.${encodeURIComponent(String(existingOffers[0].id))}`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({
            title: cleanTitle,
            description: cleanDesc || null,
            coupon_code: cleanCode,
            destination_url: safeUrl.toString(),
            expires_at: expiryIso,
            is_active: true,
            last_verified_at: nowIso,
            updated_at: nowIso,
          }),
        }
      );
    }

    offersSynced++;

    // 3. Attach detected bank/card discounts to card_bank_offers
    const bankMatch = detectBankOffer(`${cleanTitle} ${cleanDesc}`);
    if (bankMatch) {
      const minSpendNote = extractMinSpendNote(`${cleanTitle} ${cleanDesc}`);
      const existingCardOffers = await sbRequest<Array<{ id: string }>>(
        sb,
        `card_bank_offers?partner_brand_id=eq.${encodeURIComponent(String(brandId))}&bank_or_network=eq.${encodeURIComponent(bankMatch.label)}&offer_headline=eq.${encodeURIComponent(cleanTitle)}&select=id&limit=1`
      );

      if (!existingCardOffers?.[0]?.id) {
        await sbRequest<null>(sb, 'card_bank_offers', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify([
            {
              partner_brand_id: brandId,
              bank_or_network: bankMatch.label,
              card_type: bankMatch.cardType,
              offer_headline: cleanTitle,
              promo_code: cleanCode,
              min_spend_note: minSpendNote,
              is_active: true,
            },
          ]),
        });
      } else {
        await sbRequest<null>(
          sb,
          `card_bank_offers?id=eq.${encodeURIComponent(String(existingCardOffers[0].id))}`,
          {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify({
              promo_code: cleanCode,
              min_spend_note: minSpendNote,
              is_active: true,
            }),
          }
        );
      }

      cardOffersSynced++;
    }
  }

  return {
    fetched: rawList.length,
    matched,
    offersSynced,
    offersDeactivated,
    cardOffersSynced,
    skippedUnapprovedDomain,
  };
}