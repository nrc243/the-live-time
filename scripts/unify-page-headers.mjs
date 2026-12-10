import fs from 'node:fs';

function writeUtf8(filePath, content) {
  fs.writeFileSync(filePath, content.replace(/\r\n/g, '\n'), 'utf8');
}

// 1. /attractions/page.tsx
{
  const p = 'src/app/[locale]/attractions/page.tsx';
  let raw = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  raw = raw.replace(
    /<section className="relative overflow-hidden border-b[\s\S]*?<\/section>/,
    `<section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            {t('heroTitle')}
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            {t('heroSubtitle')}
          </p>
        </div>
      </section>`
  );
  raw = raw.replace("import { HeroSavingsInfographic } from '@/components/TravelVisualInfographics';\n", '');
  raw = raw.replace(
    /const \[t, tVis, comparisonData\] = await Promise\.all\(\[\s*getTranslations\(\{ locale, namespace: 'Home' \}\),\s*getTranslations\(\{ locale, namespace: 'Visuals' \}\),\s*getLiveComparisonData\(\),\s*\]\);/,
    `const [t, comparisonData] = await Promise.all([
    getTranslations({ locale, namespace: 'Home' }),
    getLiveComparisonData(),
  ]);`
  );
  writeUtf8(p, raw);
}

// 2. /banking/page.tsx
{
  const p = 'src/app/[locale]/banking/page.tsx';
  let raw = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  raw = raw.replace(
    /<section className="border-b border-slate-200[\s\S]*?<\/section>/,
    `<section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            Compare Savings Accounts &amp; Indian Banks
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            Filter Public Sector, Private, Neo Banks, Small Finance, Payments, and Co-operative banks to compare live interest yields and minimum balance rules.
          </p>
        </div>
      </section>`
  );
  writeUtf8(p, raw);
}

// 3. /aviation/page.tsx
{
  const p = 'src/app/[locale]/aviation/page.tsx';
  let raw = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  raw = raw.replace(
    /<section className="border-b border-slate-200[\s\S]*?<\/section>/,
    `<section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            Aviation Guides, Fleet Specs, Lounges &amp; Airline Cards
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            Editorial flight guides, aircraft comparisons, airport lounge access rules, country-wise airlines, and airline reward cards.
          </p>
        </div>
      </section>`
  );
  writeUtf8(p, raw);
}

// 4. /picks/page.tsx
{
  const p = 'src/app/[locale]/picks/page.tsx';
  let raw = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  raw = raw.replace(
    /<section className="border-b border-slate-200[\s\S]*?<\/section>/,
    `<section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1528]">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            Affiliate Picks &amp; Travel Essentials
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            Category-wise travel gear, eSIMs, financial tools, and verified partner offers tested and recommended for smarter trips.
          </p>
        </div>
      </section>`
  );
  writeUtf8(p, raw);
}

// 5. Also align Aviation subpages (/aircrafts, /lounges, /airlines, /articles) to py-4 sm:py-5 & text-xl sm:text-2xl
for (const sub of [
  'src/app/[locale]/aviation/aircrafts/page.tsx',
  'src/app/[locale]/aviation/lounges/page.tsx',
  'src/app/[locale]/aviation/airlines/page.tsx',
  'src/app/[locale]/aviation/articles/page.tsx',
]) {
  if (!fs.existsSync(sub)) continue;
  let raw = fs.readFileSync(sub, 'utf8').replace(/\r\n/g, '\n');
  raw = raw.replace(/px-4 py-8 sm:px-6 lg:px-8/g, 'px-4 py-4 sm:px-6 sm:py-5 lg:px-8');
  raw = raw.replace(/text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl/g, 'text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl');
  raw = raw.replace(/mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base/g, 'mt-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm');
  writeUtf8(sub, raw);
}

console.log('Unified page headers across Attractions, Banking, Aviation, and Picks.');