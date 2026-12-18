import { NextResponse } from 'next/server';
import {
  hasAdminSessionOrCron,
  isValidUuid,
  sanitizePlainText,
} from '@/lib/security';
import {
  mapCreditCardRow,
  resolveCardsSupabaseConfig,
} from '@/lib/data/credit-cards';
import type { CardComplimentaryDetail } from '@/lib/credit-card-types';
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
  const trimmed = raw.trim();
  if (trimmed.startsWith('/images/')) return trimmed;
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

function parseList(raw: unknown): string[] {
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

function parseLineList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => sanitizePlainText(String(x))).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/\r?\n/)
      .map((x) => sanitizePlainText(x))
      .filter(Boolean);
  }
  return [];
}

function parseComplimentaryDetails(raw: unknown): CardComplimentaryDetail[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((x) => x && typeof x === 'object')
      .map((x) => {
        const rec = x as Record<string, unknown>;
        return {
          type: sanitizePlainText(String(rec.type || 'Benefit')),
          title: sanitizePlainText(String(rec.title || '')),
          details: sanitizePlainText(String(rec.details || '')),
        };
      })
      .filter((x) => Boolean(x.title));
  }
  if (typeof raw === 'string') {
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|').map((p) => p.trim());
        return {
          type: sanitizePlainText(parts[0] || 'Benefit'),
          title: sanitizePlainText(parts[1] || parts[0] || ''),
          details: sanitizePlainText(parts[2] || ''),
        };
      })
      .filter((x) => Boolean(x.title));
  }
  return [];
}

