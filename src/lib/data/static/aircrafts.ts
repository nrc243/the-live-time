import aircraftsJson from '@/data/aviation-aircrafts.json';

export interface StaticAircraftRecord {
  id: string;
  model_name: string;
  slug: string;
  manufacturer?: string | null;
  body_type?: string | null;
  typical_seats?: string | number | null;
  range_km?: number | null;
  cruise_speed?: string | number | null;
  cabin_highlights?: string[] | string | null;
  notable_operators?: string[] | string | null;
  operating_countries?: string[] | string | null;
  image_url?: string | null;
  image_credit?: string | null;
  image_source_url?: string | null;
  sort_order?: number | null;
}

const NORMALIZED_AIRCRAFTS: StaticAircraftRecord[] = (
  Array.isArray(aircraftsJson) ? (aircraftsJson as StaticAircraftRecord[]) : []
)
  .map((row) => ({
    ...row,
    model_name: String(row.model_name || '').trim(),
    slug: String(row.slug || '').trim(),
  }))
  .sort((a, b) => {
    const orderA = Number.isFinite(Number(a.sort_order)) ? Number(a.sort_order) : 9999;
    const orderB = Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 9999;
    if (orderA !== orderB) return orderA - orderB;
    return a.model_name.localeCompare(b.model_name);
  });

export function getStaticAircrafts(): StaticAircraftRecord[] {
  return NORMALIZED_AIRCRAFTS;
}

export function getStaticAircraftBySlug(slug: string): StaticAircraftRecord | null {
  const clean = slug.trim();
  if (!clean) return null;
  return NORMALIZED_AIRCRAFTS.find((row) => row.slug === clean) ?? null;
}