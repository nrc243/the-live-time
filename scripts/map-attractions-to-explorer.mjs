import fs from 'node:fs';

const seedPath = 'D:\\indian-state-attractions-seed.json';
if (!fs.existsSync(seedPath)) {
  console.error(`Missing seed file: ${seedPath}. Run scripts/fetch-indian-state-attractions.mjs first.`);
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
const list = Array.isArray(raw) ? raw : (raw.attractions || []);
const now = new Date().toISOString();

const mapped = list.map((item, idx) => ({
  id: item.wikidata_id || `attr-${idx + 1}`,
  itemType: 'attraction',
  name: item.name,
  slug: item.slug,
  issuerBank: item.state_name,
  cardNetwork: item.is_unesco ? 'UNESCO Heritage' : item.region_type,
  cardCategory: item.primary_category || 'Heritage & Landmarks',
  bestUsedFor: item.short_summary || `Top landmark in ${item.state_name}`,
  useCases: ['Travel', item.state_name],
  complimentaryBenefits: item.is_unesco ? ['UNESCO Site'] : [],
  joiningFee: 0,
  annualFee: 0,
  annualFeeWithGst: 0,
  feeWaiverSpend: 0,
  feeWaiverLabel: 'N/A',
  isLifetimeFree: true,
  forexMarkup: 'N/A',
  feeOffsetSpend: 0,
  feeOffsetExplanation: '',
  rewardUnitName: 'Sitelinks',
  pointValueInr: 0,
  baseSpendUnit: 1,
  basePointsPerUnit: item.sitelinks || 0,
  baseEarnLabel: `${item.sitelinks || 0} Wikipedia editions`,
  acceleratedSpendUnit: 1,
  acceleratedPointsPerUnit: 0,
  acceleratedEarnLabel: '',
  fastTrackWays: [],
  keyFeatures: [
    `State / UT: ${item.state_name} (${item.state_code})`,
    item.latitude != null && item.longitude != null
      ? `Coordinates: ${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)}`
      : null,
  ].filter(Boolean),
  complimentaryDetails: [],
  redemptionOptions: [],
  transferPartners: [],
  exclusionsNotes: null,
  couponCode: null,
  rating: 4.5,
  imageUrl: item.image_url || null,
  officialUrl: item.wikipedia_url || null,
  affiliateUrl: null,
  clickCount: 0,
  isFeatured: Boolean(item.is_unesco),
  isActive: true,
  sortOrder: idx + 1,
  lastVerifiedAt: now,
  createdAt: now,
  updatedAt: now,
}));

fs.writeFileSync('D:\\indian-state-attractions-explorer.json', JSON.stringify(mapped, null, 2), 'utf8');
console.log(`Mapped ${mapped.length} attractions with couponCode=null -> D:\\indian-state-attractions-explorer.json`);
