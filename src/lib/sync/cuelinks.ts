import { sanitizePlainText, validateOutboundUrl } from '@/lib/security';

const CUELINKS_V3_BASE = 'https://developers.cuelinks.com/pub_api/v3';

export interface CuelinksSyncOptions {
  page?: number;
  perPage?: number;
  searchTerm?: string;
  categories?: string; // e.g., "11" for Travel
}

export interface CuelinksSyncSummary {
  fetched: number;
  travelMatched: number;
  offersSynced: number;
  cardOffersSynced: number;
  skippedUnapprovedDomain: number;
}

interface RawCuelinksOffer {
  id?: string | number;
  title?: string;
  description?: string;
  terms?: string;
  terms_and_conditions?: string;
  coupon_code?: string | null;
  code?: string | null;
  url?: string;
  affiliate_url?: string;
  tracking_url?: string;
  end_date?: string | null;
  expiry_date?: string | null;
  status?: string;
  campaign_id?: string | number;
  campaign_name?: string;
  campaign?: {
    id?: string | number;
    name?: string;
    domain?: string;
    url?: string;
  };
  categories?: Array<string | { id?: number; name?: string }>;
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
  'ticket',
];

const PARTNER_ALIAS_MAP: Record<
  string,
  { slug: string; name: string; domain: string }
> = {
  klook: { slug: 'klook', name: 'Klook', domain: 'klook.com' },
  'klook-india': { slug: 'klook', name: 'Klook', domain: 'klook.com' },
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

function resolveSupabaseRestConfig(): { url: string; key: string } {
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

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function normalizePartner(rawCampaignName: string, rawDomain?: string) {
  const baseSlug = toSlug(rawCampaignName);
  for (const [key, canonical] of Object.entries(PARTNER_ALIAS_MAP)) {
    if (baseSlug === key || baseSlug.startsWith(`${key}-`)) {
      return canonical;
    }
  }

  let cleanDomain = rawDomain?.toLowerCase().trim() || '';
  if (cleanDomain.startsWith('http')) {
    try {
      cleanDomain = new URL(cleanDomain).hostname.replace(/^www\./, '');
    } catch {
      cleanDomain = `${baseSlug}.com`;
    }
  }

  return {
    slug: baseSlug,
    name: rawCampaignName,
    domain: cleanDomain || `${baseSlug}.com`,
  };
}

function isTravelOrActivityOffer(offer: RawCuelinksOffer): boolean {
  const campaignName =
    offer.campaign?.name || offer.campaign_name || '';
  const categoryNames = (offer.categories || [])
    .map((c) => (typeof c === 'string' ? c : c.name || ''))
    .join(' ');

  const haystack =
    `${campaignName} ${offer.title || ''} ${offer.description || ''} ${categoryNames}`.toLowerCase();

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

async function convertViaCuelinksApi(
  apiKey: string,
  plainUrl: string,
  subId: string
): Promise<string> {
  const res = await fetch(`${CUELINKS_V3_BASE}/links/convert`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      url: plainUrl,
      shorten: true,
      subid: subId,
    }),
  });

  if (!res.ok) {
    return plainUrl;
  }

  const json = (await res.json()) as {
    data?: { tracking_url?: string; short_url?: string; url?: string };
    tracking_url?: string;
    affiliate_url?: string;
  };

  return (
    json.data?.short_url ||
    json.data?.tracking_url ||
    json.tracking_url ||
    json.affiliate_url ||
    plainUrl
  );
}

