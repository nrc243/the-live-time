import { unstable_cache } from 'next/cache';
import type {
  BankProductItem,
  BankingInstitutionItem,
} from '@/lib/banking-types';

const BANKING_COLUMNS = [
  'id',
  'name',
  'slug',
  'bank_category',
  'is_scheduled',
  'is_digital_only',
  'is_zero_balance',
  'head_office',
  'approx_customers',
  'branches_count',
  'branches_display',
  'founded_year',
  'rating',
  'interest_rate_max',
  'interest_rate_label',
  'min_balance_amount',
  'min_balance_label',
  'hero_product_name',
  'hero_product_summary',
  'hero_product_perks',
  'products_offered',
  'key_highlights',
  'bank_trivia',
  'logo_url',
  'website_url',
  'affiliate_url',
  'badge_text',
  'click_count',
  'is_featured',
  'is_active',
  'sort_order',
  'created_at',
  'updated_at',
].join(',');

export function resolveBankingSupabaseConfig(): { url: string; key: string } {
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

function toStringArray(val: unknown): string[] {
  return Array.isArray(val) ? val.map(String).filter(Boolean) : [];
}

function toProductsArray(val: unknown): BankProductItem[] {
  if (!Array.isArray(val)) return [];
  const items: BankProductItem[] = [];
  for (const entry of val) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const name = String(rec.name || '').trim();
    if (!name) continue;
    items.push({
      category: String(rec.category || 'Banking Product').trim(),
      name,
      highlight: String(rec.highlight || '').trim(),
      ...(rec.applyUrl ? { applyUrl: String(rec.applyUrl).trim() } : {}),
    });
  }
  return items;
}

export function mapBankingRow(
  r: Record<string, unknown>
): BankingInstitutionItem {
  return {
    id: String(r.id || ''),
    name: String(r.name || ''),
    slug: String(r.slug || ''),
    bankCategory: String(r.bank_category || 'Private Bank'),
    isScheduled: r.is_scheduled !== false,
    isDigitalOnly: Boolean(r.is_digital_only),
    isZeroBalance: Boolean(r.is_zero_balance),
    headOffice: String(r.head_office || ''),
    approxCustomers: r.approx_customers ? String(r.approx_customers) : null,
    branchesCount: Number(r.branches_count || 0),
    branchesDisplay: r.branches_display ? String(r.branches_display) : null,
    foundedYear:
      r.founded_year !== null && r.founded_year !== undefined
        ? Number(r.founded_year)
        : null,
    rating: Number(r.rating || 4.4),
    interestRateMax: Number(r.interest_rate_max || 3.5),
    interestRateLabel: String(r.interest_rate_label || 'Up to 3.50% p.a.'),
    minBalanceAmount: Number(r.min_balance_amount || 0),
    minBalanceLabel: String(r.min_balance_label || '₹0 (Zero Balance)'),
    heroProductName: String(r.hero_product_name || 'Digital Savings Account'),
    heroProductSummary: r.hero_product_summary
      ? String(r.hero_product_summary)
      : null,
    heroProductPerks: toStringArray(r.hero_product_perks),
    productsOffered: toProductsArray(r.products_offered),
    keyHighlights: toStringArray(r.key_highlights),
    bankTrivia: r.bank_trivia ? String(r.bank_trivia) : null,
    logoUrl: r.logo_url ? String(r.logo_url) : null,
    websiteUrl: r.website_url ? String(r.website_url) : null,
    affiliateUrl: r.affiliate_url ? String(r.affiliate_url) : null,
    badgeText: r.badge_text ? String(r.badge_text) : null,
    clickCount: Number(r.click_count || 0),
    isFeatured: Boolean(r.is_featured),
    isActive: r.is_active !== false,
    sortOrder: Number(r.sort_order || 0),
    createdAt: String(r.created_at || new Date().toISOString()),
    updatedAt: String(r.updated_at || new Date().toISOString()),
  };
}

const memoryCache = new Map<
  string,
  { expiresAt: number; data: BankingInstitutionItem[] }
>();
const inFlight = new Map<string, Promise<BankingInstitutionItem[]>>();
const TTL_MS = 15 * 60 * 1000;

async function fetchBankingList(
  endpoint: string,
  headers: HeadersInit
): Promise<BankingInstitutionItem[]> {
  const now = Date.now();
  const hit = memoryCache.get(endpoint);
  if (hit && hit.expiresAt > now) {
    return hit.data;
  }

  const existing = inFlight.get(endpoint);
  if (existing) {
    return existing;
  }

  const task = (async () => {
    try {
      const res = await fetch(endpoint, {
        headers,
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        throw new Error(`Supabase banking error ${res.status}`);
      }
      const raw = await res.json();
      const mapped = Array.isArray(raw)
        ? (raw as Array<Record<string, unknown>>).map(mapBankingRow)
        : [];
      memoryCache.set(endpoint, {
        expiresAt: Date.now() + TTL_MS,
        data: mapped,
      });
      return mapped;
    } catch (err) {
      if (hit) {
        return hit.data;
      }
      throw err;
    } finally {
      inFlight.delete(endpoint);
    }
  })();

  inFlight.set(endpoint, task);
  return task;
}

const getPublicBanksCached = unstable_cache(
  async (): Promise<BankingInstitutionItem[]> => {
    const { url, key } = resolveBankingSupabaseConfig();
    const endpoint = `${url}/rest/v1/banking_institutions?is_active=eq.true&select=${BANKING_COLUMNS}&order=is_featured.desc,sort_order.asc,name.asc`;
    return fetchBankingList(endpoint, {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Range: '0-499',
    });
  },
  ['banking-public-list-v2'],
  { revalidate: 3600, tags: ['banking-institutions'] }
);

export async function getPublicBanks(): Promise<BankingInstitutionItem[]> {
  try {
    return await getPublicBanksCached();
  } catch {
    return [];
  }
}

export async function getPublicBankBySlug(
  slug: string
): Promise<BankingInstitutionItem | null> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;
  const banks = await getPublicBanks();
  return banks.find((b) => b.slug === cleanSlug) ?? null;
}