import loungesJson from '@/data/aviation-lounges.json';

export interface StaticLoungeRecord {
    id: string;
    lounge_name: string;
    airport_code: string;
    airport_name: string;
    city: string;
    country: string;
    terminal?: string | null;
    access_networks?: string[] | string | null;
    eligible_cards_note?: string | null;
    amenities?: string[] | string | null;
    operating_hours?: string | null;
    rating?: number | string | null;
    sort_order?: number | null;
}

function normalizeStringList(value: unknown): string[] {
    if (Array.isArray(value)) {
        return value.map((v) => String(v).trim()).filter(Boolean);
    }
    if (typeof value === 'string' && value.trim()) {
        return value
            .split(/[,|]/)
            .map((v) => v.trim())
            .filter(Boolean);
    }
    return [];
}

const NORMALIZED_LOUNGES: StaticLoungeRecord[] = (
    Array.isArray(loungesJson) ? (loungesJson as StaticLoungeRecord[]) : []
)
    .map((row) => ({
        ...row,
        airport_code: String(row.airport_code || '').trim().toUpperCase(),
        lounge_name: String(row.lounge_name || '').trim(),
        city: String(row.city || '').trim(),
        country: String(row.country || '').trim(),
        access_networks: normalizeStringList(row.access_networks),
        amenities: normalizeStringList(row.amenities),
    }))
    .sort((a, b) => {
        const orderA = Number.isFinite(Number(a.sort_order)) ? Number(a.sort_order) : 9999;
        const orderB = Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 9999;
        if (orderA !== orderB) return orderA - orderB;
        const airportCmp = a.airport_code.localeCompare(b.airport_code);
        if (airportCmp !== 0) return airportCmp;
        return a.lounge_name.localeCompare(b.lounge_name);
    });

export function getStaticLounges(): StaticLoungeRecord[] {
    return NORMALIZED_LOUNGES;
}

export function getStaticLoungesByAirport(airportCode: string): StaticLoungeRecord[] {
    const code = airportCode.trim().toUpperCase();
    if (!code) return [];
    return NORMALIZED_LOUNGES.filter((lounge) => lounge.airport_code === code);
}

export function getStaticLoungeById(id: string): StaticLoungeRecord | null {
    const cleanId = id.trim();
    if (!cleanId) return null;
    return NORMALIZED_LOUNGES.find((lounge) => lounge.id === cleanId) ?? null;
}