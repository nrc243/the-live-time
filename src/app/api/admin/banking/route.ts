import { NextResponse } from 'next/server';
import {
  hasAdminSessionOrCron,
  isValidUuid,
  sanitizePlainText,
} from '@/lib/security';
import {
  mapBankingRow,
  resolveBankingSupabaseConfig,
} from '@/lib/data/banking';
import type { BankProductItem } from '@/lib/banking-types';
import { revalidateTag } from 'next/cache';

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 120);
}

function validateHttpsUrl(raw: unknown): string | null {
  if (!raw || typeof raw !== 'string') return null;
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

function parseStringList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => sanitizePlainText(String(x))).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/\r?\n|,/)
      .map((x) => sanitizePlainText(x))
      .filter(Boolean);
  }
  return [];
}

function parseProducts(raw: unknown): BankProductItem[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((item) => item && typeof item === 'object')
      .map((item) => {
        const rec = item as Record<string, unknown>;
        return {
          category: sanitizePlainText(String(rec.category || 'Banking Product')),
          name: sanitizePlainText(String(rec.name || '')),
          highlight: sanitizePlainText(String(rec.highlight || '')),
          ...(validateHttpsUrl(rec.applyUrl)
            ? { applyUrl: validateHttpsUrl(rec.applyUrl)! }
            : {}),
        };
      })
      .filter((p) => Boolean(p.name));
  }

  if (typeof raw === 'string') {
    // Line format: Category | Product Name | Highlight | Optional HTTPS URL
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|').map((p) => p.trim());
        const category = sanitizePlainText(parts[0] || 'Banking Product');
        const name = sanitizePlainText(parts[1] || parts[0] || '');
        const highlight = sanitizePlainText(parts[2] || '');
        const applyUrl = validateHttpsUrl(parts[3]);
        return {
          category,
          name,
          highlight,
          ...(applyUrl ? { applyUrl } : {}),
        };
      })
      .filter((p) => Boolean(p.name));
  }

  return [];
}

async function fetchAllBanksAdmin(url: string, key: string) {
  const res = await fetch(
    `${url}/rest/v1/banking_institutions?select=*&order=is_featured.desc,sort_order.asc,name.asc`,
    {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Range: '0-499',
      },
      cache: 'no-store',
    }
  );
  if (!res.ok) return [];
  const rows = (await res.json()) as Array<Record<string, unknown>>;
  return rows.map(mapBankingRow);
}

