import fs from 'node:fs';

for (const f of ['.env.local', '.env']) {
  if (fs.existsSync(f)) {
    for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
      }
    }
  }
}

const raw = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const base = raw.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  '';

const url = `${base}/rest/v1/credit_cards?select=id&limit=1`;
console.log('RAW:', raw);
console.log('URL:', url, 'KEY_LEN:', key.length);

const res = await fetch(url, {
  headers: { apikey: key, Authorization: `Bearer ${key}` },
});
console.log('STATUS:', res.status, await res.text());
