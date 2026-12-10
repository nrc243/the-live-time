import fs from 'node:fs';

const filePath = 'src/components/AttractionComparisonExplorer.tsx';
let content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
let lines = content.split('\n');

// 1. Remove stray </div> immediately after <section className="order-1 min-w-0 space-y-4 lg:order-2 lg:col-span-9">
const secIdx = lines.findIndex((l) =>
  l.includes('<section className="order-1 min-w-0 space-y-4 lg:order-2 lg:col-span-9">')
);
if (secIdx !== -1 && lines[secIdx + 1]?.trim() === '</div>') {
  lines.splice(secIdx + 1, 1);
}

// 2. Remove any lines rendering {t('attractionsCount', ...)}
lines = lines.filter((l) => !l.includes("t('attractionsCount'"));

fs.writeFileSync(filePath, lines.join('\n').replace(/\n/g, '\r\n'), 'utf8');
console.log('Removed attractionsCount lines and stray section </div>.');