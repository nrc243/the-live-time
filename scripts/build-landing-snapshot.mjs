import fs from 'node:fs';
import path from 'node:path';

const backupDir = path.join('backups', '2026-12-20');
const readJson = (name) => {
  const p = path.join(backupDir, name);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : [];
};

const rawCards = readJson('credit_cards.json');
const rawArticles = readJson('articles.json');
const rawAircrafts = readJson('aviation_aircrafts.json');
const rawLounges = readJson('aviation_lounges.json');
const rawAttractions = readJson('attractions.json');
const rawOffers = readJson('offers.json');

const creditCards = rawCards
  .filter((c) => c.is_active !== false)
  .map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    issuerBank: c.issuer_bank ?? 'HDFC Bank',
    cardNetwork: c.card_network ?? 'Visa',
    cardCategory: c.card_category ?? 'Travel & Lifestyle',
    bestUsedFor: c.best_used_for ?? '',
    shortDescription: c.short_description ?? '',
    baseEarnLabel: c.base_earn_label ?? '',
    acceleratedEarnLabel: c.accelerated_earn_label ?? '',
    complimentaryBenefits: Array.isArray(c.complimentary_benefits)
      ? c.complimentary_benefits
      : [],
    annualFee: Number(c.annual_fee ?? 0),
    isLifetimeFree: Boolean(c.is_lifetime_free),
    isFeatured: Boolean(c.is_featured),
    isHeroFeatured: Boolean(c.is_hero_featured),
    heroBadge: c.hero_badge ?? null,
    sortOrder: Number(c.sort_order ?? 999),
    imageUrl: c.image_url ?? null,
    affiliateUrl: c.affiliate_url ?? null,
    officialUrl: c.official_url ?? null,
  }));

const articles = rawArticles
  .filter((a) => a.is_published !== false)
  .map((a) => ({
    id: a.id,
    slug: a.slug ?? '',
    title: a.title ?? '',
    summary: a.summary ?? '',
    category: a.category ?? 'AVIATION INSIGHTS',
    readTimeMinutes: Number(a.read_time_minutes ?? 5),
    coverImageUrl: a.cover_image_url ?? null,
  }));

const aircrafts = rawAircrafts.map((a) => ({
  id: a.id,
  manufacturer: a.manufacturer ?? '',
  modelName: a.model_name ?? '',
  rangeKm: a.range_km ?? null,
  typicalSeats: a.typical_seats ?? null,
  cabinHighlights: a.cabin_highlights ?? null,
}));

const lounges = rawLounges.map((l) => ({
  id: l.id,
  name: l.name ?? '',
  airportCode: l.airport_code ?? '',
  terminal: l.terminal ?? '',
}));

const attractions = rawAttractions.map((t) => ({
  id: t.id,
  name: t.name ?? '',
  slug: t.slug ?? '',
}));

const activeOfferCount = rawOffers.filter((o) => o.is_active !== false).length;

const outDir = path.join('src', 'data');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, 'landing-snapshot.json'),
  JSON.stringify(
    {
      creditCards,
      articles,
      aircrafts,
      lounges,
      attractions,
      activeOfferCount,
    },
    null,
    2
  ),
  'utf8'
);

console.log(
  `Wrote src/data/landing-snapshot.json (cards=${creditCards.length}, articles=${articles.length}, aircrafts=${aircrafts.length}, lounges=${lounges.length}, offers=${activeOfferCount})`
);
