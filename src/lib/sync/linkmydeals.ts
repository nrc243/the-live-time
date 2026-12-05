import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { brands, cardBankOffers, offers } from '@/db/schema';
import { sanitizePlainText, validateOutboundUrl } from '@/lib/security';

const LMD_FEED_URL = 'https://feed.linkmydeals.com/getOffers/';

export interface LinkMyDealsSyncOptions {
  incremental?: boolean;
  lastExtractUnix?: number;
  includeAllCategories?: boolean;
}

export interface LinkMyDealsSyncSummary {
  fetched: number;
  matched: number;
  offersSynced: number;
  offersDeactivated: number;
  cardOffersSynced: number;
  skippedUnapprovedDomain: number;
}

interface RawLmdOffer {
  lmd_id?: string | number;
  store?: string;
  title?: string;
  description?: string;
  code?: string | null;
  url?: string;
  affiliate_link?: string;
  smartLink?: string;
  type?: string;
  offer?: string;
  offer_value?: string;
  status?: 'new' | 'updated' | 'suspended' | string;
  start_date?: string | null;
  end_date?: string | null;
  categories?: string;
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

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function normalizeStore(rawStore: string) {
  const cleanedDomain = rawStore
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .trim();

  const brandBase = cleanedDomain.split('.')[0] || toSlug(rawStore);

  if (PARTNER_ALIAS_MAP[brandBase]) {
    return PARTNER_ALIAS_MAP[brandBase];
  }

  const displayName =
    brandBase.charAt(0).toUpperCase() + brandBase.slice(1);

  return {
    slug: toSlug(brandBase),
    name: displayName,
    domain: cleanedDomain.includes('.') ? cleanedDomain : `${brandBase}.com`,
  };
}

function isTravelOffer(item: RawLmdOffer): boolean {
  const haystack =
    `${item.store || ''} ${item.title || ''} ${item.description || ''} ${item.categories || ''}`.toLowerCase();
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
    /(?:min(?:imum)?\.?\s*(?:spend|booking|transaction|order)\s*(?:of|:)?\s*(?:rs\.?|inr|₹|\$)\s*[\d,]+)/i
  );
  return match ? match[0].trim() : null;
}

export async function pullSyncLinkMyDealsOffers(
  options: LinkMyDealsSyncOptions = {}
): Promise<LinkMyDealsSyncSummary> {
  const apiKey = process.env.LINKMYDEALS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'LINKMYDEALS_API_KEY is not configured in environment variables'
    );
  }

  const url = new URL(LMD_FEED_URL);
  url.searchParams.set('API_KEY', apiKey);
  url.searchParams.set('format', 'json');

  if (options.incremental && options.lastExtractUnix) {
    url.searchParams.set('incremental', '1');
    url.searchParams.set('last_extract', String(options.lastExtractUnix));
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `LinkMyDeals API returned HTTP ${response.status}: ${errText.slice(0, 200)}`
    );
  }

  const payload = (await response.json()) as {
    result?: boolean;
    error?: string;
    offers?: RawLmdOffer[];
  };

  if (payload.result === false) {
    throw new Error(
      `LinkMyDeals API error: ${payload.error || 'Unknown error'}`
    );
  }

  const rawList = Array.isArray(payload.offers) ? payload.offers : [];

  let matched = 0;
  let offersSynced = 0;
  let offersDeactivated = 0;
  let cardOffersSynced = 0;
  let skippedUnapprovedDomain = 0;

  for (const raw of rawList) {
    if (!raw.lmd_id || !raw.title) continue;

    const externalOfferId = `lmd_${String(raw.lmd_id)}`;

    // Deactivate coupons flagged as suspended by LinkMyDeals
    if (raw.status === 'suspended') {
      const existingSuspended = await db.query.offers.findFirst({
        where: and(
          eq(offers.sourceNetwork, 'linkmydeals'),
          eq(offers.externalOfferId, externalOfferId)
        ),
      });

      if (existingSuspended && existingSuspended.isActive) {
        await db
          .update(offers)
          .set({ isActive: false, updatedAt: new Date() })
          .where(eq(offers.id, existingSuspended.id));
        offersDeactivated++;
      }
      continue;
    }

    if (!options.includeAllCategories && !isTravelOffer(raw)) continue;
    matched++;

    const partner = normalizeStore(raw.store || 'partner');
    const cleanTitle = sanitizePlainText(raw.title);
    const cleanDesc = sanitizePlainText(raw.description || '');
    const cleanCode = raw.code
      ? sanitizePlainText(raw.code).toUpperCase()
      : null;

    const candidateUrl =
      raw.smartLink || raw.affiliate_link || raw.url || '';
    if (!candidateUrl) continue;

    // Validate HTTPS + allowed_domains before persisting
    const safeUrl = await validateOutboundUrl(candidateUrl);
    if (!safeUrl) {
      skippedUnapprovedDomain++;
      continue;
    }

    const parsedExpiry = raw.end_date ? new Date(raw.end_date) : null;
    const validExpiry =
      parsedExpiry && !Number.isNaN(parsedExpiry.getTime())
        ? parsedExpiry
        : null;

    // 1. Upsert canonical partner brand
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
    const existingOffer = await db.query.offers.findFirst({
      where: and(
        eq(offers.sourceNetwork, 'linkmydeals'),
        eq(offers.externalOfferId, externalOfferId)
      ),
    });

    if (!existingOffer) {
      await db.insert(offers).values({
        title: cleanTitle,
        slug: `lmd-${partner.slug}-${String(raw.lmd_id)}`,
        description: cleanDesc || null,
        offerType: cleanCode ? 'coupon' : 'deal',
        couponCode: cleanCode,
        destinationUrl: safeUrl.toString(),
        brandId: brand.id,
        sourceNetwork: 'linkmydeals',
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

    // 3. Attach detected bank/card discounts to card_bank_offers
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
    matched,
    offersSynced,
    offersDeactivated,
    cardOffersSynced,
    skippedUnapprovedDomain,
  };
}