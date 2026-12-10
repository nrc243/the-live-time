import fs from 'node:fs';

function writeUtf8(filePath, content) {
  fs.writeFileSync(filePath, content.replace(/\n/g, '\r\n'), 'utf8');
}

function readNorm(filePath) {
  return fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
}

// 1. TravelVisualInfographics.tsx: remove bottom padding/gap on DestinationSpotlightGrid
const visPath = 'src/components/TravelVisualInfographics.tsx';
if (fs.existsSync(visPath)) {
  let vis = readNorm(visPath);
  vis = vis.replace(
    /(<section className="mx-auto max-w-7xl px-4 )pt-2 pb-\d+( sm:px-6 lg:px-8">)/,
    '$1pt-2 pb-0$2'
  );
  vis = vis.replace(
    /(<section className="mx-auto max-w-7xl px-4 )pt-\d+( sm:px-6 lg:px-8">)/,
    '$1pt-2 pb-0$2'
  );
  writeUtf8(visPath, vis);
  console.log('Updated TravelVisualInfographics.tsx');
}

// 2. AttractionComparisonExplorer.tsx: tighten top gap on #compare-feed and keep sticky scroll clean
const expPath = 'src/components/AttractionComparisonExplorer.tsx';
if (fs.existsSync(expPath)) {
  let exp = readNorm(expPath);
  exp = exp.replace(
    /id="compare-feed"\s+className="([^"]*)"/,
    (_m, cls) => {
      const cleaned = cls
        .replace(/\bpt-\d+(\.\d+)?\b/g, 'pt-0')
        .replace(/\bscroll-mt-\d+\b/g, 'scroll-mt-44');
      const withScrollMt = cleaned.includes('scroll-mt-') ? cleaned : `${cleaned} scroll-mt-44`;
      return `id="compare-feed" className="${withScrollMt}"`;
    }
  );
  exp = exp.replace(
    /(className="sticky top-14 z-20 -mx-4 )mb-\d+( border-b border-slate-200 bg-slate-50\/95 px-4 )py-\d+/,
    '$1mb-2$2py-2'
  );
  writeUtf8(expPath, exp);
  console.log('Updated AttractionComparisonExplorer.tsx');
}

// 3. src/app/[locale]/attractions/page.tsx: set hero heading text directly to "Attractions & Deals"
const pagePath = 'src/app/[locale]/attractions/page.tsx';
if (fs.existsSync(pagePath)) {
  let page = readNorm(pagePath);
  page = page.replace(/\{t\('heroTitle'\)\}/, 'Attractions & Deals');
  writeUtf8(pagePath, page);
  console.log('Updated src/app/[locale]/attractions/page.tsx hero heading to Attractions & Deals');
}

// 4. Rename "Attractions & Passes" -> "Attractions" across src/ and messages/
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
  const next = orig
    .replace(/Attractions &amp; Passes/g, 'Attractions')
    .replace(/Attractions & Passes/g, 'Attractions')
    .replace(/Compare Attraction Prices &amp; Stackable Credit Card Offers/g, 'Attractions & Deals')
    .replace(/Compare Attraction Prices & Stackable Credit Card Offers/g, 'Attractions & Deals');
  if (next !== orig) {
    writeUtf8(file, next);
    console.log('Renamed in:', file);
  }
}