function buildBankRecord(
  data: Record<string, unknown>,
  isUpdate: boolean
): Record<string, unknown> {
  const record: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (!isUpdate || data.name !== undefined) {
    const name = sanitizePlainText(String(data.name || ''));
    record.name = name;
    if (!isUpdate || data.slug !== undefined) {
      record.slug =
        toSlug(String(data.slug || name)) || `bank-${Date.now()}`;
    }
  }
  if (!isUpdate || data.bankCategory !== undefined) {
    record.bank_category =
      sanitizePlainText(String(data.bankCategory || '')) || 'Private Bank';
  }
  if (!isUpdate || data.isScheduled !== undefined) {
    record.is_scheduled = data.isScheduled !== false;
  }
  if (!isUpdate || data.isDigitalOnly !== undefined) {
    record.is_digital_only = Boolean(data.isDigitalOnly);
  }
  if (!isUpdate || data.isZeroBalance !== undefined) {
    record.is_zero_balance = Boolean(data.isZeroBalance);
  }
  if (!isUpdate || data.headOffice !== undefined) {
    record.head_office =
      sanitizePlainText(String(data.headOffice || '')) || 'Mumbai, Maharashtra';
  }
  if (!isUpdate || data.approxCustomers !== undefined) {
    record.approx_customers = data.approxCustomers
      ? sanitizePlainText(String(data.approxCustomers))
      : null;
  }
  if (!isUpdate || data.branchesCount !== undefined) {
    record.branches_count = Math.max(0, Number(data.branchesCount || 0));
  }
  if (!isUpdate || data.branchesDisplay !== undefined) {
    record.branches_display = data.branchesDisplay
      ? sanitizePlainText(String(data.branchesDisplay))
      : null;
  }
  if (!isUpdate || data.foundedYear !== undefined) {
    record.founded_year =
      data.foundedYear !== null &&
        data.foundedYear !== '' &&
        !Number.isNaN(Number(data.foundedYear))
        ? Number(data.foundedYear)
        : null;
  }
  if (!isUpdate || data.rating !== undefined) {
    record.rating = Math.min(5, Math.max(1, Number(data.rating || 4.4)));
  }
  if (!isUpdate || data.interestRateMax !== undefined) {
    record.interest_rate_max = Math.max(
      0,
      Number(data.interestRateMax || 3.5)
    );
  }
  if (!isUpdate || data.interestRateLabel !== undefined) {
    record.interest_rate_label =
      sanitizePlainText(String(data.interestRateLabel || '')) ||
      'Up to 3.50% p.a.';
  }
  if (!isUpdate || data.minBalanceAmount !== undefined) {
    record.min_balance_amount = Math.max(
      0,
      Number(data.minBalanceAmount || 0)
    );
  }
  if (!isUpdate || data.minBalanceLabel !== undefined) {
    record.min_balance_label =
      sanitizePlainText(String(data.minBalanceLabel || '')) ||
      '₹0 (Zero Balance)';
  }
  if (!isUpdate || data.heroProductName !== undefined) {
    record.hero_product_name =
      sanitizePlainText(String(data.heroProductName || '')) ||
      'Digital Savings Account';
  }
  if (!isUpdate || data.heroProductSummary !== undefined) {
    record.hero_product_summary = data.heroProductSummary
      ? sanitizePlainText(String(data.heroProductSummary))
      : null;
  }
  if (!isUpdate || data.heroProductPerks !== undefined) {
    record.hero_product_perks = parseStringList(data.heroProductPerks);
  }
  if (!isUpdate || data.productsOffered !== undefined) {
    record.products_offered = parseProducts(data.productsOffered);
  }
  if (!isUpdate || data.keyHighlights !== undefined) {
    record.key_highlights = parseStringList(data.keyHighlights);
  }
  if (!isUpdate || data.bankTrivia !== undefined) {
    record.bank_trivia = data.bankTrivia
      ? sanitizePlainText(String(data.bankTrivia))
      : null;
  }
  if (!isUpdate || data.logoUrl !== undefined) {
    record.logo_url = validateHttpsUrl(data.logoUrl);
  }
  if (!isUpdate || data.websiteUrl !== undefined) {
    record.website_url = validateHttpsUrl(data.websiteUrl);
  }
  if (!isUpdate || data.affiliateUrl !== undefined) {
    record.affiliate_url = validateHttpsUrl(data.affiliateUrl);
  }
  if (!isUpdate || data.badgeText !== undefined) {
    record.badge_text = data.badgeText
      ? sanitizePlainText(String(data.badgeText))
      : null;
  }
  if (!isUpdate || data.isFeatured !== undefined) {
    record.is_featured = Boolean(data.isFeatured);
  }
  if (!isUpdate || data.isActive !== undefined) {
    record.is_active = data.isActive !== false;
  }
  if (!isUpdate || data.sortOrder !== undefined) {
    record.sort_order = Number(data.sortOrder || 0);
  }

  return record;
}

export async function GET(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { url, key } = resolveBankingSupabaseConfig();
    const banks = await fetchAllBanksAdmin(url, key);
    return NextResponse.json({ ok: true, banks });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load banks';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    data?: Record<string, unknown>;
  } | null;

  if (!body?.data?.name) {
    return NextResponse.json({ error: 'Bank name is required' }, { status: 400 });
  }

  const { url, key } = resolveBankingSupabaseConfig();
  const record = buildBankRecord(body.data, false);

  const res = await fetch(`${url}/rest/v1/banking_institutions`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify([record]),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: `Create failed: ${await res.text()}` },
      { status: 500 }
    );
  }
  revalidateTag('banking-institutions', 'max');
  const banks = await fetchAllBanksAdmin(url, key);
  return NextResponse.json({ ok: true, banks });
}

export async function PATCH(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    data?: Record<string, unknown>;
  } | null;

  const id = body?.id || '';
  if (!isValidUuid(id) || !body?.data) {
    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
  }

  const { url, key } = resolveBankingSupabaseConfig();
  const record = buildBankRecord(body.data, true);

  const res = await fetch(`${url}/rest/v1/banking_institutions?id=eq.${id}`, {
    method: 'PATCH',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(record),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: `Update failed: ${await res.text()}` },
      { status: 500 }
    );
  }
  revalidateTag('banking-institutions', 'max');
  const banks = await fetchAllBanksAdmin(url, key);
  return NextResponse.json({ ok: true, banks });
}

export async function DELETE(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id') || '';
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: 'Invalid bank id' }, { status: 400 });
  }

  const { url, key } = resolveBankingSupabaseConfig();
  const res = await fetch(`${url}/rest/v1/banking_institutions?id=eq.${id}`, {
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
  revalidateTag('banking-institutions', 'max');
  const banks = await fetchAllBanksAdmin(url, key);
  return NextResponse.json({ ok: true, banks });
}