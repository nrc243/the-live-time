import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import {
    attractions,
    attractionPartnerDeals,
    brands,
    offers,
} from '@/db/schema';
import {
    isValidCronSecret,
    sanitizePlainText,
    validateOutboundUrl,
} from '@/lib/security';

const TpAttractionDealSchema = z.object({
    // Attraction metadata
    attraction_external_id: z.string().min(1).max(120),
    attraction_name: z.string().min(2).max(200),
    attraction_type: z
        .enum([
            'theme_park',
            'landmark',
            'museum',
            'nature_mountain',
            'tour',
            'show',
            'pass_transport',
        ])
        .default('landmark'),
    city: z.string().min(2).max(100),
    country: z.string().min(2).max(100),
    continent: z.string().max(60).optional().nullable(),
    description: z.string().max(2000).optional().nullable(),
    rating: z.string().max(10).optional().nullable(),
    ticket_requirements: z.array(z.string().max(300)).max(12).default([]),

    // Partner & Deal metadata (e.g. Klook, Tiqets, GetYourGuide via Travelpayouts)
    partner_name: z.string().min(2).max(100),
    partner_domain: z.string().min(3).max(120),
    partner_type: z.enum(['direct', 'affiliate']).default('affiliate'),
    ticket_tier_name: z.string().min(2).max(160).default('Standard Entry'),
    original_price: z.string().max(30).optional().nullable(),
    deal_price: z.string().min(1).max(30),
    currency: z.string().length(3).default('USD'),
    coupon_code: z.string().max(60).optional().nullable(),
    deal_summary: z.string().max(300).optional().nullable(),
    is_card_specific: z.boolean().default(false),
    card_exclusive_note: z.string().max(240).optional().nullable(),

    // Destination URL (raw merchant URL if convert_via_tp_api = true, or pre-built tp.st/tp.media link)
    destination_url: z.string().url(),
    convert_via_tp_api: z.boolean().default(false),
    expires_at: z.string().datetime().optional().nullable(),
});

const TpSyncPayloadSchema = z.object({
    items: z.array(TpAttractionDealSchema).min(1).max(250),
});

function toSlug(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}

/**
 * Converts a plain merchant/attraction URL into a tracked Travelpayouts affiliate link
 * using the official Partner Links API when credentials are configured.
 */
