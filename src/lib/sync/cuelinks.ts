import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { brands, cardBankOffers, offers } from '@/db/schema';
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
  if (!cleanDomain && rawDomain?.startsWith('http')) {
    try {
      cleanDomain = new URL(rawDomain).hostname.replace(/^www\./, '');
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
    /(?:min(?:imum)?\.?\s*(?:spend|booking|transaction|order)\s*(?:of|:)?\s*(?:rs\.?|inr|₹)\s*[\d,]+)/i
  );
  return match ? match[0].trim() : null;
}

/**
 * Converts a plain merchant URL into a tracked Cuelinks affiliate link via POST /pub_api/v3/links/convert
 */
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

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Token ${apiKey}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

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

  let travelMatched = 0;
  let offersSynced = 0;
  let cardOffersSynced = 0;
  let skippedUnapprovedDomain = 0;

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

    // If Cuelinks returned a non-affiliate merchant URL, convert it to a tracked link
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

    // Rule 1: Validate against allowed_domains before saving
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
        ? parsedExpiry
        : null;

    // 1. Upsert canonical partner brand (merges "Klook India" -> "klook")
    let brand = await db.query.brands.findFirst({
      where: eq(brands.slug, partner.slug),
    });

    if (!brand) {
      const [createdBrand] = await db
        .insert(brands)
        .values({
          name: partner.name,
          slug: partner.slug,
          domain: partner.domain,
          brandType: 'merchant',
        })
        .returning();
      brand = createdBrand;
    }

    // 2. Upsert into offers table
    const externalOfferId = `cuelinks_${String(raw.id)}`;
    const existingOffer = await db.query.offers.findFirst({
      where: and(
        eq(offers.sourceNetwork, 'cuelinks'),
        eq(offers.externalOfferId, externalOfferId)
      ),
    });

    if (!existingOffer) {
      await db.insert(offers).values({
        title: cleanTitle,
        slug: `cl-${partner.slug}-${String(raw.id)}`,
        description: cleanDesc || null,
        offerType: cleanCode ? 'coupon' : 'deal',
        couponCode: cleanCode,
        destinationUrl: safeUrl.toString(),
        brandId: brand.id,
        sourceNetwork: 'cuelinks',
        externalOfferId,
        expiresAt: validExpiry,
        isVerified: true,
        isActive: true,
      });
    } else {
      await db
        .update(offers)
        .set({
          title: cleanTitle,
          description: cleanDesc || null,
          couponCode: cleanCode,
          destinationUrl: safeUrl.toString(),
          expiresAt: validExpiry,
          isActive: true,
          lastVerifiedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(offers.id, existingOffer.id));
    }

    offersSynced++;

    // 3. If this is an Indian bank or card network offer, upsert into card_bank_offers
    const bankMatch = detectBankOffer(`${cleanTitle} ${cleanDesc}`);
    if (bankMatch) {
      const minSpendNote = extractMinSpendNote(`${cleanTitle} ${cleanDesc}`);
      const existingCardOffer = await db.query.cardBankOffers.findFirst({
        where: and(
          eq(cardBankOffers.partnerBrandId, brand.id),
          eq(cardBankOffers.bankOrNetwork, bankMatch.label),
          eq(cardBankOffers.offerHeadline, cleanTitle)
        ),
      });

      if (!existingCardOffer) {
        await db.insert(cardBankOffers).values({
          partnerBrandId: brand.id,
          bankOrNetwork: bankMatch.label,
          cardType: bankMatch.cardType,
          offerHeadline: cleanTitle,
          promoCode: cleanCode,
          minSpendNote,
          isActive: true,
        });
      } else {
        await db
          .update(cardBankOffers)
          .set({
            promoCode: cleanCode,
            minSpendNote,
            isActive: true,
          })
          .where(eq(cardBankOffers.id, existingCardOffer.id));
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