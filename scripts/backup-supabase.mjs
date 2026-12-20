import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns';
import { execFileSync } from 'node:child_process';

dns.setDefaultResultOrder('ipv4first');

for (const envFile of ['.env.local', '.env']) {
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
      }
    }
  }
}

const rawUrl =
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_URL = rawUrl.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const TABLES = [
  'credit_cards',
  'banking_institutions',
  'articles',
  'aviation_aircrafts',
  'aviation_lounges',
  'aviation_airlines',
  'attractions',
  'attraction_partner_deals',
  'offers',
  'brands',
  'affiliate_picks',
  'allowed_domains',
  'outbound_clicks',
];

const stamp = new Date().toISOString().slice(0, 10);
const outDir = path.join('backups', stamp);
fs.mkdirSync(outDir, { recursive: true });

function curlJson(url) {
  const raw = execFileSync(
    'curl.exe',
    [
      '-sS',
      '-4',
      '--max-time', '30',
      '-w', '\n%{http_code}',
      '-H', `apikey: ${SERVICE_KEY}`,
      '-H', `Authorization: Bearer ${SERVICE_KEY}`,
      url,
    ],
    { encoding: 'utf8' }
  );
  const splitIdx = raw.lastIndexOf('\n');
  const body = raw.slice(0, splitIdx);
  const status = Number(raw.slice(splitIdx + 1).trim());
  return { status, body };
}

const allData = {};

for (const table of TABLES) {
  const tableFile = path.join(outDir, `${table}.json`);
  if (fs.existsSync(tableFile)) {
    const existing = JSON.parse(fs.readFileSync(tableFile, 'utf8'));
    allData[table] = existing;
    console.log(`Reused ${table}: ${existing.length} rows`);
    continue;
  }

  const rows = [];
  let offset = 0;
  const pageSize = 1000;
  let skipped = false;

  while (true) {
    const url = `${SUPABASE_URL}/rest/v1/${table}?select=*&limit=${pageSize}&offset=${offset}`;
    const { status, body } = curlJson(url);
    if (status < 200 || status >= 300) {
      console.warn(`Skipped ${table}: HTTP ${status}`);
      skipped = true;
      break;
    }
    const batch = JSON.parse(body);
    rows.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }

  if (skipped) {
    allData[table] = [];
    continue;
  }

  allData[table] = rows;
  fs.writeFileSync(tableFile, JSON.stringify(rows, null, 2), 'utf8');
  console.log(`Backed up ${table}: ${rows.length} rows`);
}

fs.writeFileSync(
  path.join(outDir, `full_backup_${stamp}.json`),
  JSON.stringify(allData, null, 2),
  'utf8'
);
console.log(`\nSaved complete JSON backup to ${outDir}`);
