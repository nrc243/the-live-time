import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const replaceArrays = args.includes('--replace-arrays');
const fileArgIndex = args.findIndex((a) => !a.startsWith('--'));
const patchFilePath = fileArgIndex >= 0 ? path.resolve(args[fileArgIndex]) : '';

if (!patchFilePath || !fs.existsSync(patchFilePath)) {
  console.error('Usage: node ./scripts/apply-card-patches.mjs <path-to-patch.json> [--dry-run] [--replace-arrays]');
  process.exit(1);
}

const envPath = path.resolve('.env.local');
if (fs.existsSync(envPath)) {
  for (const raw of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq > 0) {
      const key = line.slice(0, eq).trim();
      const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const rawUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const sbUrl = rawUrl.replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
const sbKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  '';

if (!sbUrl || !sbKey) {
  console.error('Missing SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY/SUPABASE_SECRET_KEY in .env.local');
  process.exit(1);
}

const rawJson = JSON.parse(fs.readFileSync(patchFilePath, 'utf8'));
const patches = Array.isArray(rawJson) ? rawJson : Array.isArray(rawJson.cards) ? rawJson.cards : [];

if (patches.length === 0) {
  console.error('Patch file contains no card entries.');
  process.exit(1);
}

const ALLOWED_FIELDS = new Set([

  'annual_fee',
  'annual_fee_with_gst',
  'fee_waiver_spend',
  'fee_waiver_label',
  'is_lifetime_free',
  'fee_offset_spend',
  'fee_offset_explanation',
  'best_used_for',
  'key_features',
  'complimentary_benefits',
  'complimentary_details',
  'exclusions_notes',
  'base_points_per_unit',
  'base_spend_unit',
  'point_value_inr',
    'base_earn_label',
    'accelerated_points_per_unit',
    'accelerated_spend_unit',
    'accelerated_earn_label',
  'forex_markup',
  'transfer_partners',
  'card_category',
  'use_cases',
  'fast_track_ways',
]);

const ARRAY_FIELDS = new Set([
  'key_features',
  'complimentary_benefits',
  'complimentary_details',
]);

const headers = {
  apikey: sbKey,
  Authorization: `Bearer ${sbKey}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
};

const mergeStringArray = (existingArr, incomingArr, shouldReplace) => {
  const cleanIncoming = Array.isArray(incomingArr)
    ? incomingArr.map((x) => String(x ?? '').trim()).filter(Boolean)
    : [];
  if (shouldReplace) return cleanIncoming;
  const base = Array.isArray(existingArr)
    ? existingArr.map((x) => String(x ?? '').trim()).filter(Boolean)
    : [];
  const seen = new Set(base.map((s) => s.toLowerCase()));
  for (const item of cleanIncoming) {
    if (!seen.has(item.toLowerCase())) {
      base.push(item);
      seen.add(item.toLowerCase());
    }
  }
  return base;
};

const nowIso = new Date().toISOString();
let updatedCount = 0;
let skippedCount = 0;
let errorCount = 0;

for (const entry of patches) {
  const slug = String(entry.slug || '').trim();
  const id = entry.id;

  if (!slug && !id) {
    console.warn('[SKIP] Entry missing both "slug" and "id".');
    skippedCount++;
    continue;
  }

  const filter = slug
    ? `slug=eq.${encodeURIComponent(slug)}`
    : `id=eq.${encodeURIComponent(String(id))}`;

  const existingRes = await fetch(`${sbUrl}/rest/v1/credit_cards?${filter}&select=*&limit=1`, {
    headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
  });

  if (!existingRes.ok) {
    console.error(`[ERR] Lookup failed for ${slug || id}: ${existingRes.status}`);
    errorCount++;
    continue;
  }

  const existingRows = await existingRes.json();
  if (!Array.isArray(existingRows) || existingRows.length === 0) {
    console.warn(`[NOT FOUND] No matching row for ${slug || id}`);
    skippedCount++;
    continue;
  }

  const current = existingRows[0];
  const payload = {};

  for (const [key, val] of Object.entries(entry)) {
    if (key === 'slug' || key === 'id' || key === 'issuer_bank' || key === 'name') continue;
    if (!ALLOWED_FIELDS.has(key)) continue;

    if (ARRAY_FIELDS.has(key)) {
      payload[key] = mergeStringArray(current[key], val, replaceArrays);
    } else {
      payload[key] = val;
    }
  }

  if (
    Object.prototype.hasOwnProperty.call(payload, 'annual_fee') &&
    !Object.prototype.hasOwnProperty.call(payload, 'annual_fee_with_gst')
  ) {
    payload.annual_fee_with_gst = Math.round(Number(payload.annual_fee || 0) * 1.18);
  }

  if (Object.keys(payload).length === 0) {
    console.warn(`[SKIP] No editable fields in patch for ${current.slug}`);
    skippedCount++;
    continue;
  }

  payload.last_verified_at = nowIso;
  payload.updated_at = nowIso;

  if (dryRun) {
    console.log(`[DRY-RUN] ${current.slug} (${current.issuer_bank}):`, JSON.stringify(payload));
    updatedCount++;
    continue;
  }

  const patchRes = await fetch(`${sbUrl}/rest/v1/credit_cards?id=eq.${current.id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(payload),
  });

  if (!patchRes.ok) {
    const errBody = await patchRes.text();
    console.error(`[ERR] Update failed for ${current.slug} (${patchRes.status}): ${errBody}`);
    errorCount++;
    continue;
  }

  console.log(`[UPDATED] ${current.slug} (${current.issuer_bank}) -> fields: ${Object.keys(payload).join(', ')}`);
  updatedCount++;
}

console.log(`\nSummary (${dryRun ? 'DRY-RUN' : 'LIVE'}): updated=${updatedCount}, skipped=${skippedCount}, errors=${errorCount}`);