async function convertToTravelpayoutsLink(
    rawUrl: string,
    subId: string
): Promise<string> {
    const token = process.env.TRAVELPAYOUTS_API_TOKEN;
    const trs = Number(process.env.TRAVELPAYOUTS_TRS);
    const marker = Number(process.env.TRAVELPAYOUTS_MARKER);

    if (!token || !trs || !marker) {
        return rawUrl;
    }

    const res = await fetch('https://api.travelpayouts.com/links/v1/create', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Access-Token': token,
        },
        body: JSON.stringify({
            trs,
            marker,
            shorten: true,
            links: [{ url: rawUrl, sub_id: subId }],
        }),
    });

    if (!res.ok) {
        throw new Error(`Travelpayouts Links API error: HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
        result?: { links?: Array<{ partner_url?: string }> };
    };

    return data.result?.links?.[0]?.partner_url || rawUrl;
}

export async function POST(request: Request) {
    // Rule 3: Constant-time CRON_SECRET verification
    if (!isValidCronSecret(request.headers.get('authorization'))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = TpSyncPayloadSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: 'Validation failed', details: parsed.error.flatten() },
            { status: 422 }
        );
    }

    let synced = 0;
    let skippedUnapprovedDomain = 0;

    for (const item of parsed.data.items) {
        const cleanAttractionName = sanitizePlainText(item.attraction_name);
        const cleanCity = sanitizePlainText(item.city);
        const cleanCountry = sanitizePlainText(item.country);
        const cleanDesc = sanitizePlainText(item.description);
        const cleanPartnerName = sanitizePlainText(item.partner_name);
        const cleanTier = sanitizePlainText(item.ticket_tier_name);
        const cleanSummary = sanitizePlainText(item.deal_summary);
        const cleanCoupon = item.coupon_code
            ? sanitizePlainText(item.coupon_code).toUpperCase()
            : null;

        const attractionSlug = `${toSlug(cleanAttractionName)}-${toSlug(cleanCity)}`;
        const partnerSlug = toSlug(cleanPartnerName);

        // Optional: Convert plain URL to Travelpayouts affiliate link
        let targetUrl = item.destination_url;
        if (item.convert_via_tp_api) {
            targetUrl = await convertToTravelpayoutsLink(
                item.destination_url,
                `tlt_${partnerSlug}`
            );
        }

        // Rule 1: Validate HTTPS + allowed_domains before persisting
        const safeUrl = await validateOutboundUrl(targetUrl);
        if (!safeUrl) {
            skippedUnapprovedDomain++;
            continue;
        }

        // 1. Upsert Partner Brand (e.g., Klook, Tiqets, GetYourGuide)
        let brand = await db.query.brands.findFirst({
            where: eq(brands.slug, partnerSlug),
        });

        if (!brand) {
            const [createdBrand] = await db
                .insert(brands)
                .values({
                    name: cleanPartnerName,
                    slug: partnerSlug,
                    domain: item.partner_domain.toLowerCase().trim(),
                    brandType: 'merchant',
                })
                .returning();
            brand = createdBrand;
        }

        // 2. Upsert Attraction
        let attraction = await db.query.attractions.findFirst({
            where: eq(attractions.slug, attractionSlug),
        });

        const cleanRequirements = item.ticket_requirements
            .map((r) => sanitizePlainText(r))
            .filter(Boolean);

        if (!attraction) {
            const [createdAttr] = await db
                .insert(attractions)
                .values({
                    name: cleanAttractionName,
                    slug: attractionSlug,
                    attractionType: item.attraction_type,
                    city: cleanCity,
                    country: cleanCountry,
                    continent: item.continent ? sanitizePlainText(item.continent) : null,
                    description: cleanDesc || null,
                    rating: item.rating ? sanitizePlainText(item.rating) : null,
                    ticketRequirements: cleanRequirements,
                    sourceProvider: 'travelpayouts',
                    externalAttractionId: item.attraction_external_id,
                    isActive: true,
                })
                .returning();
            attraction = createdAttr;
        } else {
            await db
                .update(attractions)
                .set({
                    description: cleanDesc || attraction.description,
                    rating: item.rating ? sanitizePlainText(item.rating) : attraction.rating,
                    ticketRequirements:
                        cleanRequirements.length > 0
                            ? cleanRequirements
                            : attraction.ticketRequirements,
                    updatedAt: new Date(),
                })
                .where(eq(attractions.id, attraction.id));
        }

        // 3. Upsert Offer record (used by /go/[offerId] hardened redirect)
        const externalOfferKey = `tp_${item.attraction_external_id}_${partnerSlug}_${toSlug(cleanTier)}`;
        const offerTitle = `${cleanAttractionName} — ${cleanTier} (${cleanPartnerName})`;

        let offer = await db.query.offers.findFirst({
            where: and(
                eq(offers.sourceNetwork, 'travelpayouts'),
                eq(offers.externalOfferId, externalOfferKey)
            ),
        });

        if (!offer) {
            const [createdOffer] = await db
                .insert(offers)
                .values({
                    title: offerTitle,
                    slug: `${attractionSlug}-${partnerSlug}-${Date.now().toString(36)}`,
                    description: cleanSummary || cleanDesc || null,
                    offerType: cleanCoupon ? 'coupon' : 'deal',
                    couponCode: cleanCoupon,
                    destinationUrl: safeUrl.toString(),
                    brandId: brand.id,
                    sourceNetwork: 'travelpayouts',
                    externalOfferId: externalOfferKey,
                    expiresAt: item.expires_at ? new Date(item.expires_at) : null,
                    isVerified: true,
                    isActive: true,
                })
                .returning();
            offer = createdOffer;
        } else {
            await db
                .update(offers)
                .set({
                    couponCode: cleanCoupon,
                    destinationUrl: safeUrl.toString(),
                    expiresAt: item.expires_at ? new Date(item.expires_at) : null,
                    updatedAt: new Date(),
                })
                .where(eq(offers.id, offer.id));
        }

        // 4. Upsert Multi-Partner Comparison Row
        const existingPartnerDeal = await db.query.attractionPartnerDeals.findFirst({
            where: and(
                eq(attractionPartnerDeals.attractionId, attraction.id),
                eq(attractionPartnerDeals.brandId, brand.id),
                eq(attractionPartnerDeals.ticketTierName, cleanTier)
            ),
        });

        if (!existingPartnerDeal) {
            await db.insert(attractionPartnerDeals).values({
                attractionId: attraction.id,
                brandId: brand.id,
                offerId: offer.id,
                partnerType: item.partner_type,
                ticketTierName: cleanTier,
                originalPrice: item.original_price
                    ? sanitizePlainText(item.original_price)
                    : null,
                dealPrice: sanitizePlainText(item.deal_price),
                currency: item.currency.toUpperCase(),
                couponCode: cleanCoupon,
                dealSummary: cleanSummary || null,
                isCardSpecific: item.is_card_specific,
                cardExclusiveNote: item.card_exclusive_note
                    ? sanitizePlainText(item.card_exclusive_note)
                    : null,
                isActive: true,
            });
        } else {
            await db
                .update(attractionPartnerDeals)
                .set({
                    offerId: offer.id,
                    originalPrice: item.original_price
                        ? sanitizePlainText(item.original_price)
                        : null,
                    dealPrice: sanitizePlainText(item.deal_price),
                    currency: item.currency.toUpperCase(),
                    couponCode: cleanCoupon,
                    dealSummary: cleanSummary || null,
                    isCardSpecific: item.is_card_specific,
                    cardExclusiveNote: item.card_exclusive_note
                        ? sanitizePlainText(item.card_exclusive_note)
                        : null,
                    updatedAt: new Date(),
                })
                .where(eq(attractionPartnerDeals.id, existingPartnerDeal.id));
        }

        synced++;
    }
    if (synced > 0) {
        revalidateTag('attractions-deals', { expire: 0 });
    }
    return NextResponse.json({
        ok: true,
        provider: 'travelpayouts',
        synced,
        skippedUnapprovedDomain,
    });
}