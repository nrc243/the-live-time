import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';

const csvPath = 'D:\\missing-card-images.csv';
const outDir = 'D:\\card-images';
fs.mkdirSync(outDir, { recursive: true });

if (!fs.existsSync(csvPath)) {
  console.error('Missing D:\\missing-card-images.csv. Run the export command first.');
  process.exit(1);
}

// Simple CSV line parser handling quoted fields
function parseCsvLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

const rawLines = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).filter(Boolean);
const headers = parseCsvLine(rawLines[0]);
const idxFile = headers.indexOf('FileName');
const idxUrl = headers.indexOf('official_url');
const idxName = headers.indexOf('name');

const rows = rawLines.slice(1).map((line) => {
  const cols = parseCsvLine(line);
  return {
    fileName: (cols[idxFile] || '').trim(),
    url: (cols[idxUrl] || '').trim(),
    name: (cols[idxName] || '').trim(),
  };
});

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  userAgent:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  viewport: { width: 1440, height: 900 },
});

let downloaded = 0;
let skipped = 0;
let failed = 0;

for (const row of rows) {
  if (!row.fileName) continue;
  const destPath = path.join(outDir, row.fileName);
  if (fs.existsSync(destPath)) {
    skipped++;
    continue;
  }
  if (!row.url.startsWith('https://')) {
    console.log(`[SKIP URL] ${row.fileName} -> no https official_url`);
    failed++;
    continue;
  }

  const page = await context.newPage();
  try {
    await page.goto(row.url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForTimeout(2000);

    // Find best <img> candidate on page
    const candidates = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs
        .map((img) => {
          const rect = img.getBoundingClientRect();
          const w = img.naturalWidth || rect.width || 0;
          const h = img.naturalHeight || rect.height || 0;
          const src = img.currentSrc || img.getAttribute('src') || '';
          const alt = (img.getAttribute('alt') || '').toLowerCase();
          return { src, alt, w, h };
        })
        .filter((c) => c.src && !c.src.startsWith('data:image/svg') && c.w >= 120 && c.h >= 70);
    });

    const keywords = row.name
      .toLowerCase()
      .replace(/\b(credit|card|bank|india|rupay|visa|mastercard)\b/g, '')
      .split(/\s+/)
      .filter((t) => t.length > 2);

    candidates.sort((a, b) => {
      const aHit = keywords.some((k) => a.alt.includes(k) || a.src.toLowerCase().includes(k)) ? 1 : 0;
      const bHit = keywords.some((k) => b.alt.includes(k) || b.src.toLowerCase().includes(k)) ? 1 : 0;
      if (aHit !== bHit) return bHit - aHit;
      // Prefer card-like aspect ratios (horizontal ~1.3-1.9 or vertical ~0.5-0.75)
      const aRatio = a.h ? a.w / a.h : 0;
      const bRatio = b.h ? b.w / b.h : 0;
      const aGoodRatio = (aRatio >= 1.25 && aRatio <= 2.1) || (aRatio >= 0.45 && aRatio <= 0.8) ? 1 : 0;
      const bGoodRatio = (bRatio >= 1.25 && bRatio <= 2.1) || (bRatio >= 0.45 && bRatio <= 0.8) ? 1 : 0;
      if (aGoodRatio !== bGoodRatio) return bGoodRatio - aGoodRatio;
      return b.w * b.h - a.w * a.h;
    });

    const best = candidates[0];
    if (!best) {
      console.log(`[NO IMG] ${row.fileName} (${row.url})`);
      failed++;
      await page.close();
      continue;
    }

    const resolvedUrl = new URL(best.src, row.url).toString();
    const imgRes = await context.request.get(resolvedUrl, { timeout: 20000 });
    if (!imgRes.ok()) {
      console.log(`[HTTP ${imgRes.status()}] ${row.fileName} -> ${resolvedUrl}`);
      failed++;
      await page.close();
      continue;
    }

    const buf = Buffer.from(await imgRes.body());
    await sharp(buf)
      .resize({ width: 640, withoutEnlargement: false })
      .png({ compressionLevel: 9 })
      .toFile(destPath);

    downloaded++;
    console.log(`[OK] ${row.fileName} (${best.w}x${best.h}) <- ${resolvedUrl}`);
  } catch (err) {
    failed++;
    console.log(`[ERR] ${row.fileName}: ${err.message}`);
  } finally {
    await page.close().catch(() => {});
  }
}

await browser.close();
console.log(`Finished. Downloaded: ${downloaded}, Skipped (existing): ${skipped}, Needs manual grab: ${failed}`);