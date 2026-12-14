import fs from 'node:fs';
import path from 'node:path';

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
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  '';

if (!sbUrl || !sbKey) {
  console.error('Missing Supabase URL or key in environment or .env.local');
  process.exit(1);
}

const res = await fetch(
  `${sbUrl}/rest/v1/credit_cards?is_active=eq.true&select=*&order=issuer_bank.asc,name.asc`,
  {
    headers: {
      apikey: sbKey,
      Authorization: `Bearer ${sbKey}`,
    },
  }
);

if (!res.ok) {
  const errText = await res.text();
  console.error(`Supabase fetch failed (${res.status}): ${errText}`);
  process.exit(1);
}

const cards = await res.json();
const flaggedRows = [];
const flagCounts = new Map();

const bumpFlag = (flag, flagsArr) => {
  flagsArr.push(flag);
  flagCounts.set(flag, (flagCounts.get(flag) || 0) + 1);
};

for (const c of cards) {
  const flags = [];
  const annualFee = Number(c.annual_fee ?? 0);
  const feeWithGst = Number(c.annual_fee_with_gst ?? 0);
  const expectedGst = Math.round(annualFee * 1.18);
  const waiverSpend = Number(c.fee_waiver_spend ?? 0);
  const offsetSpend = Number(c.fee_offset_spend ?? 0);
  const isLtf = Boolean(c.is_lifetime_free);

  // 1. Fee, GST & waiver checks
  if (isLtf && annualFee > 0) bumpFlag('LTF_WITH_ANNUAL_FEE', flags);
  if (!isLtf && annualFee === 0) bumpFlag('ZERO_FEE_NOT_LTF', flags);
  if (Math.abs(feeWithGst - expectedGst) > 2) {
    bumpFlag(`GST_MISMATCH(${feeWithGst}_vs_${expectedGst})`, flags);
  }
  if (!isLtf && annualFee > 0 && waiverSpend <= 0 && !String(c.fee_waiver_label || '').trim()) {
    bumpFlag('MISSING_WAIVER_INFO', flags);
  }
  if (!isLtf && annualFee > 0 && offsetSpend <= 0) {
    bumpFlag('MISSING_OFFSET_SPEND', flags);
  }

  // 2. Description & key feature checks
  const bestUsedFor = String(c.best_used_for || '').trim();
  const features = Array.isArray(c.key_features) ? c.key_features.filter(Boolean) : [];
  const benefits = Array.isArray(c.complimentary_benefits) ? c.complimentary_benefits.filter(Boolean) : [];
  const details = Array.isArray(c.complimentary_details) ? c.complimentary_details.filter(Boolean) : [];

  if (bestUsedFor.length < 15) bumpFlag('WEAK_BEST_USED_FOR', flags);
  if (features.length < 2) bumpFlag('FEW_KEY_FEATURES', flags);
  if (benefits.length === 0) bumpFlag('NO_COMPLIMENTARY_BENEFITS', flags);

  // 3. Lounge spend criteria check
  const loungeHaystack = JSON.stringify({
    benefits,
    features,
    details,
    notes: c.exclusions_notes || '',
  }).toLowerCase();

  const mentionsLounge = loungeHaystack.includes('lounge');
  const hasSpendRule =
    /(spend|quarter|quarterly|month|monthly|prior\s+quarter|preceding|no\s+spend|unconditional|milestone|₹\s*\d|rs\.?\s*\d|\d+\s*k\b)/i.test(
      loungeHaystack
    );

  if (mentionsLounge && !hasSpendRule) {
    bumpFlag('LOUNGE_SPEND_CRITERIA_UNCLEAR', flags);
  }

  if (flags.length > 0) {
    flaggedRows.push({
      issuer_bank: c.issuer_bank || '',
      slug: c.slug || '',
      name: c.name || '',
      flags: flags.join(' | '),
      annual_fee: annualFee,
      annual_fee_with_gst: feeWithGst,
      expected_gst: expectedGst,
      fee_waiver_spend: waiverSpend,
      fee_waiver_label: c.fee_waiver_label || '',
      fee_offset_spend: offsetSpend,
      official_url: c.official_url || '',
    });
  }
}

const escapeCsv = (val) => `"${String(val ?? '').replaceAll('"', '""')}"`;
const csvLines = [
  [
    'issuer_bank',
    'slug',
    'name',
    'flags',
    'annual_fee',
    'annual_fee_with_gst',
    'expected_gst',
    'fee_waiver_spend',
    'fee_waiver_label',
    'fee_offset_spend',
    'official_url',
  ]
    .map(escapeCsv)
    .join(','),
  ...flaggedRows.map((r) =>
    [
      r.issuer_bank,
      r.slug,
      r.name,
      r.flags,
      r.annual_fee,
      r.annual_fee_with_gst,
      r.expected_gst,
      r.fee_waiver_spend,
      r.fee_waiver_label,
      r.fee_offset_spend,
      r.official_url,
    ]
      .map(escapeCsv)
      .join(',')
  ),
];

fs.writeFileSync('D:\\card-audit-report.csv', csvLines.join('\n'), 'utf8');
fs.writeFileSync('D:\\credit-cards-full-backup.json', JSON.stringify(cards, null, 2), 'utf8');

console.log(`Audited ${cards.length} active cards -> ${flaggedRows.length} cards flagged.`);
console.log('Saved backup: D:\\credit-cards-full-backup.json');
console.log('Saved report: D:\\card-audit-report.csv\n');

console.log('--- Top Issue Counts ---');
for (const [flag, count] of [...flagCounts.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`${flag}: ${count}`);
}

const byBank = new Map();
for (const r of flaggedRows) {
  const bank = r.issuer_bank || 'Unknown';
  byBank.set(bank, (byBank.get(bank) || 0) + 1);
}

console.log('\n--- Flagged Cards by Issuer Bank ---');
for (const [bank, count] of [...byBank.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`${bank}: ${count}`);
}