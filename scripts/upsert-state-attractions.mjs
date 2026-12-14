import fs from 'node:fs';

for (const envFile of ['.env.local', '.env']) {
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    }
  }
}

const rawUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const sbKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const restBase = rawUrl.endsWith('/rest/v1') ? rawUrl : `${rawUrl}/rest/v1`;

if (!rawUrl || !sbKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local / .env');
  process.exit(1);
}

const seed = JSON.parse(fs.readFileSync('D:\\indian-state-attractions-seed.json', 'utf8'));
const items = seed.attractions || [];

const seenWikidata = new Set();
const seenSlugs = new Set();
const rows = [];

for (const item of items) {
  const wid = item.wikidata_id || null;
  const slug = item.slug;
  if (!slug || seenSlugs.has(slug)) continue;
  if (wid && seenWikidata.has(wid)) continue;

  seenSlugs.add(slug);
  if (wid) seenWikidata.add(wid);

  rows.push({
    wikidata_id: wid,
    slug,
    name: item.name,
    state_code: item.state_code,
    state_name: item.state_name,
    region_type: item.region_type || 'State',
    primary_category: item.primary_category || 'Heritage & Landmarks',
    tags: Array.isArray(item.tags) ? item.tags.slice(0, 2) : [item.primary_category || 'Heritage & Landmarks'],
    short_summary: item.short_summary || '',
    is_unesco: Boolean(item.is_unesco),
    latitude: item.latitude ?? null,
    longitude: item.longitude ?? null,
    image_url: item.image_url || null,
    wikipedia_url: item.wikipedia_url || null,
    official_url: item.wikipedia_url || null,
    affiliate_url: null,
    coupon_code: null,
    rating: 4.5,
    is_featured: Boolean(item.is_unesco),
    is_active: true,
    sort_order: rows.length + 1,
  });
}

console.log(`Deduplicated ${items.length} seed entries -> ${rows.length} unique rows.`);

const BATCH_SIZE = 50;
let upserted = 0;

for (let i = 0; i < rows.length; i += BATCH_SIZE) {
  const batch = rows.slice(i, i + BATCH_SIZE);
  const res = await fetch(`${restBase}/state_attractions?on_conflict=slug`, {
    method: 'POST',
    headers: {
      apikey: sbKey,
      Authorization: `Bearer ${sbKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(batch),
  });

  if (!res.ok) {
    console.error(`Batch ${Math.floor(i / BATCH_SIZE) + 1} failed: HTTP ${res.status}`, await res.text());
    process.exit(1);
  }

  upserted += batch.length;
  console.log(`Upserted ${upserted}/${rows.length} rows...`);
}

console.log(`Done! Successfully upserted ${upserted} unique attractions into state_attractions.`);