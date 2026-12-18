import { NextResponse } from 'next/server';
import sanitizeHtml from 'sanitize-html';
import {
  hasAdminSessionOrCron,
  isValidUuid,
  sanitizePlainText,
} from '@/lib/security';
import {
  mapAircraftRow,
  mapAirlineRow,
  mapArticleRow,
  mapCardRow,
  mapLoungeRow,
} from '@/lib/data/aviation';
import type { AviationEntityKey } from '@/lib/aviation-types';
import { revalidateTag } from 'next/cache';

const TABLE_BY_ENTITY: Record<AviationEntityKey, string> = {
  articles: 'aviation_articles',
  aircrafts: 'aviation_aircrafts',
  lounges: 'aviation_lounges',
  airlines: 'aviation_airlines',
  credit_cards: 'aviation_credit_cards',
};
function revalidateAviationTags(entity: AviationEntityKey) {
  revalidateTag('aviation-bundle', 'max');
  if (entity === 'articles') {
    revalidateTag('aviation-articles', 'max');
  }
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

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 120);
}

function sanitizeArticleBody(raw: string): string {
  return sanitizeHtml(raw, {
    allowedTags: [
      'h1',
      'h2',
      'h3',
      'h4',
      'p',
      'div',
      'br',
      'hr',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'strike',
      'sub',
      'sup',
      'span',
      'ul',
      'ol',
      'li',
      'blockquote',
      'pre',
      'code',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'a',
      'img',
    ],
    allowedAttributes: {
      a: ['href', 'name', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height'],
      th: ['colspan', 'rowspan', 'align', 'style'],
      td: ['colspan', 'rowspan', 'align', 'style'],
      p: ['style', 'align'],
      div: ['style', 'align'],
      h1: ['style', 'align'],
      h2: ['style', 'align'],
      h3: ['style', 'align'],
      h4: ['style', 'align'],
      span: ['style'],
      blockquote: ['style'],
    },
    allowedSchemes: ['https', 'mailto'],
    allowedSchemesByTag: {
      img: ['https'],
    },
    allowedStyles: {
      '*': {
        color: [/^#[0-9a-fA-F]{3,6}$/, /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/],
        'background-color': [
          /^#[0-9a-fA-F]{3,6}$/,
          /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/,
        ],
        'text-align': [/^(left|right|center|justify)$/],
      },
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', {
        target: '_blank',
        rel: 'noopener noreferrer',
      }),
    },
  }).trim();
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

function parseList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => sanitizePlainText(String(x))).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(',')
      .map((x) => sanitizePlainText(x))
      .filter(Boolean);
  }
  return [];
}

async function fetchAllAviationAdmin(url: string, key: string) {
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Range: '0-999',
  };

  const [artRes, airRes, lngRes, alnRes, crdRes, picksRes, offersRes] =
    await Promise.all([
      fetch(
        `${url}/rest/v1/aviation_articles?select=*&order=is_featured.desc,published_at.desc`,
        { headers, cache: 'no-store' }
      ),
      fetch(
        `${url}/rest/v1/aviation_aircrafts?select=*&order=sort_order.asc,model_name.asc`,
        { headers, cache: 'no-store' }
      ),
      fetch(
        `${url}/rest/v1/aviation_lounges?select=*&order=sort_order.asc,airport_code.asc,lounge_name.asc`,
        { headers, cache: 'no-store' }
      ),
      fetch(
        `${url}/rest/v1/aviation_airlines?select=*&order=country.asc,sort_order.asc,name.asc`,
        { headers, cache: 'no-store' }
      ),
      fetch(
        `${url}/rest/v1/aviation_credit_cards?select=*&order=is_featured.desc,sort_order.asc,card_name.asc`,
        { headers, cache: 'no-store' }
      ),
      fetch(`${url}/rest/v1/affiliate_picks?select=id,is_active`, {
        headers,
        cache: 'no-store',
      }),
      fetch(`${url}/rest/v1/offers?is_active=eq.true&select=id`, {
        headers,
        cache: 'no-store',
      }),
    ]);

  const articles = artRes.ok
    ? ((await artRes.json()) as Array<Record<string, unknown>>).map(mapArticleRow)
    : [];
  const aircrafts = airRes.ok
    ? ((await airRes.json()) as Array<Record<string, unknown>>).map(mapAircraftRow)
    : [];
  const lounges = lngRes.ok
    ? ((await lngRes.json()) as Array<Record<string, unknown>>).map(mapLoungeRow)
    : [];
  const airlines = alnRes.ok
    ? ((await alnRes.json()) as Array<Record<string, unknown>>).map(mapAirlineRow)
    : [];
  const creditCards = crdRes.ok
    ? ((await crdRes.json()) as Array<Record<string, unknown>>).map(mapCardRow)
    : [];
  const picks = picksRes.ok
    ? ((await picksRes.json()) as Array<{ id: string; is_active: boolean }>)
    : [];
  const offers = offersRes.ok ? ((await offersRes.json()) as Array<{ id: string }>) : [];

  return {
    articles,
    aircrafts,
    lounges,
    airlines,
    creditCards,
    summary: {
      articlesCount: articles.length,
      aircraftsCount: aircrafts.length,
      loungesCount: lounges.length,
      airlinesCount: airlines.length,
      creditCardsCount: creditCards.length,
      affiliatePicksCount: picks.length,
      activeOffersCount: offers.length,
    },
  };
}

