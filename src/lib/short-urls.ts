import attractionsJson from '@/data/attractions.json';

export type ShortEntityType = 'attraction' | 'bank' | 'card' | 'article';

export interface ShortEntityInfo {
  type: ShortEntityType;
  prefix: 'a' | 'b' | 'c' | 'r';
  number: number;
  shortCode: string;
  slug: string;
  title: string;
  description: string;
  imageUrl?: string | null;
  canonicalPath: string;
  shortUrl: string;
}

interface EntityRow {
  id: string;
  slug?: string | null;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  summary?: string | null;
  city?: string | null;
  country?: string | null;
  issuer_bank?: string | null;
  best_used_for?: string | null;
  interest_rate_label?: string | null;
  bank_category?: string | null;
  cover_image_url?: string | null;
  image_url?: string | null;
}

function getStaticAttractionRows(): EntityRow[] {
  if (!Array.isArray(attractionsJson)) return [];
  return (attractionsJson as EntityRow[]).filter((r) => Boolean(r?.slug));
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const explicit =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    process.env.SUPABASE_PROJECT_URL ||
    '';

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
    process.env.SUPABASE_ANON_KEY ||
    '';

  if (!url || !key) return null;
  return { url, key };
}

async function fetchOrderedRows(
  table: string,
  selectCols: string
): Promise<EntityRow[]> {
  if (table === 'attractions') {
    return getStaticAttractionRows();
  }

  const cfg = getSupabaseConfig();
  if (!cfg) return [];

  const baseHeaders = {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
    Range: '0-999',
  };

  const candidates = [
    ...(table !== 'articles'
      ? [
          `${table}?is_active=eq.true&select=${selectCols}&order=created_at.asc,id.asc`,
          `${table}?is_active=eq.true&select=${selectCols}&order=id.asc`,
        ]
      : []),
    `${table}?select=${selectCols}&order=id.asc`,
  ];

  for (const query of candidates) {
    const res = await fetch(`${cfg.url}/rest/v1/${query}`, {
      headers: baseHeaders,
      cache: 'no-store',
    }).catch(() => null);

    if (res && res.ok) {
      const data = (await res.json().catch(() => [])) as EntityRow[];
      if (Array.isArray(data)) {
        return data.filter((r) => Boolean(r.slug));
      }
    }
  }

  return [];
}

function buildPreviewMeta(type: ShortEntityType, row: EntityRow): {
  title: string;
  description: string;
  imageUrl: string | null;
} {
  const rawTitle = (row.name || row.title || 'The Live Time').trim();
  if (type === 'attraction') {
    const place = [row.city, row.country].filter(Boolean).join(', ');
    return {
      title: place
        ? `${rawTitle} (${place}) — Ticket Deals & Promo Codes`
        : rawTitle,
      description:
        row.description?.trim() ||
        `Compare live ticket prices, Klook & Viator promo codes, and bank discounts for ${rawTitle}.`,
      imageUrl: row.image_url || row.cover_image_url || null,
    };
  }
  if (type === 'bank') {
    return {
      title: `${rawTitle} — Savings Rates, Products & Offers`,
      description:
        [row.bank_category, row.interest_rate_label, row.description]
          .filter(Boolean)
          .join(' • ') ||
        `Explore ${rawTitle} savings interest rates, minimum balance, and banking perks.`,
      imageUrl: row.image_url || null,
    };
  }
  if (type === 'card') {
    return {
      title: `${rawTitle} — Rewards, Fee Waiver & Perks`,
      description:
        [row.issuer_bank, row.best_used_for, row.description]
          .filter(Boolean)
          .join(' • ') ||
        `Compare ${rawTitle} reward rates, annual fee offset spend, and travel perks.`,
      imageUrl: row.image_url || null,
    };
  }
  return {
    title: rawTitle,
    description:
      row.summary?.trim() ||
      row.description?.trim() ||
      `Read ${rawTitle} on The Live Time.`,
    imageUrl: row.cover_image_url || row.image_url || null,
  };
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
      return `/${locale}/articles/${cleanSlug}`;
  }
}

export function formatShortUrl(shortCode: string): string {
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://thelivetime.com'
  )
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/+$/, '');
  return `${base}/${shortCode}`;
}

const ENTITY_CONFIG: Record<
  ShortEntityType,
  { prefix: 'a' | 'b' | 'c' | 'r'; table: string; select: string }
> = {
  attraction: {
    prefix: 'a',
    table: 'attractions',
    select: 'id,slug,name,description,city,country',
  },
  bank: {
    prefix: 'b',
    table: 'banking_institutions',
    select: 'id,slug,name,bank_category,interest_rate_label',
  },
  card: {
    prefix: 'c',
    table: 'credit_cards',
    select: 'id,slug,name,issuer_bank,best_used_for',
  },
  article: {
    prefix: 'r',
    table: 'articles',
    select: 'id,slug,title,cover_image_url',
  },
};

export async function getShortInfoBySlug(
  type: ShortEntityType,
  slug: string,
  locale = 'en'
): Promise<ShortEntityInfo | null> {
  const cfg = ENTITY_CONFIG[type];
  const rows = await fetchOrderedRows(cfg.table, cfg.select);
  const index = rows.findIndex((r) => r.slug === slug);
  if (index === -1) return null;

  const row = rows[index];
  const number = index + 1;
  const shortCode = `${cfg.prefix}${number}`;
  const meta = buildPreviewMeta(type, row);

  return {
    type,
    prefix: cfg.prefix,
    number,
    shortCode,
    slug,
    title: meta.title,
    description: meta.description,
    imageUrl: meta.imageUrl,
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

  const type = typeMap[prefix];
  const cfg = ENTITY_CONFIG[type];
  const rows = await fetchOrderedRows(cfg.table, cfg.select);
  const row = rows[num - 1];
  if (!row?.slug) return null;

  const meta = buildPreviewMeta(type, row);

  return {
    type,
    prefix,
    number: num,
    shortCode: `${prefix}${num}`,
    slug: row.slug,
    title: meta.title,
    description: meta.description,
    imageUrl: meta.imageUrl,
    canonicalPath: buildCanonicalPath(type, row.slug, locale),
    shortUrl: formatShortUrl(`${prefix}${num}`),
  };
}