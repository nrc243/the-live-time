import { unstable_cache } from 'next/cache';
import aircraftsJson from '@/data/aviation-aircrafts.json';
import airlinesJson from '@/data/aviation-airlines.json';
import loungesJson from '@/data/aviation-lounges.json';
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
  if (Array.isArray(val)) return val.map(String).filter(Boolean);
  if (typeof val === 'string' && val.trim()) {
    return val
      .split(/[,|]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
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


function loadStaticRows(jsonData: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(jsonData)) return [];
  return jsonData.filter(
    (row): row is Record<string, unknown> =>
      Boolean(row) && typeof row === 'object'
  );
}

function sortByOrderThenText<T extends { sortOrder: number; primary: string; secondary?: string }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    const p = a.primary.localeCompare(b.primary);
    if (p !== 0) return p;
    return (a.secondary || '').localeCompare(b.secondary || '');
  });
}

export function getStaticAviationAircrafts(): AviationAircraftItem[] {
  const mapped = loadStaticRows(aircraftsJson)
    .map(mapAircraftRow)
    .filter((item) => item.isActive);
  return sortByOrderThenText(
    mapped.map((item) => ({
      sortOrder: item.sortOrder,
      primary: item.modelName,
      item,
    }))
  ).map((entry) => entry.item);
}

export function getStaticAviationLounges(): AviationLoungeItem[] {
  const mapped = loadStaticRows(loungesJson)
    .map(mapLoungeRow)
    .filter((item) => item.isActive);
  return sortByOrderThenText(
    mapped.map((item) => ({
      sortOrder: item.sortOrder,
      primary: item.airportCode,
      secondary: item.loungeName,
      item,
    }))
  ).map((entry) => entry.item);
}

export function getStaticAviationAirlines(): AviationAirlineItem[] {
  const mapped = loadStaticRows(airlinesJson)
    .map(mapAirlineRow)
    .filter((item) => item.isActive);
  return [...mapped].sort((a, b) => {
    const countryCmp = a.country.localeCompare(b.country);
    if (countryCmp !== 0) return countryCmp;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.name.localeCompare(b.name);
  });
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
    signal: AbortSignal.timeout(5000),
    next: { revalidate: 300, tags: ['aviation-bundle'] },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? (data as Array<Record<string, unknown>>) : [];
}