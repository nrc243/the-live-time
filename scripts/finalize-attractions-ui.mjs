import fs from 'node:fs';

function readNorm(p) {
  return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
}
function writeUtf8(p, c) {
  fs.writeFileSync(p, c.replace(/\n/g, '\r\n'), 'utf8');
}

// 1. Tighten bottom spacing of DestinationSpotlightGrid in TravelVisualInfographics.tsx
const visPath = 'src/components/TravelVisualInfographics.tsx';
if (fs.existsSync(visPath)) {
  let vis = readNorm(visPath);
  vis = vis.replace(
    /<section className="mx-auto max-w-7xl px-4 [^"]*">/,
    '<section className="mx-auto max-w-7xl px-4 pt-2 pb-0 sm:px-6 lg:px-8">'
  );
  writeUtf8(visPath, vis);
}

// 2. Tighten top gap on #compare-feed and category bar in AttractionComparisonExplorer.tsx
const expPath = 'src/components/AttractionComparisonExplorer.tsx';
if (fs.existsSync(expPath)) {
  let exp = readNorm(expPath);
  exp = exp.replace(
    /id="compare-feed"\s+className="[^"]*"/,
    'id="compare-feed" className="mx-auto max-w-7xl scroll-mt-44 overflow-x-hidden px-4 pt-0 pb-6 sm:px-6 lg:px-8"'
  );
  exp = exp.replace(
    /className="sticky top-14 z-20 -mx-4 [^"]*"/,
    'className="sticky top-14 z-20 -mx-4 mb-2 border-b border-slate-200 bg-slate-50/95 px-4 py-2 backdrop-blur-sm sm:mx-0 sm:rounded-xl sm:border"'
  );
  writeUtf8(expPath, exp);
}

// 3. Replace "Attractions & Passes" -> "Attractions" across src/ and messages/
function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx?|jsx?|mjs|json)$/.test(entry.name)) out.push(full);
  }
  return out;
}

for (const file of [...walk('src'), ...walk('messages')]) {
  const orig = readNorm(file);
  const updated = orig
    .replace(/Attractions &amp; Passes/g, 'Attractions')
    .replace(/Attractions & Passes/g, 'Attractions');
  if (updated !== orig) {
    writeUtf8(file, updated);
    console.log('Updated:', file);
  }
}