function buildDbRecord(
  entity: AviationEntityKey,
  data: Record<string, unknown>,
  isUpdate: boolean
): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  const base: Record<string, unknown> = { updated_at: nowIso };

  if (entity === 'articles') {
    if (!isUpdate || data.title !== undefined) {
      const title = sanitizePlainText(String(data.title || ''));
      base.title = title;
      if (!isUpdate || data.slug !== undefined) {
        const rawSlug = data.slug ? String(data.slug) : title;
        base.slug = toSlug(rawSlug) || `article-${Date.now()}`;
      }
    }
    if (!isUpdate || data.category !== undefined) {
      base.category = sanitizePlainText(String(data.category || 'Aviation Guide'));
    }
    if (!isUpdate || data.summary !== undefined) {
      base.summary = data.summary ? sanitizePlainText(String(data.summary)) : null;
    }
    if (!isUpdate || data.content !== undefined) {
      base.content = sanitizeArticleBody(String(data.content || ''));
    }
    if (!isUpdate || data.coverImageUrl !== undefined) {
      base.cover_image_url = validateHttpsUrl(data.coverImageUrl);
    }
    if (!isUpdate || data.authorName !== undefined) {
      base.author_name =
        sanitizePlainText(String(data.authorName || '')) ||
        'The Live Time Editorial';
    }
    if (!isUpdate || data.readTimeMinutes !== undefined) {
      base.read_time_minutes = Math.max(1, Number(data.readTimeMinutes || 4));
    }
    if (!isUpdate || data.tags !== undefined) {
      base.tags = parseList(data.tags);
    }
    if (!isUpdate || data.isFeatured !== undefined) {
      base.is_featured = Boolean(data.isFeatured);
    }
    if (!isUpdate || data.isPublished !== undefined) {
      base.is_published = data.isPublished !== false;
    }
    return base;
  }

  if (entity === 'aircrafts') {
    if (!isUpdate || data.modelName !== undefined) {
      const modelName = sanitizePlainText(String(data.modelName || ''));
      base.model_name = modelName;
      if (!isUpdate || data.slug !== undefined) {
        base.slug = toSlug(String(data.slug || modelName)) || `aircraft-${Date.now()}`;
      }
    }
    if (!isUpdate || data.manufacturer !== undefined) {
      base.manufacturer = sanitizePlainText(String(data.manufacturer || ''));
    }
    if (!isUpdate || data.bodyType !== undefined) {
      base.body_type = sanitizePlainText(String(data.bodyType || 'Wide-body'));
    }
    if (!isUpdate || data.typicalSeats !== undefined) {
      base.typical_seats = data.typicalSeats
        ? sanitizePlainText(String(data.typicalSeats))
        : null;
    }
    if (!isUpdate || data.rangeKm !== undefined) {
      base.range_km =
        data.rangeKm !== null && data.rangeKm !== '' && !Number.isNaN(Number(data.rangeKm))
          ? Number(data.rangeKm)
          : null;
    }
    if (!isUpdate || data.cruiseSpeed !== undefined) {
      base.cruise_speed = data.cruiseSpeed
        ? sanitizePlainText(String(data.cruiseSpeed))
        : null;
    }
    if (!isUpdate || data.cabinHighlights !== undefined) {
      base.cabin_highlights = data.cabinHighlights
        ? sanitizePlainText(String(data.cabinHighlights))
        : null;
    }
    if (!isUpdate || data.notableOperators !== undefined) {
      base.notable_operators = parseList(data.notableOperators);
    }
    if (!isUpdate || data.operatingCountries !== undefined) {
      base.operating_countries = parseList(data.operatingCountries);
    }
    if (!isUpdate || data.imageUrl !== undefined) {
      base.image_url = validateHttpsUrl(data.imageUrl);
    }
    if (!isUpdate || data.imageCredit !== undefined) {
      base.image_credit = data.imageCredit ? sanitizePlainText(String(data.imageCredit)) : null;
    }
    if (!isUpdate || data.imageSourceUrl !== undefined) {
      base.image_source_url = validateHttpsUrl(data.imageSourceUrl);
    }
    if (!isUpdate || data.isActive !== undefined) {
      base.is_active = data.isActive !== false;
    }
    if (!isUpdate || data.sortOrder !== undefined) {
      base.sort_order = Number(data.sortOrder || 0);
    }
    return base;
  }

  if (entity === 'lounges') {
    if (!isUpdate || data.loungeName !== undefined) {
      base.lounge_name = sanitizePlainText(String(data.loungeName || ''));
    }
    if (!isUpdate || data.airportCode !== undefined) {
      base.airport_code = sanitizePlainText(String(data.airportCode || '')).toUpperCase();
    }
    if (!isUpdate || data.airportName !== undefined) {
      base.airport_name = sanitizePlainText(String(data.airportName || ''));
    }
    if (!isUpdate || data.city !== undefined) {
      base.city = sanitizePlainText(String(data.city || ''));
    }
    if (!isUpdate || data.country !== undefined) {
      base.country = sanitizePlainText(String(data.country || ''));
    }
    if (!isUpdate || data.terminal !== undefined) {
      base.terminal = data.terminal ? sanitizePlainText(String(data.terminal)) : null;
    }
    if (!isUpdate || data.accessNetworks !== undefined) {
      base.access_networks = parseList(data.accessNetworks);
    }
    if (!isUpdate || data.eligibleCardsNote !== undefined) {
      base.eligible_cards_note = data.eligibleCardsNote
        ? sanitizePlainText(String(data.eligibleCardsNote))
        : null;
    }
    if (!isUpdate || data.amenities !== undefined) {
      base.amenities = parseList(data.amenities);
    }
    if (!isUpdate || data.operatingHours !== undefined) {
      base.operating_hours = data.operatingHours
        ? sanitizePlainText(String(data.operatingHours))
        : null;
    }
    if (!isUpdate || data.rating !== undefined) {
      base.rating =
        data.rating !== null && data.rating !== '' && !Number.isNaN(Number(data.rating))
          ? Number(data.rating)
          : null;
    }
    if (!isUpdate || data.isActive !== undefined) {
      base.is_active = data.isActive !== false;
    }
    if (!isUpdate || data.sortOrder !== undefined) {
      base.sort_order = Number(data.sortOrder || 0);
    }
    return base;
  }

  if (entity === 'airlines') {
    if (!isUpdate || data.name !== undefined) {
      base.name = sanitizePlainText(String(data.name || ''));
    }
    if (!isUpdate || data.iataCode !== undefined) {
      base.iata_code = data.iataCode
        ? sanitizePlainText(String(data.iataCode)).toUpperCase()
        : null;
    }
    if (!isUpdate || data.icaoCode !== undefined) {
      base.icao_code = data.icaoCode
        ? sanitizePlainText(String(data.icaoCode)).toUpperCase()
        : null;
    }
    if (!isUpdate || data.country !== undefined) {
      base.country = sanitizePlainText(String(data.country || ''));
    }
    if (!isUpdate || data.region !== undefined) {
      base.region = data.region ? sanitizePlainText(String(data.region)) : null;
    }
    if (!isUpdate || data.airlineType !== undefined) {
      base.airline_type = sanitizePlainText(String(data.airlineType || 'Full-Service'));
    }
    if (!isUpdate || data.alliance !== undefined) {
      base.alliance = data.alliance ? sanitizePlainText(String(data.alliance)) : null;
    }
    if (!isUpdate || data.hubAirports !== undefined) {
      base.hub_airports = parseList(data.hubAirports).map((h) => h.toUpperCase());
    }
    if (!isUpdate || data.loyaltyProgram !== undefined) {
      base.loyalty_program = data.loyaltyProgram
        ? sanitizePlainText(String(data.loyaltyProgram))
        : null;
    }
    if (!isUpdate || data.websiteUrl !== undefined) {
      base.website_url = validateHttpsUrl(data.websiteUrl);
    }
    if (!isUpdate || data.logoUrl !== undefined) {
      base.logo_url = validateHttpsUrl(data.logoUrl);
    }
    if (!isUpdate || data.notes !== undefined) {
      base.notes = data.notes ? sanitizePlainText(String(data.notes)) : null;
    }
    if (!isUpdate || data.isActive !== undefined) {
      base.is_active = data.isActive !== false;
    }
    if (!isUpdate || data.sortOrder !== undefined) {
      base.sort_order = Number(data.sortOrder || 0);
    }
    return base;
  }

  // credit_cards
  if (!isUpdate || data.cardName !== undefined) {
    base.card_name = sanitizePlainText(String(data.cardName || ''));
  }
  if (!isUpdate || data.issuerBank !== undefined) {
    base.issuer_bank = sanitizePlainText(String(data.issuerBank || ''));
  }
  if (!isUpdate || data.country !== undefined) {
    base.country = sanitizePlainText(String(data.country || 'India'));
  }
  if (!isUpdate || data.cardNetwork !== undefined) {
    base.card_network = data.cardNetwork
      ? sanitizePlainText(String(data.cardNetwork))
      : null;
  }
  if (!isUpdate || data.airlinePartner !== undefined) {
    base.airline_partner = data.airlinePartner
      ? sanitizePlainText(String(data.airlinePartner))
      : null;
  }
  if (!isUpdate || data.annualFee !== undefined) {
    base.annual_fee = data.annualFee ? sanitizePlainText(String(data.annualFee)) : null;
  }
  if (!isUpdate || data.rewardRate !== undefined) {
    base.reward_rate = data.rewardRate
      ? sanitizePlainText(String(data.rewardRate))
      : null;
  }
  if (!isUpdate || data.loungeBenefit !== undefined) {
    base.lounge_benefit = data.loungeBenefit
      ? sanitizePlainText(String(data.loungeBenefit))
      : null;
  }
  if (!isUpdate || data.forexMarkup !== undefined) {
    base.forex_markup = data.forexMarkup
      ? sanitizePlainText(String(data.forexMarkup))
      : null;
  }
  if (!isUpdate || data.welcomeBenefit !== undefined) {
    base.welcome_benefit = data.welcomeBenefit
      ? sanitizePlainText(String(data.welcomeBenefit))
      : null;
  }
  if (!isUpdate || data.highlights !== undefined) {
    base.highlights = parseList(data.highlights);
  }
  if (!isUpdate || data.applyUrl !== undefined) {
    base.apply_url = validateHttpsUrl(data.applyUrl);
  }
  if (!isUpdate || data.badgeText !== undefined) {
    base.badge_text = data.badgeText ? sanitizePlainText(String(data.badgeText)) : null;
  }
  if (!isUpdate || data.isFeatured !== undefined) {
    base.is_featured = Boolean(data.isFeatured);
  }
  if (!isUpdate || data.isActive !== undefined) {
    base.is_active = data.isActive !== false;
  }
  if (!isUpdate || data.sortOrder !== undefined) {
    base.sort_order = Number(data.sortOrder || 0);
  }
  return base;
}

