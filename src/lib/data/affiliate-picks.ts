import { connection } from 'next/server';
import type { AffiliatePickItem } from '@/lib/affiliate-categories';

interface AffiliatePickRow {
  id: string;
  title: string;
  category: string;
  merchant_name: string;
  description: string | null;
  badge_text: string | null;
  price_label: string | null;
  numeric_price: string | number | null;
  currency: string | null;
  image_url: string | null;
  destination_url: string;
  coupon_code: string | null;
  tags: unknown;
  is_featured: boolean | null;
  is_active: boolean | null;
  sort_order: number | null;
  click_count: number | null;
  created_at: string | null;
  updated_at: string | null;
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
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';

  if (!url || !key) {
    throw new Error('Supabase URL or API key is missing in environment');
  }

  return { url, key };
}

function parseTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  return [];
}

export function mapPickRow(row: AffiliatePickRow): AffiliatePickItem {
  const hasNumPrice =
    row.numeric_price !== null &&
    row.numeric_price !== undefined &&
    row.numeric_price !== '' &&
    !Number.isNaN(Number(row.numeric_price));

  return {
    id: row.id,
    title: row.title,
    category: row.category,
    merchantName: row.merchant_name,
    description: row.description ?? null,
    badgeText: row.badge_text ?? null,
    priceLabel: row.price_label ?? null,
    numericPrice: hasNumPrice ? Number(row.numeric_price) : null,
    currency: (row.currency || 'INR').toUpperCase(),
    imageUrl: row.image_url ?? null,
    destinationUrl: row.destination_url,
    couponCode: row.coupon_code ?? null,
    tags: parseTags(row.tags),
    isFeatured: Boolean(row.is_featured),
    isActive: row.is_active !== false,
    sortOrder: Number(row.sort_order ?? 0),
    clickCount: Number(row.click_count ?? 0),
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

export async function getActiveAffiliatePicks(): Promise<AffiliatePickItem[]> {
  await connection();
  const { url, key } = resolveSupabaseConfig();

  const res = await fetch(
    `${url}/rest/v1/affiliate_picks?is_active=eq.true&select=*&order=is_featured.desc,sort_order.asc,created_at.desc`,
    {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Range: '0-999',
      },
      next: { revalidate: 3600 },
    }
  );

  if (!res.ok) {
    return [];
  }

  const rows = (await res.json()) as AffiliatePickRow[];
  return Array.isArray(rows) ? rows.map(mapPickRow) : [];
}