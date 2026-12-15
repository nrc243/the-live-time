import crypto from 'node:crypto';
import { hasAdminSessionOrCron } from '@/lib/security';
import { NextResponse } from 'next/server';

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';

  const a = Buffer.from(token);
  const b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function resolveSupabaseConfig(): { url: string; key: string } {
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
    '';

  if (!url || !key) {
    throw new Error('Supabase URL or service role key missing in environment');
  }

  return { url, key };
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { url, key } = resolveSupabaseConfig();
    const headers = {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Range: '0-999',
    };

    const [attrRes, dealsRes, offersRes, brandsRes] = await Promise.all([
      fetch(
        `${url}/rest/v1/attractions?select=id,name,slug,attraction_type,city,country,description,rating,is_active,is_featured,updated_at&order=updated_at.desc`,
        { headers, cache: 'no-store' }
      ),
      fetch(
        `${url}/rest/v1/attraction_partner_deals?select=id,attraction_id,brand_id,offer_id,partner_type,ticket_tier_name,deal_price,currency,deal_summary,is_active`,
        { headers, cache: 'no-store' }
      ),
      fetch(
        `${url}/rest/v1/offers?select=id,click_count,destination_url`,
        { headers, cache: 'no-store' }
      ),
      fetch(
        `${url}/rest/v1/brands?select=id,name,slug`,
        { headers, cache: 'no-store' }
      ),
    ]);

    if (!attrRes.ok || !dealsRes.ok || !offersRes.ok || !brandsRes.ok) {
      return NextResponse.json(
        { error: 'Failed to load attractions from Supabase' },
        { status: 500 }
      );
    }

    const [attractions, deals, offers, brands] = await Promise.all([
      attrRes.json(),
      dealsRes.json(),
      offersRes.json(),
      brandsRes.json(),
    ]);

    const offerMap = new Map<string, { click_count: number; destination_url: string | null }>(
      (offers as Array<{ id: string; click_count: number | null; destination_url: string | null }>).map(
        (o) => [
          o.id,
          {
            click_count: Number(o.click_count ?? 0),
            destination_url: o.destination_url ?? null,
          },
        ]
      )
    );
    const brandMap = new Map<string, { name: string; slug: string }>(
      (brands as Array<{ id: string; name: string; slug: string }>).map((b) => [
        b.id,
        { name: b.name, slug: b.slug },
      ])
    );

    const dealsByAttr = new Map<
      string,
      Array<{
        id: string;
        offer_id: string;
        partner_name: string;
        partner_slug: string;
        partner_type: string | null;
        ticket_tier_name: string;
        deal_price: number | null;
        currency: string;
        deal_summary: string | null;
        is_active: boolean;
        click_count: number;
        destination_url: string | null;
      }>
    >();

    for (const d of deals as Array<{
      id: string;
      attraction_id: string;
      brand_id: string;
      offer_id: string;
      partner_type: string | null;
      ticket_tier_name: string;
      deal_price: string | number | null;
      currency: string | null;
      deal_summary: string | null;
      is_active: boolean;
    }>) {
      const brand = brandMap.get(d.brand_id) ?? {
        name: 'Partner',
        slug: 'partner',
      };
      const offer = offerMap.get(d.offer_id) ?? {
        click_count: 0,
        destination_url: null,
      };
      const list = dealsByAttr.get(d.attraction_id) ?? [];
      list.push({
        id: d.id,
        offer_id: d.offer_id,
        partner_name: brand.name,
        partner_slug: brand.slug,
        partner_type: d.partner_type ?? null,
        ticket_tier_name: d.ticket_tier_name,
        deal_price:
          d.deal_price !== null && d.deal_price !== '' && !Number.isNaN(Number(d.deal_price))
            ? Number(d.deal_price)
            : null,
        currency: (d.currency || 'USD').toUpperCase(),
        deal_summary: d.deal_summary ?? null,
        is_active: Boolean(d.is_active),
        click_count: offer.click_count,
        destination_url: offer.destination_url,
      });
      dealsByAttr.set(d.attraction_id, list);
    }

    const items = (
      attractions as Array<{
        id: string;
        name: string;
        slug: string;
        attraction_type: string;
        city: string;
        country: string;
        description: string | null;
        rating: string | number | null;
        is_active: boolean;
        is_featured: boolean;
      }>
    ).map((a) => {
      const attrDeals = dealsByAttr.get(a.id) ?? [];
      const totalClicks = attrDeals.reduce((sum, x) => sum + x.click_count, 0);
      return {
        id: a.id,
        name: a.name,
        slug: a.slug,
        attractionType: a.attraction_type,
        city: a.city,
        country: a.country,
        description: a.description ?? '',
        rating: a.rating !== null && a.rating !== undefined ? String(a.rating) : '',
        isActive: Boolean(a.is_active),
        isFeatured: Boolean(a.is_featured),
        totalClicks,
        deals: attrDeals,
      };
    });

    return NextResponse.json({ items });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load attractions';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { url, key } = resolveSupabaseConfig();
    const headers = {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    };

    if (body?.attractionId) {
      const patchPayload: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (typeof body.isActive === 'boolean') {
        patchPayload.is_active = body.isActive;
      }
      if (typeof body.isFeatured === 'boolean') {
        patchPayload.is_featured = body.isFeatured;
      }
      if (typeof body.description === 'string') {
        patchPayload.description = body.description.trim() || null;
      }
      if (typeof body.rating === 'string' || typeof body.rating === 'number') {
        const trimmed = String(body.rating).trim();
        patchPayload.rating = trimmed === '' ? null : trimmed;
      }

      const res = await fetch(
        `${url}/rest/v1/attractions?id=eq.${encodeURIComponent(String(body.attractionId))}`,
        {
          method: 'PATCH',
          headers,
          body: JSON.stringify(patchPayload),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        return NextResponse.json({ error: errText }, { status: 500 });
      }
    }

    if (body?.dealId) {
      const priceNum =
        body.overridePrice === null ||
        body.overridePrice === '' ||
        body.overridePrice === undefined
          ? null
          : Number(body.overridePrice);

      if (priceNum !== null && (!Number.isFinite(priceNum) || priceNum < 0)) {
        return NextResponse.json(
          { error: 'Invalid override price' },
          { status: 400 }
        );
      }

      const dealPatch: Record<string, unknown> = {};
      if (priceNum !== null) {
        dealPatch.deal_price = priceNum;
        dealPatch.partner_type = 'manual';
        if (typeof body.overrideCurrency === 'string' && body.overrideCurrency.trim()) {
          dealPatch.currency = body.overrideCurrency.trim().toUpperCase();
        }
        dealPatch.deal_summary =
          typeof body.dealSummary === 'string' && body.dealSummary.trim()
            ? body.dealSummary.trim()
            : 'Manual admin price override';
      } else if (body.clearManualOverride) {
        dealPatch.partner_type = null;
      }

      if (Object.keys(dealPatch).length > 0) {
        const dRes = await fetch(
          `${url}/rest/v1/attraction_partner_deals?id=eq.${encodeURIComponent(String(body.dealId))}`,
          {
            method: 'PATCH',
            headers,
            body: JSON.stringify(dealPatch),
          }
        );
        if (!dRes.ok) {
          const errText = await dRes.text();
          return NextResponse.json({ error: errText }, { status: 500 });
        }
      }

      if (body?.offerId && typeof body?.destinationUrl === 'string') {
        const trimmedUrl = body.destinationUrl.trim();
        if (trimmedUrl) {
          try {
            const u = new URL(trimmedUrl);
            if (u.protocol === 'https:') {
              await fetch(
                `${url}/rest/v1/offers?id=eq.${encodeURIComponent(String(body.offerId))}`,
                {
                  method: 'PATCH',
                  headers,
                  body: JSON.stringify({ destination_url: u.toString() }),
                }
              );
            }
          } catch {
            // Ignore malformed URL input
          }
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Update failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}