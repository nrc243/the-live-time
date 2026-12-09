import fs from 'node:fs';
import path from 'node:path';

const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      let v = trimmed.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const supabaseUrl = (
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  ''
)
  .replace(/\/+$/, '')
  .replace(/\/rest\/v1$/i, '');

const apiKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  '';

if (!supabaseUrl || !apiKey) {
  console.log('Skipping DB merge: Supabase env vars not found in shell.');
  process.exit(0);
}

const headers = {
  apikey: apiKey,
  Authorization: `Bearer ${apiKey}`,
  'Content-Type': 'application/json',
};

function toSlug(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function parseFeeNumber(val) {
  if (typeof val === 'number') return val;
  const m = String(val || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : 0;
}

const avRes = await fetch(`${supabaseUrl}/rest/v1/aviation_credit_cards?select=*`, { headers });
if (!avRes.ok) {
  console.log('aviation_credit_cards table not queried:', avRes.status);
  process.exit(0);
}
const avCards = await avRes.json();
if (!Array.isArray(avCards) || avCards.length === 0) {
  console.log('No aviation_credit_cards rows found.');
  process.exit(0);
}

const ccRes = await fetch(`${supabaseUrl}/rest/v1/credit_cards?select=slug,name`, { headers });
const existingCards = ccRes.ok ? await ccRes.json() : [];
const existingSlugs = new Set(existingCards.map((c) => c.slug));
const existingNames = new Set(existingCards.map((c) => String(c.name || '').toLowerCase().trim()));

const nowIso = new Date().toISOString();
const toInsert = [];

for (const ac of avCards) {
  const cardName = String(ac.card_name || ac.name || '').trim();
  if (!cardName) continue;
  const slug = toSlug(ac.slug || cardName);
  if (existingSlugs.has(slug) || existingNames.has(cardName.toLowerCase())) continue;

  const annualFee = parseFeeNumber(ac.annual_fee);
  const isLtf = /lifetime\s*free/i.test(String(ac.annual_fee || '')) || annualFee === 0;
  const annualFeeWithGst = isLtf ? 0 : Math.round(annualFee * 1.18);
  const waiverMatch = String(ac.fee_waiver || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  const feeWaiverSpend = waiverMatch ? Number(waiverMatch[1]) : 0;

  toInsert.push({
    name: cardName,
    slug,
    issuer_bank: String(ac.issuer_bank || 'Partner Bank').trim(),
    card_network: String(ac.card_network || 'Visa').trim(),
    card_category: 'Travel & Miles',
    best_used_for: ac.airline_partner
      ? `Airline & travel rewards with ${ac.airline_partner}`
      : 'Flight miles, lounge access & low forex travel',
    use_cases: ['Travel & Miles', 'Airport Lounge', 'Airline Partners'],
    complimentary_benefits: ['Airport Lounge', 'Insurance'],
    joining_fee: annualFee,
    annual_fee: annualFee,
    annual_fee_with_gst: annualFeeWithGst,
    fee_waiver_spend: feeWaiverSpend,
    fee_waiver_label: ac.fee_waiver || (isLtf ? 'Lifetime Free' : 'Spend-based waiver per bank T&Cs'),
    is_lifetime_free: isLtf,
    forex_markup: String(ac.forex_markup || '3.5% + GST').trim(),
    fee_offset_spend: isLtf ? 0 : Math.round(annualFeeWithGst / 0.01),
    fee_offset_explanation: isLtf
      ? 'Lifetime Free (₹0 annual fee); break-even spend is ₹0.'
      : `Waiver threshold: ${ac.fee_waiver || 'per issuer terms'}; ~1% reward return offsets ₹${annualFeeWithGst.toLocaleString('en-IN')} incl. GST.`,
    reward_unit_name: 'Air Miles / Points',
    point_value_inr: 0.5,
    base_spend_unit: 100,
    base_points_per_unit: 2,
    base_earn_label: ac.reward_rate || '2 pts per ₹100',
    accelerated_spend_unit: 100,
    accelerated_points_per_unit: 6,
    accelerated_earn_label: ac.reward_rate || 'Up to 6 pts per ₹100 on travel',
    fast_track_ways: Array.isArray(ac.highlights) && ac.highlights.length > 0
      ? ac.highlights.map(String)
      : ['Airline mile transfers & lounge benefits'],
    key_features: Array.isArray(ac.highlights) && ac.highlights.length > 0
      ? ac.highlights.map(String)
      : [ac.lounge_benefit || 'Airport lounge access'].filter(Boolean),
    complimentary_details: ac.lounge_benefit
      ? [{ type: 'Airport Lounge', title: 'Lounge Access', details: String(ac.lounge_benefit) }]
      : [],
    redemption_options: [],
    transfer_partners: ac.airline_partner
      ? [{ program: String(ac.airline_partner), type: 'Airline Loyalty', ratio: 'Per program terms', notes: ac.reward_rate || '' }]
      : [],
    exclusions_notes: null,
    rating: ac.is_featured ? 4.8 : 4.5,
    image_url: null,
    official_url: ac.apply_url || null,
    affiliate_url: ac.apply_url || null,
    is_featured: Boolean(ac.is_featured),
    is_active: true,
    sort_order: 200,
    last_verified_at: nowIso,
    created_at: nowIso,
    updated_at: nowIso,
  });
}

if (toInsert.length === 0) {
  console.log('All aviation_credit_cards entries are already present in credit_cards.');
  process.exit(0);
}

const insRes = await fetch(`${supabaseUrl}/rest/v1/credit_cards?on_conflict=slug`, {
  method: 'POST',
  headers: {
    ...headers,
    Prefer: 'resolution=merge-duplicates,return=representation',
  },
  body: JSON.stringify(toInsert),
});

if (!insRes.ok) {
  console.error('Failed to merge airline cards into credit_cards:', await insRes.text());
  process.exit(1);
}

const inserted = await insRes.json();
console.log(`Merged ${Array.isArray(inserted) ? inserted.length : toInsert.length} missing airline cards into credit_cards.`);