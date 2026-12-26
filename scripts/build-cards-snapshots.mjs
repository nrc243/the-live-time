import fs from 'node:fs';
import path from 'node:path';

const backupPath = path.join('backups', '2026-12-20', 'credit_cards.json');
const raw = JSON.parse(fs.readFileSync(backupPath, 'utf8'));

const activeCards = raw
  .filter((c) => c.is_active !== false && c.slug)
  .sort(
    (a, b) =>
      Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)) ||
      Number(a.sort_order ?? 999) - Number(b.sort_order ?? 999) ||
      String(a.name ?? '').localeCompare(String(b.name ?? ''))
  );

const listCards = activeCards.map((c) => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  issuer_bank: c.issuer_bank,
  card_network: c.card_network,
  card_category: c.card_category,
  best_used_for: c.best_used_for,
  short_description: c.short_description,
  use_cases: c.use_cases,
  complimentary_benefits: c.complimentary_benefits,
  joining_fee: c.joining_fee,
  annual_fee: c.annual_fee,
  annual_fee_with_gst: c.annual_fee_with_gst,
  fee_waiver_spend: c.fee_waiver_spend,
  fee_waiver_label: c.fee_waiver_label,
  is_lifetime_free: c.is_lifetime_free,
  forex_markup: c.forex_markup,
  reward_unit_name: c.reward_unit_name,
  point_value_inr: c.point_value_inr,
  base_spend_unit: c.base_spend_unit,
  base_points_per_unit: c.base_points_per_unit,
  base_earn_label: c.base_earn_label,
  accelerated_spend_unit: c.accelerated_spend_unit,
  accelerated_points_per_unit: c.accelerated_points_per_unit,
  accelerated_earn_label: c.accelerated_earn_label,
  rating: c.rating,
  image_url: c.image_url,
  official_url: c.official_url,
  affiliate_url: c.affiliate_url,
  is_featured: c.is_featured,
  is_hero_featured: c.is_hero_featured,
  hero_badge: c.hero_badge,
  is_active: true,
  sort_order: c.sort_order,
  last_verified_at: c.last_verified_at,
  created_at: c.created_at,
  updated_at: c.updated_at,
}));

const outDir = path.join('src', 'data');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, 'credit-cards-list.json'),
  JSON.stringify(listCards),
  'utf8'
);
fs.writeFileSync(
  path.join(outDir, 'credit-cards-full.json'),
  JSON.stringify(activeCards),
  'utf8'
);

console.log(
  `Generated credit-cards-list.json (${listCards.length} cards) and credit-cards-full.json (${activeCards.length} cards)`
);
