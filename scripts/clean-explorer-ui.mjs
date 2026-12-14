import fs from 'node:fs';
import path from 'node:path';

const targetPath = path.resolve('src/components/CreditCardsExplorer.tsx');
let content = fs.readFileSync(targetPath, 'utf8');
const hadCrlf = content.includes('\r\n');
content = content.replace(/\r\n/g, '\n');

// Clean UTF-8 / Windows-1252 mojibake sequences
content = content
  .replaceAll('\u00e2\u201a\u00b9', '\u20b9')
  .replaceAll('\u00e2\u0153\u201c', '\u2713')
  .replaceAll('\u00e2\u20ac\u00a2', '\u2022')
  .replaceAll('â‚¹', '₹')
  .replaceAll('âœ“', '✓')
  .replaceAll('â€¢', '•');

// Show fee-waived vs fee-recovered clearly when simulator is open
const oldStatusBranch = `) : isFeeRecovered ? (
                          <span className="font-bold text-emerald-700">
                            ✓ Fee Recovered at {formatInr(plannedAnnualSpend)}
                            {netValue > 0 ? \` (+\${formatInr(netValue)} net)\` : ''}
                          </span>`;

const newStatusBranch = `) : isFeeWaived ? (
                          <span className="font-bold text-emerald-700">
                            ✓ Fee Waived at {formatInr(plannedAnnualSpend)}
                            {netValue > 0 ? \` (+\${formatInr(netValue)}/yr base)\` : ''}
                          </span>
                        ) : isFeeRecovered ? (
                          <span className="font-bold text-emerald-700">
                            ✓ Fee Recovered at {formatInr(plannedAnnualSpend)}
                            {netValue > 0 ? \` (+\${formatInr(netValue)} net)\` : ''}
                          </span>`;

if (content.includes(oldStatusBranch)) {
  content = content.replace(oldStatusBranch, newStatusBranch);
}

const output = hadCrlf ? content.replace(/\n/g, '\r\n') : content;
fs.writeFileSync(targetPath, output, 'utf8');
console.log('Cleaned mojibake and updated waiver status display.');