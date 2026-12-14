import fs from 'node:fs';
import path from 'node:path';

const csvPath = 'D:\\card-audit-report.csv';
const backupPath = 'D:\\credit-cards-full-backup.json';

if (!fs.existsSync(csvPath)) {
  console.error('Missing D:\\card-audit-report.csv. Run node .\\scripts\\audit-credit-cards.mjs first.');
  process.exit(1);
}

const bySlug = new Map(
  (fs.existsSync(backupPath) ? JSON.parse(fs.readFileSync(backupPath, 'utf8')) : []).map((c) => [
    c.slug,
    c,
  ])
);

const lines = fs
  .readFileSync(csvPath, 'utf8')
  .split(/\r?\n/)
  .filter((l) => l.trim().length > 0);

const groups = new Map();

for (const line of lines.slice(1)) {
  const cols = [...line.matchAll(/"([^"]*(?:""[^"]*)*)"/g)].map((m) =>
    m[1].replaceAll('""', '"')
  );
  if (cols.length < 10) continue;

  const [
    issuerBank,
    slug,
    name,
    flags,
    annualFee,
    ,
    expectedGst,
    waiverSpend,
    waiverLabel,
    offsetSpend,
  ] = cols;

  const bankKey =
    String(issuerBank || 'unknown')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'unknown';

  const full = bySlug.get(slug) || {};

  const entry = {
    slug,
    name,
    _audit_flags: flags,
    annual_fee: Number(annualFee ?? 0),
    annual_fee_with_gst: Number(expectedGst ?? 0),
    fee_waiver_spend: Number(waiverSpend ?? 0),
    fee_waiver_label: waiverLabel || '',
    fee_offset_spend: Number(offsetSpend ?? 0),
    best_used_for: full.best_used_for || '',
    complimentary_details: Array.isArray(full.complimentary_details)
      ? full.complimentary_details
      : [],
    exclusions_notes: full.exclusions_notes || '',
  };

  if (!groups.has(bankKey)) groups.set(bankKey, []);
  groups.get(bankKey).push(entry);
}

for (const [bankKey, rows] of [...groups.entries()].sort((a, b) => b[1].length - a[1].length)) {
  const outPath = path.join('D:\\', `card-fixes-${bankKey}.json`);
  fs.writeFileSync(outPath, JSON.stringify(rows, null, 2), 'utf8');
  console.log(`Wrote ${rows.length} cards -> ${outPath}`);
}