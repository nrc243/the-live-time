import airlinesJson from '@/data/aviation-airlines.json';

export interface StaticAirlineRecord {
    id: string;
    name: string;
    iata_code?: string | null;
    icao_code?: string | null;
    country?: string | null;
    region?: string | null;
    airline_type?: string | null;
    alliance?: string | null;
    hub_airports?: string[] | string | null;
    loyalty_program?: string | null;
    website_url?: string | null;
    logo_url?: string | null;
    notes?: string | null;
    sort_order?: number | null;
}

const NORMALIZED_AIRLINES: StaticAirlineRecord[] = (
    Array.isArray(airlinesJson) ? (airlinesJson as StaticAirlineRecord[]) : []
)
    .map((row) => ({
        ...row,
        name: String(row.name || '').trim(),
        iata_code: row.iata_code ? String(row.iata_code).trim().toUpperCase() : null,
        icao_code: row.icao_code ? String(row.icao_code).trim().toUpperCase() : null,
    }))
    .sort((a, b) => {
        const orderA = Number.isFinite(Number(a.sort_order)) ? Number(a.sort_order) : 9999;
        const orderB = Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 9999;
        if (orderA !== orderB) return orderA - orderB;
        return a.name.localeCompare(b.name);
    });

export function getStaticAirlines(): StaticAirlineRecord[] {
    return NORMALIZED_AIRLINES;
}

export function getStaticAirlineByCode(code: string): StaticAirlineRecord | null {
    const clean = code.trim().toUpperCase();
    if (!clean) return null;
    return (
        NORMALIZED_AIRLINES.find(
            (row) => row.iata_code === clean || row.icao_code === clean
        ) ?? null
    );
}