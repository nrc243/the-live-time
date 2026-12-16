import fs from 'node:fs';
import path from 'node:path';

const envPath = path.resolve('.env.local');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq > 0) {
      const key = line.slice(0, eq).trim();
      const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const rawUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const sbUrl = rawUrl.replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
const sbKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  '';

if (!sbUrl || !sbKey) {
  console.error('Missing Supabase URL or API key in environment / .env.local');
  process.exit(1);
}

const cards = [
  {
    slug: 'eternal-sbi-card',
    name: 'Eternal SBI Card',
    issuer_bank: 'SBI Card',
    card_network: 'RuPay',
    card_category: 'Dining & Quick Commerce',
    joining_fee: 499,
    annual_fee: 499,
    annual_fee_with_gst: 589,
    fee_waiver_spend: 100000,
    fee_waiver_label: 'Annual fee waiver on eligible annual spend',
    is_lifetime_free: false,
    forex_markup: '3.50% + GST',
    reward_unit_name: 'Reward Points / Instant Discount',
    point_value_inr: 0.25,
    base_earn_label: 'Base rewards on eligible retail spends',
    accelerated_earn_label: 'Up to 10% instant discount / rewards on Eternal ecosystem',
    best_used_for: 'Zomato, Blinkit, District, and Bistro dining & quick-commerce orders',
    official_url: 'https://www.sbicard.com/',
    is_featured: true,
    is_active: true,
  },
  {
    slug: 'flipkart-sbi-credit-card',
    name: 'Flipkart SBI Credit Card',
    issuer_bank: 'SBI Card',
    card_network: 'Visa',
    card_category: 'Shopping & Cashback',
    joining_fee: 500,
    annual_fee: 500,
    annual_fee_with_gst: 590,
    fee_waiver_spend: 200000,
    fee_waiver_label: 'Annual fee waiver on meeting annual spend threshold',
    is_lifetime_free: false,
    forex_markup: '3.50% + GST',
    reward_unit_name: 'Cashback / Points',
    point_value_inr: 1,
    base_earn_label: 'Base earn on eligible spends',
    accelerated_earn_label: 'Up to 7.5% on Myntra, 5% on Flipkart & select partners',
    best_used_for: 'Flipkart, Myntra, and everyday online shopping',
    official_url: 'https://www.sbicard.com/',
    is_featured: true,
    is_active: true,
  },
  {
    slug: 'federal-paisabazaar-paisaback',
    name: 'Federal Bank Paisabazaar Paisaback Credit Card',
    issuer_bank: 'Federal Bank',
    card_network: 'Visa',
    card_category: 'Shopping & Cashback',
    joining_fee: 499,
    annual_fee: 499,
    annual_fee_with_gst: 589,
    fee_waiver_spend: 100000,
    fee_waiver_label: 'Annual fee waiver on eligible annual spend',
    is_lifetime_free: false,
    forex_markup: '3.50% + GST',
    reward_unit_name: 'CashPoints',
    point_value_inr: 0.25,
    base_earn_label: 'Base CashPoints on regular spends',
    accelerated_earn_label: 'Up to 7.5% CashPoints on grocery & quick-commerce',
    best_used_for: 'Blinkit, Swiggy Instamart, Zepto, BigBasket, and DMart',
    official_url: 'https://www.federal.bank.in/',
    is_featured: false,
    is_active: true,
  },
  {
    slug: 'pop-club-yes-bank-credit-card',
    name: 'YES BANK POP-CLUB Credit Card',
    issuer_bank: 'YES Bank',
    card_network: 'RuPay',
    card_category: 'UPI & Rewards',
    joining_fee: 0,
    annual_fee: 0,
    annual_fee_with_gst: 0,
    fee_waiver_spend: 0,
    fee_waiver_label: 'Lifetime Free (Limited-Time Offer; ₹399 + GST standard)',
    is_lifetime_free: true,
    forex_markup: '3.50% + GST',
    reward_unit_name: 'POPcoins',
    point_value_inr: 0.25,
    base_earn_label: '2 POPcoins / ₹100 offline; +5 extra / ₹100 on POP UPI',
    accelerated_earn_label: '10 POPcoins / ₹100 online + 1,500 milestone POPcoins at ₹1.5L spend',
    best_used_for: 'Lifetime-free RuPay UPI payments via POP app & online shopping',
    official_url: 'https://www.yes.bank.in/personal-banking/yes-individual/cards/credit-cards/pop-club-credit-card',
    is_featured: false,
    is_active: true,
  },
  {
    slug: 'suryoday-stable-money-rupay',
    name: 'Suryoday Stable Money RuPay Credit Card',
    issuer_bank: 'Suryoday Small Finance Bank',
    card_network: 'RuPay',
    card_category: 'UPI & Cashback',
    joining_fee: 0,
    annual_fee: 0,
    annual_fee_with_gst: 0,
    fee_waiver_spend: 0,
    fee_waiver_label: 'Lifetime Free (FD-backed)',
    is_lifetime_free: true,
    forex_markup: '3.50% + GST',
    reward_unit_name: 'Cashback / Points',
    point_value_inr: 1,
    base_earn_label: 'Base rewards on eligible spends',
    accelerated_earn_label: 'Cashback / rewards on UPI & merchant spends',
    best_used_for: 'FD-backed credit building and UPI merchant payments',
    official_url: 'https://www.suryodaybank.com/',
    is_featured: false,
    is_active: true,
  },
  {
    slug: 'niyo-global-secured-credit-card',
    name: 'Niyo Global Secured Credit Card',
    issuer_bank: 'SBM Bank India',
    card_network: 'Visa',
    card_category: 'Travel & Miles',
    joining_fee: 0,
    annual_fee: 0,
    annual_fee_with_gst: 0,
    fee_waiver_spend: 0,
    fee_waiver_label: 'Lifetime Free (FD-backed)',
    is_lifetime_free: true,
    forex_markup: '0% + GST',
    reward_unit_name: 'Niyo Coins',
    point_value_inr: 0.25,
    base_earn_label: 'Zero forex markup on international transactions',
    accelerated_earn_label: 'Zero forex markup on international transactions',
    best_used_for: 'International travel spends and forex savings',
    official_url: 'https://goniyo.com/',
    is_featured: false,
    is_active: true,
  },
  {
    slug: 'boi-rupay-select-credit-card',
    name: 'BOI RuPay Select Credit Card',
    issuer_bank: 'Bank of India',
    card_network: 'RuPay',
    card_category: 'Travel & Miles',
    joining_fee: 500,
    annual_fee: 500,
    annual_fee_with_gst: 590,
    fee_waiver_spend: 100000,
    fee_waiver_label: 'Annual fee waiver on qualifying spend',
    is_lifetime_free: false,
    forex_markup: '3.50% + GST',
    reward_unit_name: 'Reward Points',
    point_value_inr: 0.25,
    base_earn_label: 'Base points on retail spends',
    accelerated_earn_label: 'Reward points on retail, travel, and lifestyle spends',
    best_used_for: 'Bank of India customers seeking RuPay Select lifestyle & travel perks',
    official_url: 'https://bankofindia.co.in/',
    is_featured: false,
    is_active: true,
  },
  {
    slug: 'boi-celestia-credit-card',
    name: 'BOI Celestia Credit Card',
    issuer_bank: 'Bank of India',
    card_network: 'Visa',
    card_category: 'Travel & Miles',
    joining_fee: 1499,
    annual_fee: 1499,
    annual_fee_with_gst: 1769,
    fee_waiver_spend: 200000,
    fee_waiver_label: 'Annual fee waiver on meeting annual spend threshold',
    is_lifetime_free: false,
    forex_markup: '3.50% + GST',
    reward_unit_name: 'Reward Points',
    point_value_inr: 0.25,
    base_earn_label: 'Base points on eligible spends',
    accelerated_earn_label: 'Accelerated points on dining, travel, and international spends',
    best_used_for: 'Mid-to-upper tier Bank of India travel & dining rewards',
    official_url: 'https://bankofindia.co.in/',
    is_featured: false,
    is_active: true,
  },
  {
    slug: 'pnb-luxura-credit-card',
    name: 'PNB Luxura Credit Card',
    issuer_bank: 'Punjab National Bank (PNB)',
    card_network: 'RuPay',
    card_category: 'Travel & Miles',
    joining_fee: 2999,
    annual_fee: 2999,
    annual_fee_with_gst: 3539,
    fee_waiver_spend: 300000,
    fee_waiver_label: 'Annual fee waiver on annual spend milestone',
    is_lifetime_free: false,
    forex_markup: '3.50% + GST',
    reward_unit_name: 'Reward Points',
    point_value_inr: 0.25,
    base_earn_label: 'Base points on eligible spends',
    accelerated_earn_label: 'Premium RuPay Ikka points on travel, dining & luxury',
    best_used_for: 'PNB premium RuPay Ikka travel & lounge benefits',
    official_url: 'https://www.pnbindia.in/',
    is_featured: false,
    is_active: true,
  },
  {
    slug: 'union-bank-nexteria-credit-card',
    name: 'Union Bank Nexteria Credit Card',
    issuer_bank: 'Union Bank of India',
    card_network: 'RuPay',
    card_category: 'Travel & Miles',
    joining_fee: 2999,
    annual_fee: 2999,
    annual_fee_with_gst: 3539,
    fee_waiver_spend: 300000,
    fee_waiver_label: 'Annual fee waiver on annual spend milestone',
    is_lifetime_free: false,
    forex_markup: '3.50% + GST',
    reward_unit_name: 'Reward Points',
    point_value_inr: 0.25,
    base_earn_label: 'Base points on eligible spends',
    accelerated_earn_label: 'Premium RuPay Ikka rewards on travel & lifestyle',
    best_used_for: 'Union Bank premium RuPay Ikka lifestyle & travel perks',
    official_url: 'https://www.unionbankofindia.co.in/',
    is_featured: false,
    is_active: true,
  },
  {
    slug: 'sbi-card-miles',
    name: 'SBI Card MILES',
    issuer_bank: 'SBI Card',
    card_network: 'Visa',
    card_category: 'Travel & Miles',
    joining_fee: 1499,
    annual_fee: 1499,
    annual_fee_with_gst: 1769,
    fee_waiver_spend: 0,
    fee_waiver_label: 'Spend-based waiver per card terms',
    is_lifetime_free: false,
    forex_markup: '3.50% + GST',
    reward_unit_name: 'Travel Credits',
    point_value_inr: 0.5,
    base_earn_label: 'Travel Credits on eligible spends',
    accelerated_earn_label: 'Travel Credits redeemable across airline & hotel partners',
    best_used_for: 'Entry-tier airline and hotel transfer miles with SBI Card',
    official_url: 'https://www.sbicard.com/',
    is_featured: false,
    is_active: true,
  },
  {
    slug: 'kotak-indigo-6e-rewards',
    name: 'Kotak IndiGo Ka-ching 6E Rewards Credit Card',
    issuer_bank: 'Kotak Mahindra Bank',
    card_network: 'RuPay',
    card_category: 'Travel & Miles',
    joining_fee: 700,
    annual_fee: 700,
    annual_fee_with_gst: 826,
    fee_waiver_spend: 100000,
    fee_waiver_label: 'Spend-based waiver per Kotak IndiGo terms',
    is_lifetime_free: false,
    forex_markup: '3.50% + GST',
    reward_unit_name: '6E Rewards',
    point_value_inr: 0.25,
    base_earn_label: '6E Rewards on eligible spends',
    accelerated_earn_label: '6E Rewards on IndiGo flights, dining & grocery',
    best_used_for: 'IndiGo flyers and everyday Kotak RuPay spends',
    official_url: 'https://www.kotak.com/',
    is_featured: false,
    is_active: true,
  },
];

const normalizedCards = cards.map((c) => ({
  ...c,
  fee_offset_spend: c.fee_offset_spend ?? c.fee_waiver_spend ?? 0,
  fee_offset_explanation:
    c.fee_offset_explanation ??
    (c.is_lifetime_free
      ? 'Lifetime free card; no annual fee to offset.'
      : c.fee_waiver_label || 'Subject to issuer spend waiver terms.'),
  base_spend_unit: c.base_spend_unit ?? 150,
  base_points_per_unit: c.base_points_per_unit ?? 1,
  accelerated_spend_unit: c.accelerated_spend_unit ?? 150,
  accelerated_points_per_unit: c.accelerated_points_per_unit ?? 4,
}));

const res = await fetch(`${sbUrl}/rest/v1/credit_cards?on_conflict=slug`, {
  method: 'POST',
  headers: {
    apikey: sbKey,
    Authorization: `Bearer ${sbKey}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates,return=representation',
  },
  body: JSON.stringify(normalizedCards),
});

if (!res.ok) {
  const errText = await res.text();
  console.error(`Supabase upsert failed (${res.status}):`, errText);
  process.exit(1);
}

const saved = await res.json();
console.log(`Upserted ${saved.length} credit cards into public.credit_cards.`);
for (const row of saved) {
  console.log(`- [${row.slug}] ${row.name} (${row.issuer_bank})`);
}