import fs from 'node:fs';

const INDIAN_REGIONS = [
  { code: 'AN', name: 'Andaman and Nicobar Islands', type: 'UT', wikiNames: ['Andaman and Nicobar Islands'] },
  { code: 'AP', name: 'Andhra Pradesh', type: 'State', wikiNames: ['Andhra Pradesh'] },
  { code: 'AR', name: 'Arunachal Pradesh', type: 'State', wikiNames: ['Arunachal Pradesh'] },
  { code: 'AS', name: 'Assam', type: 'State', wikiNames: ['Assam'] },
  { code: 'BR', name: 'Bihar', type: 'State', wikiNames: ['Bihar'] },
  { code: 'CH', name: 'Chandigarh', type: 'UT', wikiNames: ['Chandigarh'] },
  { code: 'CG', name: 'Chhattisgarh', type: 'State', wikiNames: ['Chhattisgarh'] },
  { code: 'DN', name: 'Dadra and Nagar Haveli and Daman and Diu', type: 'UT', wikiNames: ['Dadra and Nagar Haveli and Daman and Diu', 'Daman and Diu', 'Dadra and Nagar Haveli'] },
  { code: 'DL', name: 'Delhi', type: 'UT', wikiNames: ['Delhi'] },
  { code: 'GA', name: 'Goa', type: 'State', wikiNames: ['Goa'] },
  { code: 'GJ', name: 'Gujarat', type: 'State', wikiNames: ['Gujarat'] },
  { code: 'HR', name: 'Haryana', type: 'State', wikiNames: ['Haryana'] },
  { code: 'HP', name: 'Himachal Pradesh', type: 'State', wikiNames: ['Himachal Pradesh'] },
  { code: 'JK', name: 'Jammu and Kashmir', type: 'UT', wikiNames: ['Jammu and Kashmir'] },
  { code: 'JH', name: 'Jharkhand', type: 'State', wikiNames: ['Jharkhand'] },
  { code: 'KA', name: 'Karnataka', type: 'State', wikiNames: ['Karnataka'] },
  { code: 'KL', name: 'Kerala', type: 'State', wikiNames: ['Kerala'] },
  { code: 'LA', name: 'Ladakh', type: 'UT', wikiNames: ['Ladakh'] },
  { code: 'LD', name: 'Lakshadweep', type: 'UT', wikiNames: ['Lakshadweep'] },
  { code: 'MP', name: 'Madhya Pradesh', type: 'State', wikiNames: ['Madhya Pradesh'] },
  { code: 'MH', name: 'Maharashtra', type: 'State', wikiNames: ['Maharashtra'] },
  { code: 'MN', name: 'Manipur', type: 'State', wikiNames: ['Manipur'] },
  { code: 'ML', name: 'Meghalaya', type: 'State', wikiNames: ['Meghalaya'] },
  { code: 'MZ', name: 'Mizoram', type: 'State', wikiNames: ['Mizoram'] },
  { code: 'NL', name: 'Nagaland', type: 'State', wikiNames: ['Nagaland'] },
  { code: 'OD', name: 'Odisha', type: 'State', wikiNames: ['Odisha'] },
  { code: 'PY', name: 'Puducherry', type: 'UT', wikiNames: ['Puducherry'] },
  { code: 'PB', name: 'Punjab', type: 'State', wikiNames: ['Punjab, India', 'Punjab'] },
  { code: 'RJ', name: 'Rajasthan', type: 'State', wikiNames: ['Rajasthan'] },
  { code: 'SK', name: 'Sikkim', type: 'State', wikiNames: ['Sikkim'] },
  { code: 'TN', name: 'Tamil Nadu', type: 'State', wikiNames: ['Tamil Nadu'] },
  { code: 'TS', name: 'Telangana', type: 'State', wikiNames: ['Telangana'] },
  { code: 'TR', name: 'Tripura', type: 'State', wikiNames: ['Tripura'] },
  { code: 'UP', name: 'Uttar Pradesh', type: 'State', wikiNames: ['Uttar Pradesh'] },
  { code: 'UK', name: 'Uttarakhand', type: 'State', wikiNames: ['Uttarakhand'] },
  { code: 'WB', name: 'West Bengal', type: 'State', wikiNames: ['West Bengal'] },
];

