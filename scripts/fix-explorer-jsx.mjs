import fs from 'node:fs';

const filePath = 'src/components/AttractionComparisonExplorer.tsx';
let content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
const lines = content.split('\n');

// 1. Remove any misplaced </div> or </details> lines right around <AdBanner
const adIdx = lines.findIndex((l) => l.includes('<AdBanner'));
const cleaned = lines.filter((line, idx) => {
  const t = line.trim();
  if (adIdx !== -1 && idx > adIdx && idx < adIdx + 8 && (t === '</div>' || t === '</details>')) {
    return false;
  }
  return true;
});

// 2. Find the closing </div> of the filter card right before "{/* Live Trending Bank & Card Offers"
const bankOffersIdx = cleaned.findIndex((l) =>
  l.includes('{/* Live Trending Bank & Card Offers')
);

if (bankOffersIdx === -1) {
  throw new Error('Could not find Live Trending Bank & Card Offers comment');
}

let filterCardCloseIdx = -1;
for (let i = bankOffersIdx - 1; i >= 0; i--) {
  if (cleaned[i].trim() === '</div>') {
    filterCardCloseIdx = i;
    break;
  }
}

if (filterCardCloseIdx === -1) {
  throw new Error('Could not find closing </div> of filter card');
}

// 3. Insert closing </div> (for line 570 wrapper) and </details> (for line 562 <details>) right after filterCardCloseIdx
const nextLines = [
  ...cleaned.slice(0, filterCardCloseIdx + 1),
  '            </div>',
  '          </details>',
  ...cleaned.slice(filterCardCloseIdx + 1),
];

fs.writeFileSync(filePath, nextLines.join('\n'), 'utf8');
console.log('Closed <details> and wrapper </div> cleanly after filter card.');