async function fetchAllCardsAdmin(url: string, key: string) {
  const res = await fetch(
    `${url}/rest/v1/credit_cards?select=*&order=is_featured.desc,sort_order.asc,name.asc`,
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
  return rows.map(mapCreditCardRow);
}

function buildCardRecord(
  data: Record<string, unknown>,
  isUpdate: boolean
): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  const record: Record<string, unknown> = {
    updated_at: nowIso,
    last_verified_at: nowIso,
  };

  if (!isUpdate || data.name !== undefined) {
    const name = sanitizePlainText(String(data.name || ''));
    record.name = name;
    if (!isUpdate || data.slug !== undefined) {
      record.slug = toSlug(String(data.slug || name)) || `card-${Date.now()}`;
    }
  }
  if (!isUpdate || data.issuerBank !== undefined) {
    record.issuer_bank = sanitizePlainText(String(data.issuerBank || ''));
  }
  if (!isUpdate || data.cardNetwork !== undefined) {
    record.card_network =
      sanitizePlainText(String(data.cardNetwork || '')) || 'Visa';
  }
  if (!isUpdate || data.cardCategory !== undefined) {
    record.card_category =
      sanitizePlainText(String(data.cardCategory || '')) || 'Travel & Miles';
  }
  if (!isUpdate || data.bestUsedFor !== undefined) {
    record.best_used_for = sanitizePlainText(String(data.bestUsedFor || ''));
  }
  if (!isUpdate || data.useCases !== undefined) {
    record.use_cases = parseList(data.useCases);
  }
  if (!isUpdate || data.complimentaryBenefits !== undefined) {
    record.complimentary_benefits = parseList(data.complimentaryBenefits);
  }
  if (!isUpdate || data.joiningFee !== undefined) {
    record.joining_fee = Math.max(0, Number(data.joiningFee || 0));
  }
  if (!isUpdate || data.annualFee !== undefined) {
    const ann = Math.max(0, Number(data.annualFee || 0));
    record.annual_fee = ann;
    if (data.annualFeeWithGst === undefined) {
      record.annual_fee_with_gst = Math.round(ann * 1.18);
    }
  }
  if (data.annualFeeWithGst !== undefined) {
    record.annual_fee_with_gst = Math.max(
      0,
      Number(data.annualFeeWithGst || 0)
    );
  }
  if (!isUpdate || data.feeWaiverSpend !== undefined) {
    record.fee_waiver_spend = Math.max(0, Number(data.feeWaiverSpend || 0));
  }
  if (!isUpdate || data.feeWaiverLabel !== undefined) {
    record.fee_waiver_label = sanitizePlainText(
      String(data.feeWaiverLabel || '')
    );
  }
  if (!isUpdate || data.isLifetimeFree !== undefined) {
    record.is_lifetime_free = Boolean(data.isLifetimeFree);
  }
  if (!isUpdate || data.forexMarkup !== undefined) {
    record.forex_markup =
      sanitizePlainText(String(data.forexMarkup || '')) || '3.5% + GST';
  }
  if (!isUpdate || data.feeOffsetSpend !== undefined) {
    record.fee_offset_spend = Math.max(0, Number(data.feeOffsetSpend || 0));
  }
  if (!isUpdate || data.feeOffsetExplanation !== undefined) {
    record.fee_offset_explanation = sanitizePlainText(
      String(data.feeOffsetExplanation || '')
    );
  }
  if (!isUpdate || data.rewardUnitName !== undefined) {
    record.reward_unit_name =
      sanitizePlainText(String(data.rewardUnitName || '')) || 'Reward Points';
  }
  if (!isUpdate || data.pointValueInr !== undefined) {
    record.point_value_inr = Math.max(0.01, Number(data.pointValueInr || 0.5));
  }
  if (!isUpdate || data.baseSpendUnit !== undefined) {
    record.base_spend_unit = Math.max(1, Number(data.baseSpendUnit || 150));
  }
  if (!isUpdate || data.basePointsPerUnit !== undefined) {
    record.base_points_per_unit = Math.max(
      0.01,
      Number(data.basePointsPerUnit || 4)
    );
  }
  if (!isUpdate || data.baseEarnLabel !== undefined) {
    record.base_earn_label = sanitizePlainText(
      String(data.baseEarnLabel || '')
    );
  }
  if (!isUpdate || data.acceleratedSpendUnit !== undefined) {
    record.accelerated_spend_unit = Math.max(
      1,
      Number(data.acceleratedSpendUnit || 150)
    );
  }
  if (!isUpdate || data.acceleratedPointsPerUnit !== undefined) {
    record.accelerated_points_per_unit = Math.max(
      0.01,
      Number(data.acceleratedPointsPerUnit || 20)
    );
  }
  if (!isUpdate || data.acceleratedEarnLabel !== undefined) {
    record.accelerated_earn_label = sanitizePlainText(
      String(data.acceleratedEarnLabel || '')
    );
  }
  if (!isUpdate || data.fastTrackWays !== undefined) {
    record.fast_track_ways = parseLineList(data.fastTrackWays);
  }
  if (!isUpdate || data.keyFeatures !== undefined) {
    record.key_features = parseLineList(data.keyFeatures);
  }
  if (!isUpdate || data.complimentaryDetails !== undefined) {
    record.complimentary_details = parseComplimentaryDetails(
      data.complimentaryDetails
    );
  }
  if (!isUpdate || data.exclusionsNotes !== undefined) {
    record.exclusions_notes = data.exclusionsNotes
      ? sanitizePlainText(String(data.exclusionsNotes))
      : null;
  }
  if (!isUpdate || data.rating !== undefined) {
    record.rating = Math.min(5, Math.max(1, Number(data.rating || 4.5)));
  }
  if (!isUpdate || data.imageUrl !== undefined) {
    record.image_url = validateHttpsUrl(data.imageUrl);
  }
  if (!isUpdate || data.officialUrl !== undefined) {
    record.official_url = validateHttpsUrl(data.officialUrl);
  }
  if (!isUpdate || data.affiliateUrl !== undefined) {
    record.affiliate_url = validateHttpsUrl(data.affiliateUrl);
  }
  if (!isUpdate || data.isFeatured !== undefined) {
    record.is_featured = Boolean(data.isFeatured);
  }
  if (!isUpdate || data.isHeroFeatured !== undefined) {
    record.is_hero_featured = Boolean(data.isHeroFeatured);
  }
  if (!isUpdate || data.heroBadge !== undefined) {
    const cleanBadge = String(data.heroBadge || '').trim();
    record.hero_badge = cleanBadge || null;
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
    const { url, key } = resolveCardsSupabaseConfig();
    const cards = await fetchAllCardsAdmin(url, key);
    return NextResponse.json({ ok: true, cards });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to load credit cards';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = (body?.data && typeof body.data === 'object' ? body.data : body) as Record<string, unknown>;
    const record = buildCardRecord(data, false);
    if (!record.name || !record.issuer_bank) {
      return NextResponse.json({ error: 'Card name and issuer bank are required.' }, { status: 400 });
    }

    const { url, key } = resolveCardsSupabaseConfig();
    if (record.is_hero_featured === true) {
      await fetch(`${url}/rest/v1/credit_cards?is_hero_featured=eq.true`, {
        method: 'PATCH',
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ is_hero_featured: false }),
      });
    }

    const res = await fetch(`${url}/rest/v1/credit_cards`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(record),
    });

    const text = await res.text();
    if (!res.ok) {
      return NextResponse.json({ error: text || 'Failed to create credit card.' }, { status: res.status });
    }
    const rows = text ? JSON.parse(text) : [];
    const created = Array.isArray(rows) ? rows[0] : rows;
    revalidateTag('credit-cards', 'max');
    return NextResponse.json({ ok: true, item: created ? mapCreditCardRow(created) : null }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create credit card.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Card id is required for update.' }, { status: 400 });
    }

    const data = (body?.data && typeof body.data === 'object' ? body.data : body) as Record<string, unknown>;
    const record = buildCardRecord(data, true);
    const { url, key } = resolveCardsSupabaseConfig();

    if (record.is_hero_featured === true) {
      await fetch(`${url}/rest/v1/credit_cards?is_hero_featured=eq.true&id=neq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ is_hero_featured: false }),
      });
    }

    const res = await fetch(`${url}/rest/v1/credit_cards?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(record),
    });

    const text = await res.text();
    if (!res.ok) {
      return NextResponse.json({ error: text || 'Failed to update credit card.' }, { status: res.status });
    }
    const rows = text ? JSON.parse(text) : [];
    const updated = Array.isArray(rows) ? rows[0] : rows;
    revalidateTag('credit-cards', 'max');
    return NextResponse.json({ ok: true, item: updated ? mapCreditCardRow(updated) : null });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update credit card.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id') || '';
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: 'Invalid card id' }, { status: 400 });
  }

  const { url, key } = resolveCardsSupabaseConfig();
  const res = await fetch(`${url}/rest/v1/credit_cards?id=eq.${id}`, {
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
  revalidateTag('credit-cards', 'max');
  const cards = await fetchAllCardsAdmin(url, key);
  return NextResponse.json({ ok: true, cards });
}