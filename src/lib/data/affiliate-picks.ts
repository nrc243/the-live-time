import picksSnapshot from '@/data/affiliate-picks.json';

export interface AffiliatePickSnapshotRow {
  id: string;
  title: string;
  category?: string | null;
  merchant_name?: string | null;
  description?: string | null;
  badge_text?: string | null;
  price_label?: string | null;
  numeric_price?: number | null;
  currency?: string | null;
  image_url?: string | null;
  destination_url?: string | null;
  affiliate_url?: string | null;
  coupon_code?: string | null;
  tags?: string[] | null;
  is_featured?: boolean;
  is_active?: boolean;
  sort_order?: number | null;
  click_count?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
}

let cachedPicks: AffiliatePickSnapshotRow[] | null = null;

export async function getPublicAffiliatePicks(): Promise<AffiliatePickSnapshotRow[]> {
  if (cachedPicks) return cachedPicks;

  const rows = Array.isArray(picksSnapshot)
    ? (picksSnapshot as AffiliatePickSnapshotRow[])
    : [];

  cachedPicks = rows
    .filter((r) => r && r.id && r.is_active !== false)
    .sort(
      (a, b) =>
        Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)) ||
        Number(a.sort_order ?? 999) - Number(b.sort_order ?? 999) ||
        String(b.created_at || '').localeCompare(String(a.created_at || ''))
    );

  return cachedPicks;
}

export function mapPickRow(r: Record<string, unknown>): AffiliatePickSnapshotRow {
  return {
    id: String(r.id || ''),
    title: String(r.title || ''),
    category: r.category ? String(r.category) : null,
    merchant_name: r.merchant_name ? String(r.merchant_name) : null,
    description: r.description ? String(r.description) : null,
    badge_text: r.badge_text ? String(r.badge_text) : null,
    price_label: r.price_label ? String(r.price_label) : null,
    numeric_price:
      r.numeric_price !== null && r.numeric_price !== undefined
        ? Number(r.numeric_price)
        : null,
    currency: r.currency ? String(r.currency) : 'INR',
    image_url: r.image_url ? String(r.image_url) : null,
    destination_url: r.destination_url ? String(r.destination_url) : null,
    affiliate_url: r.affiliate_url ? String(r.affiliate_url) : null,
    coupon_code: r.coupon_code ? String(r.coupon_code) : null,
    tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
    is_featured: Boolean(r.is_featured),
    is_active: r.is_active !== false,
    sort_order:
      r.sort_order !== null && r.sort_order !== undefined
        ? Number(r.sort_order)
        : null,
    click_count: Number(r.click_count || 0),
    created_at: r.created_at ? String(r.created_at) : null,
    updated_at: r.updated_at ? String(r.updated_at) : null,
  };
}

export async function getActiveAffiliatePicks(): Promise<AffiliatePickSnapshotRow[]> {
  return getPublicAffiliatePicks();
}
