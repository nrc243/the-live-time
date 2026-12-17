import { connection } from 'next/server';
import type {
  AviationAircraftItem,
  AviationAirlineItem,
  AviationArticleItem,
  AviationBundle,
  AviationCreditCardItem,
  AviationLoungeItem,
} from '@/lib/aviation-types';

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

function toStringArray(val: unknown): string[] {
  return Array.isArray(val) ? val.map(String).filter(Boolean) : [];
}

export function mapArticleRow(r: Record<string, unknown>): AviationArticleItem {
  return {
    id: String(r.id || ''),
    title: String(r.title || ''),
    slug: String(r.slug || ''),
    category: String(r.category || 'Aviation Guide'),
    summary: r.summary ? String(r.summary) : null,
    content: String(r.content || ''),
    coverImageUrl: r.cover_image_url ? String(r.cover_image_url) : null,
    authorName: String(r.author_name || 'The Live Time Editorial'),
    readTimeMinutes: Number(r.read_time_minutes || 4),
    tags: toStringArray(r.tags),
    isFeatured: Boolean(r.is_featured),
    isPublished: r.is_published !== false,
    publishedAt: String(r.published_at || new Date().toISOString()),
    createdAt: String(r.created_at || new Date().toISOString()),
    updatedAt: String(r.updated_at || new Date().toISOString()),
  };
}

export function mapAircraftRow(r: Record<string, unknown>): AviationAircraftItem {
  return {
    id: String(r.id || ''),
    modelName: String(r.model_name || ''),
    slug: String(r.slug || ''),
    manufacturer: String(r.manufacturer || ''),
    bodyType: String(r.body_type || 'Wide-body'),
    typicalSeats: r.typical_seats ? String(r.typical_seats) : null,
    rangeKm:
      r.range_km !== null && r.range_km !== undefined
        ? Number(r.range_km)
        : null,
    cruiseSpeed: r.cruise_speed ? String(r.cruise_speed) : null,
    cabinHighlights: r.cabin_highlights ? String(r.cabin_highlights) : null,
    notableOperators: toStringArray(r.notable_operators),
    operatingCountries: toStringArray(r.operating_countries),
    imageUrl: r.image_url ? String(r.image_url) : null,
    imageCredit: r.image_credit ? String(r.image_credit) : null,
    imageSourceUrl: r.image_source_url ? String(r.image_source_url) : null,
    isActive: r.is_active !== false,
    sortOrder: Number(r.sort_order || 0),
    createdAt: String(r.created_at || new Date().toISOString()),
  };
}

export function mapLoungeRow(r: Record<string, unknown>): AviationLoungeItem {
  return {
    id: String(r.id || ''),
    loungeName: String(r.lounge_name || ''),
    airportCode: String(r.airport_code || '').toUpperCase(),
    airportName: String(r.airport_name || ''),
    city: String(r.city || ''),
    country: String(r.country || ''),
    terminal: r.terminal ? String(r.terminal) : null,
    accessNetworks: toStringArray(r.access_networks),
    eligibleCardsNote: r.eligible_cards_note
      ? String(r.eligible_cards_note)
      : null,
    amenities: toStringArray(r.amenities),
    operatingHours: r.operating_hours ? String(r.operating_hours) : null,
    rating:
      r.rating !== null && r.rating !== undefined ? Number(r.rating) : null,
    isActive: r.is_active !== false,
    sortOrder: Number(r.sort_order || 0),
    createdAt: String(r.created_at || new Date().toISOString()),
  };
}

