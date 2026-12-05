import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { brands, cardBankOffers, offers } from '@/db/schema';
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
        /(?:min(?:imum)?\.?\s*(?:spend|booking|transaction|order)\s*(?:of|:)?\s*(?:rs\.?|inr|₹|\$)\s*[\d,]+)/i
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

    const payload = (await response.json()) as {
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
            const existingInactive = await db.query.offers.findFirst({
                where: and(
                    eq(offers.sourceNetwork, 'feedico'),
                    eq(offers.externalOfferId, externalOfferId)
                ),
            });

            if (existingInactive && existingInactive.isActive) {
                await db
                    .update(offers)
                    .set({ isActive: false, updatedAt: new Date() })
                    .where(eq(offers.id, existingInactive.id));
                offersDeactivated++;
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
                eq(offers.sourceNetwork, 'feedico'),
                eq(offers.externalOfferId, externalOfferId)
            ),
        });

        if (!existingOffer) {
            await db.insert(offers).values({
                title: cleanTitle,
                slug: `fdo-${partner.slug}-${String(rawId)}`,
                description: cleanDesc || null,
                offerType: cleanCode ? 'coupon' : 'deal',
                couponCode: cleanCode,
                destinationUrl: safeUrl.toString(),
                brandId: brand.id,
                sourceNetwork: 'feedico',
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