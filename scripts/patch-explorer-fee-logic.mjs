import fs from 'node:fs';
import path from 'node:path';

const targetPath = path.resolve('src/components/CreditCardsExplorer.tsx');
let content = fs.readFileSync(targetPath, 'utf8');
const hadCrlf = content.includes('\r\n');
content = content.replace(/\r\n/g, '\n');

// 1. Fix mojibake sequences
content = content
  .replaceAll('â‚¹', '₹')
  .replaceAll('âœ“', '✓')
  .replaceAll('â€¢', '•');

// 2. Replace calculation block inside filteredCards.map((card) => { ... return (
const calcRegex =
  /(const isFeeRecovered\s*=\s*card\.isLifetimeFree \|\| plannedAnnualSpend >= card\.feeOffsetSpend;\s*const annualRewardValue\s*=\s*\(plannedAnnualSpend \/ card\.baseSpendUnit\) \*\s*card\.basePointsPerUnit \*\s*card\.pointValueInr;\s*const netValue\s*=\s*Math\.round\(\s*annualRewardValue - card\.annualFeeWithGst\s*\);)/;

const replacementCalc = `const effectiveFeeWithGst = card.isLifetimeFree
              ? 0
              : card.annualFeeWithGst > 0
                ? card.annualFeeWithGst
                : Math.round(card.annualFee * 1.18);
            const baseRatePerRupee =
              card.baseSpendUnit > 0
                ? (card.basePointsPerUnit * card.pointValueInr) / card.baseSpendUnit
                : 0;
            const effectiveOffsetSpend = card.isLifetimeFree
              ? 0
              : card.feeOffsetSpend > 0
                ? card.feeOffsetSpend
                : baseRatePerRupee > 0 && effectiveFeeWithGst > 0
                  ? Math.ceil(effectiveFeeWithGst / baseRatePerRupee)
                  : 0;
            const isFeeWaived =
              card.isLifetimeFree ||
              (card.feeWaiverSpend > 0 && plannedAnnualSpend >= card.feeWaiverSpend);
            const isFeeRecovered =
              isFeeWaived ||
              (effectiveOffsetSpend > 0 && plannedAnnualSpend >= effectiveOffsetSpend);
            const annualRewardValue = plannedAnnualSpend * baseRatePerRupee;
            const effectiveFeeCost = isFeeWaived ? 0 : effectiveFeeWithGst;
            const netValue = Math.round(annualRewardValue - effectiveFeeCost);`;

if (calcRegex.test(content)) {
  content = content.replace(calcRegex, replacementCalc);
  console.log('Replaced calculation block.');
} else {
  console.log('Calculation block already updated or slightly formatted differently.');
}

// 3. Replace badge & remaining spend display
content = content.replace(
  /\{card\.isLifetimeFree\s*\?\s*'₹0 \(LTF\)'\s*:\s*formatInr\(card\.feeOffsetSpend\)\}/g,
  "{card.isLifetimeFree ? '₹0 (LTF)' : effectiveOffsetSpend > 0 ? formatInr(effectiveOffsetSpend) : 'N/A'}"
);

content = content.replaceAll(
  'card.feeOffsetSpend - plannedAnnualSpend',
  'Math.max(0, effectiveOffsetSpend - plannedAnnualSpend)'
);

const output = hadCrlf ? content.replace(/\n/g, '\r\n') : content;
fs.writeFileSync(targetPath, output, 'utf8');
console.log('Wrote updated src/components/CreditCardsExplorer.tsx');