export function mapAirlineRow(r: Record<string, unknown>): AviationAirlineItem {
  return {
    id: String(r.id || ''),
    name: String(r.name || ''),
    iataCode: r.iata_code ? String(r.iata_code).toUpperCase() : null,
    icaoCode: r.icao_code ? String(r.icao_code).toUpperCase() : null,
    country: String(r.country || ''),
    region: r.region ? String(r.region) : null,
    airlineType: String(r.airline_type || 'Full-Service'),
    alliance: r.alliance ? String(r.alliance) : null,
    hubAirports: toStringArray(r.hub_airports),
    loyaltyProgram: r.loyalty_program ? String(r.loyalty_program) : null,
    websiteUrl: r.website_url ? String(r.website_url) : null,
    logoUrl: r.logo_url ? String(r.logo_url) : null,
    notes: r.notes ? String(r.notes) : null,
    isActive: r.is_active !== false,
    sortOrder: Number(r.sort_order || 0),
    createdAt: String(r.created_at || new Date().toISOString()),
  };
}

export function mapCardRow(r: Record<string, unknown>): AviationCreditCardItem {
  return {
    id: String(r.id || ''),
    cardName: String(r.card_name || ''),
    issuerBank: String(r.issuer_bank || ''),
    country: String(r.country || 'India'),
    cardNetwork: r.card_network ? String(r.card_network) : null,
    airlinePartner: r.airline_partner ? String(r.airline_partner) : null,
    annualFee: r.annual_fee ? String(r.annual_fee) : null,
    rewardRate: r.reward_rate ? String(r.reward_rate) : null,
    loungeBenefit: r.lounge_benefit ? String(r.lounge_benefit) : null,
    forexMarkup: r.forex_markup ? String(r.forex_markup) : null,
    welcomeBenefit: r.welcome_benefit ? String(r.welcome_benefit) : null,
    highlights: toStringArray(r.highlights),
    applyUrl: r.apply_url ? String(r.apply_url) : null,
    badgeText: r.badge_text ? String(r.badge_text) : null,
    isFeatured: Boolean(r.is_featured),
    isActive: r.is_active !== false,
    sortOrder: Number(r.sort_order || 0),
    createdAt: String(r.created_at || new Date().toISOString()),
  };
}

async function fetchTable(
  url: string,
  key: string,
  query: string
): Promise<Array<Record<string, unknown>>> {
  const res = await fetch(`${url}/rest/v1/${query}`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Range: '0-999',
    },
    next: { revalidate: 3600 },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? (data as Array<Record<string, unknown>>) : [];
}

export async function getPublicAviationBundle(): Promise<AviationBundle> {
  await connection();
  const { url, key } = resolveSupabaseConfig();

  const [
    articleRows,
    aircraftRows,
    loungeRows,
    airlineRows,
    cardRows,
  ] = await Promise.all([
    fetchTable(
      url,
      key,
      'aviation_articles?is_published=eq.true&select=*&order=is_featured.desc,published_at.desc'
    ),
    fetchTable(
      url,
      key,
      'aviation_aircrafts?is_active=eq.true&select=*&order=sort_order.asc,model_name.asc'
    ),
    fetchTable(
      url,
      key,
      'aviation_lounges?is_active=eq.true&select=*&order=sort_order.asc,airport_code.asc,lounge_name.asc'
    ),
    fetchTable(
      url,
      key,
      'aviation_airlines?is_active=eq.true&select=*&order=country.asc,sort_order.asc,name.asc'
    ),
    fetchTable(
      url,
      key,
      'aviation_credit_cards?is_active=eq.true&select=*&order=is_featured.desc,sort_order.asc,card_name.asc'
    ),
  ]);

  return {
    articles: articleRows.map(mapArticleRow),
    aircrafts: aircraftRows.map(mapAircraftRow),
    lounges: loungeRows.map(mapLoungeRow),
    airlines: airlineRows.map(mapAirlineRow),
    creditCards: cardRows.map(mapCardRow),
  };
}

export async function getPublicArticleBySlug(
  slug: string
): Promise<AviationArticleItem | null> {
  await connection();
  const { url, key } = resolveSupabaseConfig();
  const rows = await fetchTable(
    url,
    key,
    `aviation_articles?slug=eq.${encodeURIComponent(slug)}&is_published=eq.true&select=*&limit=1`
  );
  return rows[0] ? mapArticleRow(rows[0]) : null;
}