export async function pullSyncCuelinksOffers(
  options: CuelinksSyncOptions = {}
): Promise<CuelinksSyncSummary> {
  const apiKey = process.env.CUELINKS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('CUELINKS_API_KEY is not configured in environment variables');
  }

  const sb = resolveSupabaseRestConfig();
  const sbHeaders = {
    apikey: sb.key,
    Authorization: `Bearer ${sb.key}`,
    'Content-Type': 'application/json',
  };

  const page = options.page ?? 1;
  const perPage = Math.min(options.perPage ?? 50, 100);

  const url = new URL(`${CUELINKS_V3_BASE}/offers`);
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(perPage));
  url.searchParams.set('status', 'live');
  if (options.categories) {
    url.searchParams.set('categories', options.categories);
  }
  if (options.searchTerm) {
    url.searchParams.set('search_term', options.searchTerm);
  }

  const [response, brandsRes, offersRes, cardsRes] = await Promise.all([
    fetch(url.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Token ${apiKey}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    }),
    fetch(`${sb.url}/rest/v1/brands?select=id,slug`, {
      headers: sbHeaders,
      cache: 'no-store',
    }),
    fetch(
      `${sb.url}/rest/v1/offers?source_network=eq.cuelinks&select=id,slug,external_offer_id`,
      { headers: sbHeaders, cache: 'no-store' }
    ),
    fetch(
      `${sb.url}/rest/v1/card_bank_offers?select=id,partner_brand_id,bank_or_network,offer_headline`,
      { headers: sbHeaders, cache: 'no-store' }
    ),
  ]);

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `Cuelinks API v3 returned HTTP ${response.status}: ${errText.slice(0, 200)}`
    );
  }

  const payload = (await response.json()) as {
    data?: RawCuelinksOffer[];
    offers?: RawCuelinksOffer[];
  };

  const rawList: RawCuelinksOffer[] = Array.isArray(payload.data)
    ? payload.data
    : Array.isArray(payload.offers)
      ? payload.offers
      : [];

  const brandRows = brandsRes.ok
    ? ((await brandsRes.json()) as Array<{ id: string; slug: string }>)
    : [];
  const existingOfferRows = offersRes.ok
    ? ((await offersRes.json()) as Array<{
        id: string;
        slug: string;
        external_offer_id: string | null;
      }>)
    : [];
  const existingCardRows = cardsRes.ok
    ? ((await cardsRes.json()) as Array<{
        id: string;
        partner_brand_id: string | null;
        bank_or_network: string;
        offer_headline: string;
      }>)
    : [];

  const brandBySlug = new Map(brandRows.map((b) => [b.slug, b.id]));
  const existingSlugByExternalId = new Map(
    existingOfferRows
      .filter((o): o is typeof o & { external_offer_id: string } =>
        Boolean(o.external_offer_id)
      )
      .map((o) => [o.external_offer_id, o.slug])
  );
  const cardIdByKey = new Map(
    existingCardRows.map((c) => [
      `${c.partner_brand_id ?? ''}::${c.bank_or_network}::${c.offer_headline}`,
      c.id,
    ])
  );

  let travelMatched = 0;
  let offersSynced = 0;
  let cardOffersSynced = 0;
  let skippedUnapprovedDomain = 0;
  const nowIso = new Date().toISOString();

  for (const raw of rawList) {
    if (!raw.id || !raw.title) continue;
    if (!isTravelOrActivityOffer(raw)) continue;

    travelMatched++;

    const rawCampaignName = sanitizePlainText(
      raw.campaign?.name || raw.campaign_name || 'Partner'
    );
    const partner = normalizePartner(
      rawCampaignName,
      raw.campaign?.domain || raw.campaign?.url
    );
    if (!partner.slug) continue;

    const cleanTitle = sanitizePlainText(raw.title);
    const cleanDesc = sanitizePlainText(
      raw.description || raw.terms || raw.terms_and_conditions || ''
    );
    const rawCode = raw.coupon_code || raw.code || null;
    const cleanCode = rawCode
      ? sanitizePlainText(rawCode).toUpperCase()
      : null;

    let candidateUrl =
      raw.tracking_url || raw.affiliate_url || raw.url || '';
    if (!candidateUrl) continue;

    if (
      !candidateUrl.includes('clnk.in') &&
      !candidateUrl.includes('linksredirect.com')
    ) {
      candidateUrl = await convertViaCuelinksApi(
        apiKey,
        candidateUrl,
        `tlt_${partner.slug}`
      );
    }

    const safeUrl = await validateOutboundUrl(candidateUrl);
    if (!safeUrl) {
      skippedUnapprovedDomain++;
      continue;
    }

    const parsedExpiry =
      raw.end_date || raw.expiry_date
        ? new Date(raw.end_date || raw.expiry_date!)
        : null;
    const validExpiry =
      parsedExpiry && !Number.isNaN(parsedExpiry.getTime())
        ? parsedExpiry.toISOString()
        : null;

    // 1. Resolve or upsert canonical partner brand via PostgREST
    let brandId = brandBySlug.get(partner.slug);
    if (!brandId) {
      const brandRes = await fetch(`${sb.url}/rest/v1/brands?on_conflict=slug`, {
        method: 'POST',
        headers: {
          ...sbHeaders,
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify([
          {
            name: partner.name,
            slug: partner.slug,
            domain: partner.domain,
            brand_type: 'merchant',
            is_active: true,
            updated_at: nowIso,
          },
        ]),
      });

      if (!brandRes.ok) {
        const errBody = await brandRes.text();
        throw new Error(`Brand upsert failed for ${partner.slug}: ${errBody}`);
      }

      const upsertedBrands = (await brandRes.json()) as Array<{ id: string }>;
      brandId = upsertedBrands[0]?.id;
      if (!brandId) continue;
      brandBySlug.set(partner.slug, brandId);
    }

    // 2. Upsert into offers table via PostgREST
    const externalOfferId = `cuelinks_${String(raw.id)}`;
    const offerSlug =
      existingSlugByExternalId.get(externalOfferId) ||
      `cl-${partner.slug}-${String(raw.id)}`;

    const offerRes = await fetch(`${sb.url}/rest/v1/offers?on_conflict=slug`, {
      method: 'POST',
      headers: {
        ...sbHeaders,
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify([
        {
          title: cleanTitle,
          slug: offerSlug,
          description: cleanDesc || null,
          offer_type: cleanCode ? 'coupon' : 'deal',
          coupon_code: cleanCode,
          destination_url: safeUrl.toString(),
          brand_id: brandId,
          source_network: 'cuelinks',
          external_offer_id: externalOfferId,
          expires_at: validExpiry,
          is_verified: true,
          is_active: true,
          last_verified_at: nowIso,
          updated_at: nowIso,
        },
      ]),
    });

    if (!offerRes.ok) {
      const errBody = await offerRes.text();
      throw new Error(`Offer upsert failed for ${offerSlug}: ${errBody}`);
    }

    existingSlugByExternalId.set(externalOfferId, offerSlug);
    offersSynced++;

    // 3. Upsert detected bank/card discounts into card_bank_offers
    const bankMatch = detectBankOffer(`${cleanTitle} ${cleanDesc}`);
    if (bankMatch) {
      const minSpendNote = extractMinSpendNote(`${cleanTitle} ${cleanDesc}`);
      const cardKey = `${brandId}::${bankMatch.label}::${cleanTitle}`;
      const existingCardId = cardIdByKey.get(cardKey);

      if (existingCardId) {
        await fetch(`${sb.url}/rest/v1/card_bank_offers?id=eq.${existingCardId}`, {
          method: 'PATCH',
          headers: { ...sbHeaders, Prefer: 'return=minimal' },
          body: JSON.stringify({
            promo_code: cleanCode,
            min_spend_note: minSpendNote,
            is_active: true,
          }),
        });
      } else {
        const cardRes = await fetch(`${sb.url}/rest/v1/card_bank_offers`, {
          method: 'POST',
          headers: { ...sbHeaders, Prefer: 'return=representation' },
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
        if (cardRes.ok) {
          const createdCards = (await cardRes.json()) as Array<{ id: string }>;
          if (createdCards[0]?.id) {
            cardIdByKey.set(cardKey, createdCards[0].id);
          }
        }
      }

      cardOffersSynced++;
    }
  }

  return {
    fetched: rawList.length,
    travelMatched,
    offersSynced,
    cardOffersSynced,
    skippedUnapprovedDomain,
  };
}