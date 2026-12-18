import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  hasAdminSessionOrCron,
  isValidUuid,
  sanitizePlainText,
} from '@/lib/security';
import { mapPickRow } from '@/lib/data/affiliate-picks';
import { revalidateTag } from 'next/cache';

const PickPayloadSchema = z.object({
  title: z.string().min(2).max(200),
  category: z.string().min(2).max(80),
  merchantName: z.string().min(1).max(100),
  description: z.string().max(1000).optional().nullable(),
  badgeText: z.string().max(60).optional().nullable(),
  priceLabel: z.string().max(60).optional().nullable(),
  numericPrice: z.number().nonnegative().optional().nullable(),
  currency: z.string().min(3).max(5).default('INR'),
  imageUrl: z.string().max(1000).optional().nullable(),
  destinationUrl: z.string().url().max(2000),
  couponCode: z.string().max(60).optional().nullable(),
  tags: z.array(z.string().max(50)).max(15).default([]),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

const PatchPickSchema = PickPayloadSchema.partial().extend({
  id: z.string().uuid(),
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

function validateHttpsUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function toCategorySlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

async function fetchAllPicks(url: string, key: string) {
  const res = await fetch(
    `${url}/rest/v1/affiliate_picks?select=*&order=is_featured.desc,sort_order.asc,created_at.desc`,
    {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Range: '0-999',
      },
      cache: 'no-store',
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch affiliate picks: ${await res.text()}`);
  }
  const rows = await res.json();
  return Array.isArray(rows) ? rows.map(mapPickRow) : [];
}

export async function GET(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { url, key } = resolveSupabaseRestConfig();
    const picks = await fetchAllPicks(url, key);
    return NextResponse.json({ picks });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load picks';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = PickPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const safeDestUrl = validateHttpsUrl(parsed.data.destinationUrl);
  if (!safeDestUrl) {
    return NextResponse.json(
      { error: 'Destination URL must be a valid HTTPS link.' },
      { status: 400 }
    );
  }

  const safeImageUrl = parsed.data.imageUrl
    ? validateHttpsUrl(parsed.data.imageUrl)
    : null;

  const { url, key } = resolveSupabaseRestConfig();
  const nowIso = new Date().toISOString();

  const insertPayload = {
    title: sanitizePlainText(parsed.data.title),
    category: toCategorySlug(parsed.data.category) || 'everyday-essentials',
    merchant_name: sanitizePlainText(parsed.data.merchantName),
    description: parsed.data.description
      ? sanitizePlainText(parsed.data.description)
      : null,
    badge_text: parsed.data.badgeText
      ? sanitizePlainText(parsed.data.badgeText)
      : null,
    price_label: parsed.data.priceLabel
      ? sanitizePlainText(parsed.data.priceLabel)
      : null,
    numeric_price:
      typeof parsed.data.numericPrice === 'number'
        ? parsed.data.numericPrice
        : null,
    currency: sanitizePlainText(parsed.data.currency).toUpperCase() || 'INR',
    image_url: safeImageUrl,
    destination_url: safeDestUrl,
    coupon_code: parsed.data.couponCode
      ? sanitizePlainText(parsed.data.couponCode).toUpperCase()
      : null,
    tags: parsed.data.tags.map((t) => sanitizePlainText(t)).filter(Boolean),
    is_featured: parsed.data.isFeatured,
    is_active: parsed.data.isActive,
    sort_order: parsed.data.sortOrder,
    updated_at: nowIso,
  };

  const res = await fetch(`${url}/rest/v1/affiliate_picks`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify([insertPayload]),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: `Insert failed: ${await res.text()}` },
      { status: 500 }
    );
  }
  revalidateTag('affiliate-picks', 'max');
  const picks = await fetchAllPicks(url, key);
  return NextResponse.json({ ok: true, picks });
}

export async function PATCH(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = PatchPickSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const { id, ...rest } = parsed.data;
  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (rest.title !== undefined) updatePayload.title = sanitizePlainText(rest.title);
  if (rest.category !== undefined) {
    updatePayload.category = toCategorySlug(rest.category) || 'everyday-essentials';
  }
  if (rest.merchantName !== undefined) {
    updatePayload.merchant_name = sanitizePlainText(rest.merchantName);
  }
  if (rest.description !== undefined) {
    updatePayload.description = rest.description
      ? sanitizePlainText(rest.description)
      : null;
  }
  if (rest.badgeText !== undefined) {
    updatePayload.badge_text = rest.badgeText
      ? sanitizePlainText(rest.badgeText)
      : null;
  }
  if (rest.priceLabel !== undefined) {
    updatePayload.price_label = rest.priceLabel
      ? sanitizePlainText(rest.priceLabel)
      : null;
  }
  if (rest.numericPrice !== undefined) {
    updatePayload.numeric_price = rest.numericPrice;
  }
  if (rest.currency !== undefined) {
    updatePayload.currency = sanitizePlainText(rest.currency).toUpperCase();
  }
  if (rest.imageUrl !== undefined) {
    updatePayload.image_url = rest.imageUrl ? validateHttpsUrl(rest.imageUrl) : null;
  }
  if (rest.destinationUrl !== undefined) {
    const safeUrl = validateHttpsUrl(rest.destinationUrl);
    if (!safeUrl) {
      return NextResponse.json(
        { error: 'Destination URL must be a valid HTTPS link.' },
        { status: 400 }
      );
    }
    updatePayload.destination_url = safeUrl;
  }
  if (rest.couponCode !== undefined) {
    updatePayload.coupon_code = rest.couponCode
      ? sanitizePlainText(rest.couponCode).toUpperCase()
      : null;
  }
  if (rest.tags !== undefined) {
    updatePayload.tags = rest.tags.map((t) => sanitizePlainText(t)).filter(Boolean);
  }
  if (rest.isFeatured !== undefined) updatePayload.is_featured = rest.isFeatured;
  if (rest.isActive !== undefined) updatePayload.is_active = rest.isActive;
  if (rest.sortOrder !== undefined) updatePayload.sort_order = rest.sortOrder;

  const { url, key } = resolveSupabaseRestConfig();
  const res = await fetch(`${url}/rest/v1/affiliate_picks?id=eq.${id}`, {
    method: 'PATCH',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(updatePayload),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: `Update failed: ${await res.text()}` },
      { status: 500 }
    );
  }
  revalidateTag('affiliate-picks', 'max');
  const picks = await fetchAllPicks(url, key);
  return NextResponse.json({ ok: true, picks });
}

export async function DELETE(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id') || '';
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: 'Invalid or missing id' }, { status: 400 });
  }

  const { url, key } = resolveSupabaseRestConfig();
  const res = await fetch(`${url}/rest/v1/affiliate_picks?id=eq.${id}`, {
    method: 'DELETE',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Prefer: 'return=minimal',
    },
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: `Delete failed: ${await res.text()}` },
      { status: 500 }
    );
  }
  revalidateTag('affiliate-picks', 'max');
  const picks = await fetchAllPicks(url, key);
  return NextResponse.json({ ok: true, picks });
}