import fs from 'node:fs/promises';
import path from 'node:path';

interface ExportSpec {
  table: string;
  outFile: string;
  query: string;
}

const WARN_BYTES = 1_000_000;

const EXPORT_SPECS: ExportSpec[] = [
  // Attractions & deals
  {
    table: 'attractions',
    outFile: 'attractions.json',
    query:
      'is_active=eq.true&select=id,name,slug,attraction_type,city,country,description,rating,ticket_requirements,image_url,address,opening_hours,closures,public_transport,ratings,about_details,updated_at&order=rating.desc.nullslast,updated_at.desc',
  },
  {
    table: 'state_attractions',
    outFile: 'state-attractions.json',
    query:
      'is_active=eq.true&select=id,slug,name,state_code,state_name,region_type,primary_category,tags,short_summary,is_unesco,latitude,longitude,wikipedia_url,official_url,affiliate_url,coupon_code,rating,image_url,updated_at&order=is_featured.desc,sort_order.asc,name.asc',
  },
  {
    table: 'attraction_partner_deals',
    outFile: 'attraction-partner-deals.json',
    query:
      'is_active=eq.true&select=id,attraction_id,brand_id,offer_id,partner_type,ticket_tier_name,deal_price,original_price,currency,coupon_code,deal_summary',
  },
  {
    table: 'offers',
    outFile: 'offers.json',
    query:
      'is_active=eq.true&select=id,brand_id,title,coupon_code,description,first_seen_at,last_verified_at,expires_at,click_count',
  },
  {
    table: 'card_bank_offers',
    outFile: 'card-bank-offers.json',
    query:
      'is_active=eq.true&select=id,partner_brand_id,bank_or_network,offer_headline,promo_code,min_spend_note,first_seen_at,expires_at&order=first_seen_at.desc',
  },
  {
    table: 'brands',
    outFile: 'brands.json',
    query: 'is_active=eq.true&select=id,name,slug',
  },

  // Aviation & loyalty directories
  {
    table: 'aviation_aircrafts',
    outFile: 'aviation-aircrafts.json',
    query:
      'is_active=eq.true&select=id,model_name,slug,manufacturer,body_type,typical_seats,range_km,cruise_speed,cabin_highlights,notable_operators,operating_countries,image_url,image_credit,image_source_url,sort_order&order=sort_order.asc,model_name.asc',
  },
  {
    table: 'aviation_lounges',
    outFile: 'aviation-lounges.json',
    query:
      'is_active=eq.true&select=id,lounge_name,airport_code,airport_name,city,country,terminal,access_networks,eligible_cards_note,amenities,operating_hours,rating,sort_order&order=sort_order.asc,airport_code.asc,lounge_name.asc',
  },
  {
    table: 'aviation_airlines',
    outFile: 'aviation-airlines.json',
    query:
      'is_active=eq.true&select=id,name,iata_code,icao_code,country,region,airline_type,alliance,hub_airports,loyalty_program,website_url,logo_url,notes,sort_order&order=country.asc,sort_order.asc,name.asc',
  },
];

function resolveSupabaseConfig(): { url: string; key: string } {
  const explicit =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  let url = explicit.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');

  if (!url) {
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
    throw new Error(
      'Missing SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL or Supabase API key in environment.'
    );
  }

  return { url, key };
}

async function writeJsonAtomic(filePath: string, rows: unknown[]): Promise<number> {
  if (!Array.isArray(rows)) {
    throw new Error(`Expected array payload for ${filePath}`);
  }

  const serialized = JSON.stringify(rows, null, 2) + '\n';
  JSON.parse(serialized);

  const tmpPath = `${filePath}.${process.pid}.tmp`;
  await fs.writeFile(tmpPath, serialized, 'utf8');
  await fs.rename(tmpPath, filePath);

  const bytes = Buffer.byteLength(serialized, 'utf8');
  if (bytes > WARN_BYTES) {
    console.warn(
      `Size warning: ${path.basename(filePath)} is ${(bytes / 1024).toFixed(1)} KB`
    );
  }
  return bytes;
}

async function fetchAllRows(
  baseUrl: string,
  apiKey: string,
  spec: ExportSpec
): Promise<unknown[]> {
  const pageSize = 1000;
  const allRows: unknown[] = [];
  let offset = 0;

  while (true) {
    const endpoint = `${baseUrl}/rest/v1/${spec.table}?${spec.query}`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        Range: `${offset}-${offset + pageSize - 1}`,
        Prefer: 'count=exact',
      },
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Failed exporting ${spec.table} (${res.status}): ${body}`);
    }

    const batch = (await res.json()) as unknown[];
    if (!Array.isArray(batch) || batch.length === 0) break;

    allRows.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }

  return allRows;
}

async function main() {
  const { url, key } = resolveSupabaseConfig();
  const outDir = path.resolve(process.cwd(), 'src/data');
  await fs.mkdir(outDir, { recursive: true });

  const manifest: Record<string, { rows: number; bytes: number }> = {};

  for (const spec of EXPORT_SPECS) {
    try {
      const rows = await fetchAllRows(url, key, spec);
      const filePath = path.join(outDir, spec.outFile);
      const bytes = await writeJsonAtomic(filePath, rows);
      manifest[spec.outFile] = { rows: rows.length, bytes };
      console.log(
        `Exported ${spec.table} -> src/data/${spec.outFile} (${rows.length} rows)`
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`Skipped ${spec.table}: ${message}`);
    }
  }

  const meta = {
    exportedAt: new Date().toISOString(),
    files: manifest,
  };
  await fs.writeFile(
    path.join(outDir, '_manifest.json'),
    JSON.stringify(meta, null, 2) + '\n',
    'utf8'
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});