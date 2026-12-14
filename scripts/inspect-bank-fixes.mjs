import fs from 'node:fs';
import path from 'node:path';

const targetArg = process.argv[2] || 'D:\\card-fixes-hdfc-bank.json';
const targetPath = path.resolve(targetArg);

if (!fs.existsSync(targetPath)) {
  console.error(`File not found: ${targetPath}`);
  process.exit(1);
}

let raw = fs.readFileSync(targetPath, 'utf8');
raw = raw
  .replaceAll('â‚¹', '₹')
  .replaceAll('âœ“', '✓')
  .replaceAll('â€¢', '•');

fs.writeFileSync(targetPath, raw, 'utf8');

const list = JSON.parse(raw);
console.log(`Loaded ${list.length} entries from ${targetPath}\n`);

for (const c of list) {
  console.log('--------------------------------------------------');
  console.log('Slug:         ', c.slug);
  console.log('Name:         ', c.name);
  console.log('Flags:        ', c._audit_flags);
  console.log('Fee / +GST:   ', c.annual_fee, '/', c.annual_fee_with_gst);
  console.log('Waiver / Off: ', c.fee_waiver_spend, '/', c.fee_offset_spend);
  console.log('Waiver Label: ', c.fee_waiver_label);
  console.log('Best Used For:', c.best_used_for);
  console.log('Details:      ', (c.complimentary_details || []).join(' | '));
}