const CATEGORY_TEMPLATES = [
  { tpl: (w) => `Category:Tourist attractions in ${w}`, cat: 'Heritage & Landmarks' },
  { tpl: (w) => `Category:World Heritage Sites in ${w}`, cat: 'UNESCO World Heritage' },
  { tpl: (w) => `Category:Forts in ${w}`, cat: 'Heritage & Forts' },
  { tpl: (w) => `Category:Palaces in ${w}`, cat: 'Heritage & Forts' },
  { tpl: (w) => `Category:Monuments and memorials in ${w}`, cat: 'Heritage & Forts' },
  { tpl: (w) => `Category:National parks of ${w}`, cat: 'Wildlife & Nature' },
  { tpl: (w) => `Category:Wildlife sanctuaries of ${w}`, cat: 'Wildlife & Nature' },
  { tpl: (w) => `Category:Hindu temples in ${w}`, cat: 'Spiritual & Temples' },
  { tpl: (w) => `Category:Beaches of ${w}`, cat: 'Beaches & Islands' },
  { tpl: (w) => `Category:Hill stations in ${w}`, cat: 'Hill Stations' },
  { tpl: (w) => `Category:Lakes of ${w}`, cat: 'Waterfalls & Lakes' },
  { tpl: (w) => `Category:Waterfalls of ${w}`, cat: 'Waterfalls & Lakes' },
  { tpl: (w) => `Category:Caves of ${w}`, cat: 'Caves & Geology' },
  { tpl: (w) => `Category:Museums in ${w}`, cat: 'Museums & Culture' },
];

const UA = 'TheLiveTimeAttractionsBot/2.0 (https://thelivetime.com)';

function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isJunkTitle(title, stateName) {
  const t = title.trim();
  if (/^(lists? of|tourism in|geography of|culture of|history of|economy of|outline of|architecture of|transport in)\b/i.test(t)) return true;
  if (/\b(district|division|tehsil|taluka|mandal|constituency|railway station|airport|highway|university|college|municipal corporation)\b/i.test(t)) return true;
  if (t.toLowerCase() === stateName.toLowerCase()) return true;
  return false;
}

async function fetchCategoryMembers(categoryTitle) {
  const params = new URLSearchParams({
    action: 'query',
    list: 'categorymembers',
    cmtitle: categoryTitle,
    cmtype: 'page',
    cmlimit: '25',
    format: 'json',
    origin: '*',
  });
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${params.toString()}`, {
    headers: { 'User-Agent': UA },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.query?.categorymembers || []).map((m) => m.title);
}

async function fetchPageSummary(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (data.type === 'disambiguation') return null;
  return data;
}

const allAttractions = [];
const summaryByState = {};

for (const region of INDIAN_REGIONS) {
  process.stdout.write(`Fetching ${region.name} (${region.code})... `);
  const candidateMap = new Map();

  for (const wikiName of region.wikiNames) {
    for (const { tpl, cat } of CATEGORY_TEMPLATES) {
      const members = await fetchCategoryMembers(tpl(wikiName));
      for (const title of members) {
        if (isJunkTitle(title, region.name)) continue;
        if (!candidateMap.has(title)) {
          candidateMap.set(title, cat);
        }
      }
      if (candidateMap.size >= 24) break;
    }
    if (candidateMap.size >= 24) break;
  }

  const items = [];
  const seenSlugs = new Set();

  for (const [title, cat] of candidateMap.entries()) {
    if (items.length >= 12) break;
    const sum = await fetchPageSummary(title);
    if (!sum?.title) continue;
    if (isJunkTitle(sum.title, region.name)) continue;

    const desc = sum.description || '';
    const extract = sum.extract || '';
    const isUnesco = cat === 'UNESCO World Heritage' || /unesco|world heritage/i.test(`${desc} ${extract}`);
    const primaryCategory = isUnesco ? 'UNESCO World Heritage' : cat;
    const tags = Array.from(new Set([primaryCategory, cat])).slice(0, 2);
    const slug = slugify(`${sum.title}-${region.name}`);
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    items.push({
      slug,
      name: sum.title,
      state_code: region.code,
      state_name: region.name,
      region_type: region.type,
      primary_category: primaryCategory,
      tags,
      short_summary: desc || extract.slice(0, 160),
      is_unesco: isUnesco,
      sitelinks: 0,
      latitude: sum.coordinates?.lat ?? null,
      longitude: sum.coordinates?.lon ?? null,
      image_url: sum.thumbnail?.source || null,
      wikipedia_url: sum.content_urls?.desktop?.page || null,
      wikidata_id: sum.wikibase_item || null,
    });
  }

  allAttractions.push(...items);
  summaryByState[region.code] = {
    state: region.name,
    type: region.type,
    count: items.length,
    top3: items.slice(0, 3).map((i) => i.name),
  };
  console.log(`${items.length} landmarks`);
  await new Promise((r) => setTimeout(r, 200));
}

const outPath = 'D:\\indian-state-attractions-seed.json';
fs.writeFileSync(
  outPath,
  JSON.stringify(
    {
      generated_at: new Date().toISOString(),
      source: 'en.wikipedia.org state categorymembers + REST summary',
      total_regions: INDIAN_REGIONS.length,
      total_attractions: allAttractions.length,
      summary: summaryByState,
      attractions: allAttractions,
    },
    null,
    2
  ),
  'utf8'
);

console.log(`\nSaved ${allAttractions.length} verified landmarks across ${INDIAN_REGIONS.length} regions -> ${outPath}`);