export type ShortEntityType = 'attraction' | 'bank' | 'card' | 'article';

export interface ShortEntityInfo {
  type: ShortEntityType;
  prefix: 'a' | 'b' | 'c' | 'r';
  number: number;
  shortCode: string;
  slug: string;
  canonicalPath: string;
  shortUrl: string;
}

interface SlugRow {
  id: string;
  slug: string | null;
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    '';
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    '';
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ''), key };
}

async function fetchOrderedSlugRows(
  table: string,
  extraFilter = ''
): Promise<SlugRow[]> {
  const cfg = getSupabaseConfig();
  if (!cfg) return [];

  const query = `${table}?is_active=eq.true${extraFilter}&select=id,slug&order=id.asc`;
  const res = await fetch(`${cfg.url}/rest/v1/${query}`, {
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
    },
    cache: 'no-store',
  }).catch(() => null);

  if (!res || !res.ok) return [];
  const data = (await res.json().catch(() => [])) as SlugRow[];
  return Array.isArray(data) ? data.filter((r) => Boolean(r.slug)) : [];
}

export function buildCanonicalPath(
  type: ShortEntityType,
  slug: string,
  locale = 'en'
): string {
  const cleanSlug = encodeURIComponent(slug);
  switch (type) {
    case 'attraction':
      return `/${locale}/attractions/${cleanSlug}`;
    case 'bank':
      return `/${locale}/banking/${cleanSlug}`;
    case 'card':
      return `/${locale}/credit-cards/${cleanSlug}`;
    case 'article':
      return `/${locale}/aviation/articles/${cleanSlug}`;
  }
}

export function formatShortUrl(shortCode: string, origin?: string): string {
  const base = (origin || process.env.NEXT_PUBLIC_SITE_URL || 'https://thelivetime.com')
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/+$/, '');
  return `${base}/${shortCode}`;
}

export async function getShortInfoBySlug(
  type: ShortEntityType,
  slug: string,
  locale = 'en'
): Promise<ShortEntityInfo | null> {
  const prefixMap: Record<ShortEntityType, 'a' | 'b' | 'c' | 'r'> = {
    attraction: 'a',
    bank: 'b',
    card: 'c',
    article: 'r',
  };
  const tableMap: Record<ShortEntityType, string> = {
    attraction: 'attractions',
    bank: 'banking_institutions',
    card: 'credit_cards',
    article: 'articles',
  };

  const rows = await fetchOrderedSlugRows(tableMap[type]);
  const index = rows.findIndex((r) => r.slug === slug);
  if (index === -1) return null;

  const number = index + 1;
  const prefix = prefixMap[type];
  const shortCode = `${prefix}${number}`;

  return {
    type,
    prefix,
    number,
    shortCode,
    slug,
    canonicalPath: buildCanonicalPath(type, slug, locale),
    shortUrl: formatShortUrl(shortCode),
  };
}

export async function resolveShortCode(
  rawCode: string,
  locale = 'en'
): Promise<ShortEntityInfo | null> {
  const match = rawCode.trim().toLowerCase().match(/^(a|b|c|r)(\d+)$/);
  if (!match) return null;

  const prefix = match[1] as 'a' | 'b' | 'c' | 'r';
  const num = Number(match[2]);
  if (!Number.isInteger(num) || num < 1) return null;

  const typeMap: Record<'a' | 'b' | 'c' | 'r', ShortEntityType> = {
    a: 'attraction',
    b: 'bank',
    c: 'card',
    r: 'article',
  };
  const tableMap: Record<'a' | 'b' | 'c' | 'r', string> = {
    a: 'attractions',
    b: 'banking_institutions',
    c: 'credit_cards',
    r: 'articles',
  };

  const type = typeMap[prefix];
  const rows = await fetchOrderedSlugRows(tableMap[prefix]);
  const row = rows[num - 1];
  if (!row?.slug) return null;

  return {
    type,
    prefix,
    number: num,
    shortCode: `${prefix}${num}`,
    slug: row.slug,
    canonicalPath: buildCanonicalPath(type, row.slug, locale),
    shortUrl: formatShortUrl(`${prefix}${num}`),
  };
}