export async function GET(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { url, key } = resolveSupabaseRestConfig();
    const payload = await fetchAllAviationAdmin(url, key);
    return NextResponse.json({ ok: true, ...payload });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load data';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    entity?: AviationEntityKey;
    data?: Record<string, unknown>;
  } | null;

  const entity = body?.entity;
  if (!entity || !(entity in TABLE_BY_ENTITY) || !body?.data) {
    return NextResponse.json({ error: 'Invalid entity or data' }, { status: 400 });
  }

  const { url, key } = resolveSupabaseRestConfig();
  const table = TABLE_BY_ENTITY[entity];
  const record = buildDbRecord(entity, body.data, false);

  const res = await fetch(`${url}/rest/v1/${table}`, {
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
  revalidateAviationTags(entity);
  const payload = await fetchAllAviationAdmin(url, key);
  return NextResponse.json({ ok: true, ...payload });
}

export async function PATCH(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    entity?: AviationEntityKey;
    id?: string;
    data?: Record<string, unknown>;
  } | null;

  const entity = body?.entity;
  const id = body?.id || '';
  if (!entity || !(entity in TABLE_BY_ENTITY) || !isValidUuid(id) || !body?.data) {
    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
  }

  const { url, key } = resolveSupabaseRestConfig();
  const table = TABLE_BY_ENTITY[entity];
  const record = buildDbRecord(entity, body.data, true);

  const res = await fetch(`${url}/rest/v1/${table}?id=eq.${id}`, {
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
  revalidateAviationTags(entity);
  const payload = await fetchAllAviationAdmin(url, key);
  return NextResponse.json({ ok: true, ...payload });
}

export async function DELETE(request: Request) {
  if (!(await hasAdminSessionOrCron(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const entity = searchParams.get('entity') as AviationEntityKey | null;
  const id = searchParams.get('id') || '';

  if (!entity || !(entity in TABLE_BY_ENTITY) || !isValidUuid(id)) {
    return NextResponse.json({ error: 'Invalid entity or id' }, { status: 400 });
  }

  const { url, key } = resolveSupabaseRestConfig();
  const table = TABLE_BY_ENTITY[entity];

  const res = await fetch(`${url}/rest/v1/${table}?id=eq.${id}`, {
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
  revalidateAviationTags(entity);
  const payload = await fetchAllAviationAdmin(url, key);
  return NextResponse.json({ ok: true, ...payload });
}