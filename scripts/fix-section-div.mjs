import fs from 'node:fs';

const filePath = 'src/components/AttractionComparisonExplorer.tsx';
let content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
const lines = content.split('\n');

// Remove stray </div> immediately following <section className="order-1 min-w-0 space-y-4 lg:order-2 lg:col-span-9">
const secIdx = lines.findIndex((l) =>
  l.includes('<section className="order-1 min-w-0 space-y-4 lg:order-2 lg:col-span-9">')
);

if (secIdx !== -1 && lines[secIdx + 1]?.trim() === '</div>') {
  lines.splice(secIdx + 1, 1);
  console.log('Removed stray </div> right after <section>.');
}

fs.writeFileSync(filePath, lines.join('\n').replace(/\n/g, '\r\n'), 'utf8');