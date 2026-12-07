import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { allowedDomains, brands, cardBankOffers, offers } from '@/db/schema';
import { sanitizePlainText } from '@/lib/security';

const LMD_FEED_URL = 'https://feed.linkmydeals.com/getOffers/';

export interface LinkMyDealsSyncOptions {
  incremental?: boolean;
  lastExtractUnix?: number;
  includeAllCategories?: boolean;
  startOffset?: number;
  maxOperations?: number;
}

export interface LinkMyDealsSyncSummary {
  fetched: number;
  matched: number;
  offersSynced: number;
  offersDeactivated: number;
  cardOffersSynced: number;
  skippedUnapprovedDomain: number;
  nextOffset: number;
  hasMore: boolean;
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

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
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

function validateUrlAgainstSet(
  rawUrl: string,
  activeDomains: Set<string>
): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (activeDomains.has(host)) return parsed;
    for (const domain of activeDomains) {
      if (host.endsWith(`.${domain}`)) return parsed;
    }
    return null;
  } catch {
    return null;
  }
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

  const rawBody = await response.text();

  if (!response.ok) {
    throw new Error(
      `LinkMyDeals API returned HTTP ${response.status}: ${rawBody.slice(0, 200)}`
    );
  }

  let payload: {
    result?: boolean;
    error?: string;
    offers?: RawLmdOffer[];
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    throw new Error(`LinkMyDeals feed notice: ${rawBody.slice(0, 200)}`);
  }

  if (payload.result === false) {
    throw new Error(
      `LinkMyDeals API error: ${payload.error || 'Unknown error'}`
    );
  }

  const rawList = Array.isArray(payload.offers) ? payload.offers : [];
  const startOffset = Math.max(0, options.startOffset ?? 0);
  const maxBatchItems = Math.min(60, Math.max(1, options.maxOperations ?? 60));

  if (startOffset >= rawList.length) {
    return {
      fetched: rawList.length,
      matched: 0,
      offersSynced: 0,
      offersDeactivated: 0,
      cardOffersSynced: 0,
      skippedUnapprovedDomain: 0,
      nextOffset: 0,
      hasMore: false,
    };
  }

  // Preload reference tables once (4 subrequests total)
  const [domainRows, brandRows, existingOfferRows, existingCardRows] =
    await Promise.all([
      db
        .select({ domain: allowedDomains.domain })
        .from(allowedDomains)
        .where(eq(allowedDomains.isActive, true)),
      db.select({ id: brands.id, slug: brands.slug }).from(brands),
      db
        .select({
          id: offers.id,
          externalOfferId: offers.externalOfferId,
          isActive: offers.isActive,
        })
        .from(offers)
        .where(eq(offers.sourceNetwork, 'linkmydeals')),
      db
        .select({
          id: cardBankOffers.id,
          partnerBrandId: cardBankOffers.partnerBrandId,
          bankOrNetwork: cardBankOffers.bankOrNetwork,
          offerHeadline: cardBankOffers.offerHeadline,
        })
        .from(cardBankOffers),
    ]);

  const activeDomains = new Set(
    domainRows.map((d) => d.domain.toLowerCase().replace(/^www\./, ''))
  );

  for (const requiredDomain of [
    'smartlink.linkmydeals.com',
    'linkmydeals.com',
  ]) {
    if (!activeDomains.has(requiredDomain)) {
      await db
        .insert(allowedDomains)
        .values({
          domain: requiredDomain,
          partnerName: 'LinkMyDeals',
          isActive: true,
        })
        .onConflictDoUpdate({
          target: allowedDomains.domain,
          set: { isActive: true },
        });
      activeDomains.add(requiredDomain);
    }
  }

  const brandBySlug = new Map(brandRows.map((b) => [b.slug, b.id]));
  const existingOffersMap = new Map(
    existingOfferRows
      .filter((o): o is typeof o & { externalOfferId: string } =>
        Boolean(o.externalOfferId)
      )
      .map((o) => [o.externalOfferId, { id: o.id, isActive: o.isActive }])
  );
  const cardOfferIdByKey = new Map(
    existingCardRows.map((c) => [
      `${c.partnerBrandId ?? ''}::${c.bankOrNetwork}::${c.offerHeadline}`,
      c.id,
    ])
  );

  // 1. Pre-insert all missing travel brands across the full feed using small 4-param queries
  const missingBrands = new Map<string, typeof brands.$inferInsert>();
  for (let i = startOffset; i < rawList.length; i++) {
    const item = rawList[i];
    if (!item?.lmd_id || !item?.title || item.status === 'suspended') continue;
    if (!options.includeAllCategories && !isTravelOffer(item)) continue;
    const partner = normalizeStore(item.store || 'partner');
    if (
      partner.slug &&
      !brandBySlug.has(partner.slug) &&
      !missingBrands.has(partner.slug)
    ) {
      missingBrands.set(partner.slug, {
        name: partner.name,
        slug: partner.slug,
        domain: partner.domain,
        brandType: 'merchant',
      });
    }
  }

  if (missingBrands.size > 0) {
    for (const brandRow of missingBrands.values()) {
      await db
        .insert(brands)
        .values(brandRow)
        .onConflictDoNothing({ target: brands.slug });
    }

    const refreshedBrands = await db
      .select({ id: brands.id, slug: brands.slug })
      .from(brands);
    for (const b of refreshedBrands) {
      brandBySlug.set(b.slug, b.id);
    }
  }

  let matched = 0;
  let offersSynced = 0;
  let offersDeactivated = 0;
  let cardOffersSynced = 0;
  let skippedUnapprovedDomain = 0;
  let processedItems = 0;
  let cursor = startOffset;

  const newOffersBatch = new Map<string, typeof offers.$inferInsert>();
  const newCardOffersBatch: Array<typeof cardBankOffers.$inferInsert> = [];

  for (; cursor < rawList.length; cursor++) {
    if (processedItems >= maxBatchItems) break;

    const raw = rawList[cursor];
    if (!raw.lmd_id || !raw.title) continue;

    const externalOfferId = `lmd_${String(raw.lmd_id)}`;

    if (raw.status === 'suspended') {
      const existingSuspended = existingOffersMap.get(externalOfferId);
      if (existingSuspended && existingSuspended.isActive) {
        await db
          .update(offers)
          .set({ isActive: false, updatedAt: new Date() })
          .where(eq(offers.id, existingSuspended.id));
        existingSuspended.isActive = false;
        offersDeactivated++;
        processedItems++;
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

    const safeUrl = validateUrlAgainstSet(candidateUrl, activeDomains);
    if (!safeUrl) {
      skippedUnapprovedDomain++;
      continue;
    }

    const brandId = brandBySlug.get(partner.slug);
    if (!brandId) continue;

    const parsedExpiry = raw.end_date ? new Date(raw.end_date) : null;
    const validExpiry =
      parsedExpiry && !Number.isNaN(parsedExpiry.getTime())
        ? parsedExpiry
        : null;

    const existingOffer = existingOffersMap.get(externalOfferId);
    if (!existingOffer) {
      const offerSlug = `lmd-${partner.slug}-${String(raw.lmd_id)}`;
      newOffersBatch.set(offerSlug, {
        title: cleanTitle,
        slug: offerSlug,
        description: cleanDesc || null,
        offerType: cleanCode ? 'coupon' : 'deal',
        couponCode: cleanCode,
        destinationUrl: safeUrl.toString(),
        brandId,
        sourceNetwork: 'linkmydeals',
        externalOfferId,
        expiresAt: validExpiry,
        isVerified: true,
        isActive: true,
      });
      existingOffersMap.set(externalOfferId, { id: '', isActive: true });
    } else if (existingOffer.id) {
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
    processedItems++;

    const bankMatch = detectBankOffer(`${cleanTitle} ${cleanDesc}`);
    if (bankMatch) {
      const minSpendNote = extractMinSpendNote(`${cleanTitle} ${cleanDesc}`);
      const cardKey = `${brandId}::${bankMatch.label}::${cleanTitle}`;
      const existingCardId = cardOfferIdByKey.get(cardKey);

      if (!existingCardId) {
        newCardOffersBatch.push({
          partnerBrandId: brandId,
          bankOrNetwork: bankMatch.label,
          cardType: bankMatch.cardType,
          offerHeadline: cleanTitle,
          promoCode: cleanCode,
          minSpendNote,
          isActive: true,
        });
        cardOfferIdByKey.set(cardKey, 'queued');
      } else if (existingCardId !== 'queued') {
        await db
          .update(cardBankOffers)
          .set({
            promoCode: cleanCode,
            minSpendNote,
            isActive: true,
          })
          .where(eq(cardBankOffers.id, existingCardId));
      }

      cardOffersSynced++;
    }
  }

  // 2. Flush new offers and bank card offers in small 4-row chunks
  if (newOffersBatch.size > 0) {
    for (const chunk of chunkArray(Array.from(newOffersBatch.values()), 4)) {
      await db
        .insert(offers)
        .values(chunk)
        .onConflictDoNothing({ target: offers.slug });
    }
  }

  if (newCardOffersBatch.length > 0) {
    for (const chunk of chunkArray(newCardOffersBatch, 4)) {
      await db.insert(cardBankOffers).values(chunk);
    }
  }

  const hasMore = cursor < rawList.length;

  return {
    fetched: rawList.length,
    matched,
    offersSynced,
    offersDeactivated,
    cardOffersSynced,
    skippedUnapprovedDomain,
    nextOffset: hasMore ? cursor : 0,
    hasMore,
  };
}