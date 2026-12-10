import fs from 'node:fs';

function readNorm(p) {
  return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
}
function writeUtf8(p, c) {
  fs.writeFileSync(p, c.replace(/\n/g, '\r\n'), 'utf8');
}

const visPath = 'src/components/TravelVisualInfographics.tsx';
if (fs.existsSync(visPath)) {
  let vis = readNorm(visPath);
  // Tighten bottom spacing on DestinationSpotlightGrid section & row
  vis = vis.replace(
    /(<section\b[^>]*className=")([^"]*)(")/,
    (_m, pre, cls, post) => {
      const nextCls = cls
        .replace(/\bpb-\d+(\.\d+)?\b/g, 'pb-0')
        .replace(/\bmb-\d+(\.\d+)?\b/g, 'mb-0');
      return `${pre}${nextCls}${post}`;
    }
  );
  vis = vis.replace(/\bsm:pb-0\b/g, 'sm:pb-0');
  vis = vis.replace(/\bpb-1\b/g, 'pb-0');
  writeUtf8(visPath, vis);
  console.log('Tightened bottom spacing in TravelVisualInfographics.tsx');
}

const expPath = 'src/components/AttractionComparisonExplorer.tsx';
if (fs.existsSync(expPath)) {
  let exp = readNorm(expPath);
  exp = exp.replace(
    /(id="compare-feed"\s+className=")([^"]*)(")/,
    (_m, pre, cls, post) => {
      const nextCls = cls
        .replace(/\bpt-\d+(\.\d+)?\b/g, 'pt-0')
        .replace(/\bmt-\d+(\.\d+)?\b/g, 'mt-0');
      return `${pre}${nextCls}${post}`;
    }
  );
  writeUtf8(expPath, exp);
  console.log('Tightened top spacing in AttractionComparisonExplorer.tsx');
}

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
    console.log('Updated nav/label in:', file);
  }
}