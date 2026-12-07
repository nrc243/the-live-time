import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { isValidCronSecret, validateOutboundUrl } from '@/lib/security';

const FALLBACK_KKDAY_LINK = 'https://kkday.tpm.li/FkrJcLyr';

interface AttractionRecord {
  id: string;
  name: string;
  slug: string;
  city: string;
  country: string;
}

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

function buildKkdaySearchUrl(attraction: AttractionRecord): string {
  const hasCity = attraction.name
    .toLowerCase()
    .includes(attraction.city.toLowerCase());
  const keyword = hasCity
    ? attraction.name
    : `${attraction.name} ${attraction.city}`;
  return `https://www.kkday.com/en/product/productlist?keyword=${encodeURIComponent(keyword)}`;
}

async function createTravelpayoutsBatchLinks(
  rawUrls: string[]
): Promise<Record<string, string>> {
  const mapped: Record<string, string> = {};
  const token = process.env.TRAVELPAYOUTS_API_TOKEN;
  const trs = Number(process.env.TRAVELPAYOUTS_TRS);
  const marker = Number(process.env.TRAVELPAYOUTS_MARKER);

  if (!token || !trs || !marker || rawUrls.length === 0) {
    return mapped;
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
      links: rawUrls.map((url) => ({ url, sub_id: 'the-live-time' })),
    }),
  });

  if (!res.ok) {
    return mapped;
  }

  const data = (await res.json()) as {
    result?: {
      links?: Array<{ url?: string; partner_url?: string }>;
    };
  };

  for (const item of data.result?.links || []) {
    if (item.url && item.partner_url) {
      mapped[item.url] = item.partner_url;
    }
  }

  return mapped;
}

export async function POST(request: Request) {
  if (!isValidCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get('force') === 'true';

  const sb = resolveSupabaseRestConfig();
  const sbHeaders = {
    apikey: sb.key,
    Authorization: `Bearer ${sb.key}`,
    'Content-Type': 'application/json',
  };
  const nowIso = new Date().toISOString();

  // 1. Upsert KKday brand
  const brandRes = await fetch(`${sb.url}/rest/v1/brands?on_conflict=slug`, {
    method: 'POST',
    headers: {
      ...sbHeaders,
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify([
      {
        name: 'KKday',
        slug: 'kkday',
        domain: 'kkday.com',
        brand_type: 'merchant',
        is_active: true,
        updated_at: nowIso,
      },
    ]),
  });

  if (!brandRes.ok) {
    return NextResponse.json(
      { error: `Brand upsert failed: ${await brandRes.text()}` },
      { status: 500 }
    );
  }
  const brandRows = (await brandRes.json()) as Array<{ id: string }>;
  const brandId = brandRows[0]?.id;
  if (!brandId) {
    return NextResponse.json({ error: 'Missing KKday brand ID' }, { status: 500 });
  }

  // 2. Fetch active attractions & any existing KKday offers
  const [attrRes, existingOffersRes] = await Promise.all([
    fetch(
      `${sb.url}/rest/v1/attractions?is_active=eq.true&select=id,name,slug,city,country`,
      { headers: sbHeaders, cache: 'no-store' }
    ),
    fetch(
      `${sb.url}/rest/v1/offers?brand_id=eq.${brandId}&select=id,slug,destination_url`,
      { headers: sbHeaders, cache: 'no-store' }
    ),
  ]);

  if (!attrRes.ok) {
    return NextResponse.json(
      { error: `Attractions query failed: ${await attrRes.text()}` },
      { status: 500 }
    );
  }

  const attractions = (await attrRes.json()) as AttractionRecord[];
  const existingOffers = existingOffersRes.ok
    ? ((await existingOffersRes.json()) as Array<{
        id: string;
        slug: string;
        destination_url: string;
      }>)
    : [];
  const existingBySlug = new Map(existingOffers.map((o) => [o.slug, o]));

  // 3. Generate tracked Travelpayouts short links in batches of 10
  const pending = attractions.filter((a) => {
    if (forceRefresh) return true;
    const existing = existingBySlug.get(`kkday-attraction-${a.slug}`);
    return !existing || existing.destination_url === FALLBACK_KKDAY_LINK;
  });

  const partnerUrlByAttractionId = new Map<string, string>();
  for (let i = 0; i < pending.length; i += 10) {
    const batch = pending.slice(i, i + 10);
    const rawUrls = batch.map((a) => buildKkdaySearchUrl(a));
    const linkMap = await createTravelpayoutsBatchLinks(rawUrls);
    for (const a of batch) {
      const raw = buildKkdaySearchUrl(a);
      const converted = linkMap[raw];
      if (converted) {
        partnerUrlByAttractionId.set(a.id, converted);
      }
    }
    if (i + 10 < pending.length) {
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  let synced = 0;
  for (const attr of attractions) {
    const offerSlug = `kkday-attraction-${attr.slug}`;
    const existingOffer = existingBySlug.get(offerSlug);
    const candidateUrl =
      partnerUrlByAttractionId.get(attr.id) ||
      existingOffer?.destination_url ||
      FALLBACK_KKDAY_LINK;

    const safeUrl = await validateOutboundUrl(candidateUrl);
    if (!safeUrl) continue;

    const offerRes = await fetch(`${sb.url}/rest/v1/offers?on_conflict=slug`, {
      method: 'POST',
      headers: {
        ...sbHeaders,
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify([
        {
          title: `${attr.name} - Tours & Tickets (KKday)`,
          slug: offerSlug,
          description: 'Compare packages, day tours & instant e-tickets on KKday',
          offer_type: 'deal',
          coupon_code: null,
          destination_url: safeUrl.toString(),
          brand_id: brandId,
          source_network: 'travelpayouts',
          external_offer_id: `tp_kkday_${attr.slug}`,
          expires_at: null,
          is_verified: true,
          is_active: true,
          last_verified_at: nowIso,
          updated_at: nowIso,
        },
      ]),
    });

    if (!offerRes.ok) continue;
    const offerRows = (await offerRes.json()) as Array<{ id: string }>;
    const offerId = offerRows[0]?.id;
    if (!offerId) continue;

    const tierName = 'Tours, Tickets & Passes';
    const dealLookup = await fetch(
      `${sb.url}/rest/v1/attraction_partner_deals?attraction_id=eq.${attr.id}&brand_id=eq.${brandId}&select=id&limit=1`,
      { headers: sbHeaders, cache: 'no-store' }
    );
    const existingDeals = dealLookup.ok
      ? ((await dealLookup.json()) as Array<{ id: string }>)
      : [];

    const dealPayload = {
      attraction_id: attr.id,
      brand_id: brandId,
      offer_id: offerId,
      partner_type: 'affiliate',
      ticket_tier_name: tierName,
      original_price: null,
      deal_price: null,
      currency: 'USD',
      coupon_code: null,
      deal_summary: 'Compare packages & instant e-tickets on KKday',
      is_card_specific: false,
      card_exclusive_note: null,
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
      await fetch(`${sb.url}/rest/v1/attraction_partner_deals`, {
        method: 'POST',
        headers: { ...sbHeaders, Prefer: 'return=minimal' },
        body: JSON.stringify([dealPayload]),
      });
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
    provider: 'kkday',
    totalAttractions: attractions.length,
    newlyGeneratedLinks: partnerUrlByAttractionId.size,
    synced,
  });
}