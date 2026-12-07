import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import {
  isValidCronSecret,
  sanitizePlainText,
  validateOutboundUrl,
} from '@/lib/security';

const TpAttractionDealSchema = z.object({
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

  destination_url: z.string().url(),
  convert_via_tp_api: z.boolean().default(false),
  expires_at: z.string().datetime().optional().nullable(),
});

const TpSyncPayloadSchema = z.object({
  items: z.array(TpAttractionDealSchema).min(1).max(250),
});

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
    .replace(/&amp;/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 120);
}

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

  const sb = resolveSupabaseRestConfig();
  const sbHeaders = {
    apikey: sb.key,
    Authorization: `Bearer ${sb.key}`,
    'Content-Type': 'application/json',
  };

  let synced = 0;
  let skippedUnapprovedDomain = 0;
  const nowIso = new Date().toISOString();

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

    const primarySlug = toSlug(`${cleanAttractionName}-${cleanCity}`);
    const viatorStyleSlug = toSlug(`${cleanCity}-${cleanAttractionName}`);
    const partnerSlug = toSlug(cleanPartnerName);

    let targetUrl = item.destination_url;
    if (item.convert_via_tp_api) {
      targetUrl = await convertToTravelpayoutsLink(
        item.destination_url,
        `tlt_${partnerSlug}`
      );
    }

    const safeUrl = await validateOutboundUrl(targetUrl);
    if (!safeUrl) {
      skippedUnapprovedDomain++;
      continue;
    }

    // 1. Upsert Partner Brand (e.g., Tiqets, Klook, GetYourGuide)
    const brandRes = await fetch(`${sb.url}/rest/v1/brands?on_conflict=slug`, {
      method: 'POST',
      headers: {
        ...sbHeaders,
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify([
        {
          name: cleanPartnerName,
          slug: partnerSlug,
          domain: item.partner_domain.toLowerCase().trim(),
          brand_type: 'merchant',
          is_active: true,
          updated_at: nowIso,
        },
      ]),
    });

    if (!brandRes.ok) {
      throw new Error(`Brand upsert failed: ${await brandRes.text()}`);
    }
    const brandRows = (await brandRes.json()) as Array<{ id: string }>;
    const brandId = brandRows[0]?.id;
    if (!brandId) continue;

    // 2. Match existing attraction (either slug style or city+name) or create new
    const lookupRes = await fetch(
      `${sb.url}/rest/v1/attractions?or=(slug.eq.${encodeURIComponent(primarySlug)},slug.eq.${encodeURIComponent(viatorStyleSlug)})&select=id,slug,description,rating,ticket_requirements&limit=1`,
      { headers: sbHeaders, cache: 'no-store' }
    );
    const existingAttractions = lookupRes.ok
      ? ((await lookupRes.json()) as Array<{
          id: string;
          slug: string;
          description: string | null;
          rating: string | null;
          ticket_requirements: unknown;
        }>)
      : [];

    const cleanRequirements = item.ticket_requirements
      .map((r) => sanitizePlainText(r))
      .filter(Boolean);

    let attractionId = existingAttractions[0]?.id;

    if (!attractionId) {
      const createAttrRes = await fetch(`${sb.url}/rest/v1/attractions`, {
        method: 'POST',
        headers: {
          ...sbHeaders,
          Prefer: 'return=representation',
        },
        body: JSON.stringify([
          {
            name: cleanAttractionName,
            slug: primarySlug,
            attraction_type: item.attraction_type,
            city: cleanCity,
            country: cleanCountry,
            continent: item.continent
              ? sanitizePlainText(item.continent)
              : null,
            description: cleanDesc || null,
            rating: item.rating ? sanitizePlainText(item.rating) : null,
            ticket_requirements: cleanRequirements,
            source_provider: 'travelpayouts',
            external_attraction_id: item.attraction_external_id,
            is_active: true,
            updated_at: nowIso,
          },
        ]),
      });

      if (!createAttrRes.ok) {
        throw new Error(
          `Attraction insert failed: ${await createAttrRes.text()}`
        );
      }
      const createdAttrs = (await createAttrRes.json()) as Array<{
        id: string;
      }>;
      attractionId = createdAttrs[0]?.id;
    } else {
      const existing = existingAttractions[0];
      await fetch(`${sb.url}/rest/v1/attractions?id=eq.${attractionId}`, {
        method: 'PATCH',
        headers: { ...sbHeaders, Prefer: 'return=minimal' },
        body: JSON.stringify({
          description: cleanDesc || existing.description,
          rating: item.rating
            ? sanitizePlainText(item.rating)
            : existing.rating,
          ticket_requirements:
            cleanRequirements.length > 0
              ? cleanRequirements
              : existing.ticket_requirements,
          is_active: true,
          updated_at: nowIso,
        }),
      });
    }

    if (!attractionId) continue;

    // 3. Upsert Offer record (used by /go/[offerId] outbound redirect)
    const externalOfferKey = `tp_${item.attraction_external_id}_${partnerSlug}_${toSlug(cleanTier)}`;
    const offerTitle = `${cleanAttractionName} \u2014 ${cleanTier} (${cleanPartnerName})`;
    const offerSlug = toSlug(externalOfferKey);

    const offerRes = await fetch(`${sb.url}/rest/v1/offers?on_conflict=slug`, {
      method: 'POST',
      headers: {
        ...sbHeaders,
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify([
        {
          title: offerTitle,
          slug: offerSlug,
          description: cleanSummary || cleanDesc || null,
          offer_type: cleanCoupon ? 'coupon' : 'deal',
          coupon_code: cleanCoupon,
          destination_url: safeUrl.toString(),
          brand_id: brandId,
          source_network: 'travelpayouts',
          external_offer_id: externalOfferKey,
          expires_at: item.expires_at
            ? new Date(item.expires_at).toISOString()
            : null,
          is_verified: true,
          is_active: true,
          last_verified_at: nowIso,
          updated_at: nowIso,
        },
      ]),
    });

    if (!offerRes.ok) {
      throw new Error(`Offer upsert failed: ${await offerRes.text()}`);
    }
    const offerRows = (await offerRes.json()) as Array<{ id: string }>;
    const offerId = offerRows[0]?.id;
    if (!offerId) continue;

    // 4. Upsert Multi-Partner Comparison Row in attraction_partner_deals
    const dealLookupRes = await fetch(
      `${sb.url}/rest/v1/attraction_partner_deals?attraction_id=eq.${attractionId}&brand_id=eq.${brandId}&ticket_tier_name=eq.${encodeURIComponent(cleanTier)}&select=id&limit=1`,
      { headers: sbHeaders, cache: 'no-store' }
    );
    const existingDeals = dealLookupRes.ok
      ? ((await dealLookupRes.json()) as Array<{ id: string }>)
      : [];

    const dealPayload = {
      attraction_id: attractionId,
      brand_id: brandId,
      offer_id: offerId,
      partner_type: item.partner_type,
      ticket_tier_name: cleanTier,
      original_price: item.original_price
        ? sanitizePlainText(item.original_price)
        : null,
      deal_price: sanitizePlainText(item.deal_price),
      currency: item.currency.toUpperCase(),
      coupon_code: cleanCoupon,
      deal_summary: cleanSummary || null,
      is_card_specific: item.is_card_specific,
      card_exclusive_note: item.card_exclusive_note
        ? sanitizePlainText(item.card_exclusive_note)
        : null,
      is_active: true,
      updated_at: nowIso,
    };

    if (existingDeals[0]?.id) {
      await fetch(
        `${sb.url}/rest/v1/attraction_partner_deals?id=eq.${existingDeals[0].id}`,
        {
          method: 'PATCH',
          headers: { ...sbHeaders, Prefer: 'return=minimal' },
          body: JSON.stringify(dealPayload),
        }
      );
    } else {
      const insertDealRes = await fetch(
        `${sb.url}/rest/v1/attraction_partner_deals`,
        {
          method: 'POST',
          headers: { ...sbHeaders, Prefer: 'return=minimal' },
          body: JSON.stringify([dealPayload]),
        }
      );
      if (!insertDealRes.ok) {
        throw new Error(
          `Partner deal insert failed: ${await insertDealRes.text()}`
        );
      }
    }

    synced++;
  }

  if (synced > 0) {
    try {
      revalidateTag('attractions-deals', { expire: 0 });
    } catch {
      // Ignore on Cloudflare Workers if tag store is inactive
    }
  }

  return NextResponse.json({
    ok: true,
    provider: 'travelpayouts',
    synced,
    skippedUnapprovedDomain,
  });
}