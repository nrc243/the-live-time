import fs from 'node:fs';
import path from 'node:path';

// Load .env.local if present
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
  console.error('Missing SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL or Supabase key in environment.');
  process.exit(1);
}

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Raw card specs:
 * [name, issuerBank, cardNetwork, cardCategory, joiningFee, annualFee, feeWaiverSpend, feeWaiverLabel, isLifetimeFree, forexMarkup, pointValueInr, baseSpendUnit, basePointsPerUnit, accSpendUnit, accPointsPerUnit, rating, bestUsedFor, fastTrack, offsetNote]
 */
const RAW_50_CARDS = [
  // --- 24 RUPAY CARDS ---
  ['HDFC Bank UPI RuPay Credit Card', 'HDFC Bank', 'RuPay', 'UPI & Everyday', 99, 99, 25000, 'Waived on ₹25,000 annual spend', false, '3.5% + GST', 0.25, 100, 4, 100, 12, 4.4, 'Merchant UPI QR payments, groceries & PayZapp bill spends', ['Spend ₹25,000/yr on UPI/retail for annual fee waiver', '3% CashPoints on groceries, supermarkets & PayZapp'], 'Waived at ₹25k spend; at ~1% effective return, ~₹11,682 spend covers ₹117 incl. GST.'],
  ['HDFC Bank UPI RuPay Biz Credit Card', 'HDFC Bank', 'RuPay', 'Business & Tax', 99, 99, 25000, 'Waived on ₹25,000 annual spend', false, '3.5% + GST', 0.25, 100, 4, 100, 12, 4.3, 'Small business UPI QR collections, GST & utility payments', ['₹25,000 annual spend waives renewal fee', 'Accelerated CashPoints on business & utility spends'], 'Waived at ₹25k spend; ~₹11,682 spend covers the ₹117 fee incl. GST.'],
  ['HDFC MoneyBack+ RuPay Credit Card', 'HDFC Bank', 'RuPay', 'Cashback & Shopping', 500, 500, 50000, 'Waived on ₹50,000 annual spend', false, '3.5% + GST', 0.25, 150, 2, 150, 10, 4.3, 'Amazon, Flipkart, Swiggy & BigBasket online orders plus RuPay UPI', ['Spend ₹50,000/yr to waive ₹500 renewal fee', '5X CashPoints on partner online brands'], 'Waived at ₹50k spend; partner brand 5X earns offset ₹590 incl. GST at ~₹35,400 spend.'],
  ['HDFC Tata Neu Plus RuPay Credit Card', 'HDFC Bank', 'RuPay', 'UPI & Everyday', 499, 499, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 1.0, 100, 2, 100, 5, 4.4, 'Tata Neu app grocery/pharmacy/electronics & RuPay UPI payments', ['Spend ₹1,00,000 in a card year for fee waiver', 'Up to 2% NeuCoins on Tata Neu & eligible UPI'], 'Waived at ₹1L spend; ~₹58,882 spend at 1% base return offsets ₹589 incl. GST.'],
  ['ICICI Bank HPCL Super Saver RuPay Credit Card', 'ICICI Bank', 'RuPay', 'Fuel & Commute', 500, 500, 150000, 'Waived on ₹1,50,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 8, 4.4, 'HPCL fuel pumps, groceries, utilities & departmental stores', ['Spend ₹1,50,000/yr to waive ₹500 renewal fee', 'Fuel surcharge waiver & bonus points on utilities/groceries'], 'Waived at ₹1.5L spend; fuel/utility rewards offset ₹590 incl. GST around ~₹42,000 spend.'],
  ['ICICI Bank Coral RuPay Credit Card', 'ICICI Bank', 'RuPay', 'Lifestyle & Lounge', 500, 500, 150000, 'Waived on ₹1,50,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 4, 4.2, 'Domestic airport/railway lounge access, dining & RuPay UPI spends', ['Spend ₹1,50,000 in a year for renewal fee waiver', 'Movie ticket discounts & domestic lounge visits'], 'Waived at ₹1.5L spend; ~₹75,000 blended spend/perks offsets ₹590 incl. GST.'],
  ['ICICI Bank Rubyx RuPay Credit Card', 'ICICI Bank', 'RuPay', 'Lifestyle & Lounge', 3000, 2000, 300000, 'Waived on ₹3,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 4, 4.3, 'Domestic lounge access, golf/entertainment offers & RuPay UPI', ['Spend ₹3,00,000 in an anniversary year for fee waiver', '2X reward points on international spends'], 'Waived at ₹3L spend; ~₹1,65,000 spend & perks offset ₹2,360 incl. GST.'],
  ['SBI SimplyCLICK RuPay Credit Card', 'SBI Card', 'RuPay', 'Cashback & Shopping', 499, 499, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 1, 100, 10, 4.4, 'Online shopping on Amazon, Swiggy, Cleartrip & RuPay UPI checkout', ['Spend ₹1,00,000/yr to waive ₹499 renewal fee', '10X rewards on select online partners + e-voucher milestone'], 'Waived at ₹1L spend; online 10X/5X rewards offset ₹589 incl. GST around ~₹32,000 spend.'],
  ['SBI IRCTC RuPay Credit Card', 'SBI Card', 'RuPay', 'Travel & Miles', 500, 500, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 1.0, 125, 1, 125, 5, 4.3, 'IRCTC train bookings, rail lounge access & everyday RuPay UPI', ['Spend ₹1,00,000/yr for annual fee waiver', 'Value-back on IRCTC 1AC/2AC/3AC bookings'], 'Waived at ₹1L spend; IRCTC bookings & ₹1L waiver threshold offset ₹590 incl. GST.'],
  ['SBI BPCL RuPay Credit Card', 'SBI Card', 'RuPay', 'Fuel & Commute', 499, 499, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 1, 100, 13, 4.3, 'BPCL petrol pumps, fuel surcharge waiver & RuPay UPI spends', ['Spend ₹1,00,000/yr to waive ₹499 renewal fee', 'Accelerated fuel points at BPCL stations'], 'Waived at ₹1L spend; fuel rewards & surcharge waiver offset ₹589 incl. GST.'],
  ['Axis Bank super.money RuPay Credit Card', 'Axis Bank', 'RuPay', 'UPI & Everyday', 0, 0, 0, 'Lifetime Free', true, '3.5% + GST', 1.0, 100, 1, 100, 3, 4.5, 'Scan & Pay UPI cashback via super.money app with zero annual fee', ['Lifetime Free — no annual spend waiver needed', 'Up to 3% cashback on eligible UPI scan & pay (capped)'], 'Lifetime Free (₹0 fee); break-even spend is ₹0.'],
  ['Axis Bank My Zone RuPay Credit Card', 'Axis Bank', 'RuPay', 'Lifestyle & Lounge', 500, 500, 200000, 'Waived on ₹2,00,000 annual spend', false, '3.5% + GST', 0.2, 200, 1, 200, 4, 4.3, 'Movie offers, dining discounts, OTT perks & RuPay UPI transactions', ['Spend ₹2,00,000/yr for annual fee waiver', 'Dining & entertainment offers'], 'Waived at ₹2L spend; movie/dining perks offset ₹590 incl. GST quickly.'],
  ['Axis Bank LIC Platinum RuPay Credit Card', 'Axis Bank', 'RuPay', 'Insurance & Bills', 0, 0, 0, 'Lifetime Free', true, '3.5% + GST', 0.2, 125, 2, 125, 2, 4.1, 'Lifetime-free RuPay card for LIC premiums, utility bills & UPI', ['Lifetime Free — zero fee waiver requirement', '2X points on LIC premium payments'], 'Lifetime Free (₹0 fee); break-even spend is ₹0.'],
  ['Kotak 811 RuPay Credit Card', 'Kotak Mahindra Bank', 'RuPay', 'UPI & Everyday', 0, 0, 0, 'Lifetime Free', true, '3.5% + GST', 0.5, 100, 2, 100, 2, 4.2, 'Beginner-friendly lifetime-free UPI RuPay card for online & QR spends', ['Lifetime Free — no spend threshold required', 'Cashback on online & UPI spends'], 'Lifetime Free (₹0 fee); break-even spend is ₹0.'],
  ['Kotak Myntra RuPay Credit Card', 'Kotak Mahindra Bank', 'RuPay', 'Cashback & Shopping', 500, 500, 200000, 'Waived on ₹2,00,000 annual spend', false, '3.5% + GST', 1.0, 100, 1.25, 100, 5, 4.3, 'Myntra fashion shopping, dining & RuPay UPI payments', ['Spend ₹2,00,000/yr to waive ₹500 renewal fee', 'Myntra instant discounts & rewards'], 'Waived at ₹2L spend; ~₹47,200 online/Myntra spend offsets ₹590 incl. GST.'],
  ['IDFC FIRST Quantum+ RuPay Credit Card', 'IDFC FIRST Bank', 'RuPay', 'UPI & Everyday', 499, 499, 150000, 'Waived on ₹1,50,000 annual spend', false, '0% Forex', 0.25, 100, 4, 100, 8, 4.4, 'Zero-forex travel + RuPay UPI/online rewards with low fee waiver', ['Spend ₹1,50,000/yr for annual fee waiver', 'Zero forex markup & reward points on UPI/online'], 'Waived at ₹1.5L spend; ~₹59,000 spend offsets ₹589 incl. GST.'],
  ['IndusInd Bank Platinum RuPay Credit Card', 'IndusInd Bank', 'RuPay', 'UPI & Everyday', 0, 0, 0, 'Lifetime Free', true, '3.5% + GST', 0.35, 100, 2, 100, 2, 4.2, 'Lifetime-free UPI card earning 2 points per ₹100 on UPI spends', ['Lifetime Free — no annual fee or waiver condition', '2 reward points per ₹100 on UPI transactions'], 'Lifetime Free (₹0 fee); break-even spend is ₹0.'],
  ['IndusInd Bank Nexxt RuPay Credit Card', 'IndusInd Bank', 'RuPay', 'Lifestyle & Lounge', 499, 499, 75000, 'Waived on ₹75,000 annual spend', false, '3.5% + GST', 0.35, 100, 1.5, 100, 3, 4.2, 'Selectable reward modes & low ₹75,000 spend waiver on RuPay', ['Spend ₹75,000/yr to waive ₹499 annual fee', 'Flexible reward mode selection'], 'Low ₹75k fee waiver threshold; ~₹1,12,000 base spend offsets ₹589 incl. GST.'],
  ['AU Spont RuPay Credit Card', 'AU Small Finance Bank', 'RuPay', 'UPI & Everyday', 299, 299, 50000, 'Waived on ₹50,000 annual spend', false, '3.5% + GST', 0.25, 100, 4, 100, 8, 4.3, 'Everyday UPI QR payments, railway lounge & low ₹50k fee waiver', ['Spend ₹50,000/yr to waive ₹299 annual fee', 'Rewards on UPI & railway lounge access'], 'Waived at ₹50k spend; ~₹35,300 spend offsets ₹353 incl. GST.'],
  ['BOBCARD Premier RuPay Credit Card', 'BOBCARD', 'RuPay', 'Travel & Miles', 999, 999, 150000, 'Waived on ₹1,50,000 annual spend', false, '0% Forex', 0.25, 100, 2, 100, 10, 4.4, 'Zero-forex international spend, travel/dining rewards & RuPay UPI', ['Spend ₹1,50,000/yr to waive ₹999 annual fee', 'Zero forex markup & accelerated travel/dining points'], 'Waived at ₹1.5L spend; ~₹1,18,000 travel/dining spend offsets ₹1,179 incl. GST.'],
  ['BOBCARD Eterna RuPay Credit Card', 'BOBCARD', 'RuPay', 'Super-Premium', 2500, 2500, 250000, 'Waived on ₹2,50,000 annual spend', false, '2.0% + GST', 0.25, 100, 3, 100, 15, 4.5, 'Premium lounge access, golf & high-value rewards on ₹2.5L waiver', ['Spend ₹2,50,000/yr to waive ₹2,500 renewal fee', 'Airport lounge & travel/lifestyle rewards'], 'Waived at ₹2.5L spend; ~₹1,96,000 spend offsets ₹2,950 incl. GST.'],
  ['YES BANK PaisaSave RuPay Credit Card', 'YES BANK', 'RuPay', 'Cashback & Shopping', 0, 0, 0, 'Lifetime Free', true, '3.5% + GST', 1.0, 200, 2, 200, 12, 4.4, 'Dining, travel & UPI cashback with lifetime-free RuPay structure', ['Lifetime Free — no annual spend waiver needed', 'Cashback on dining, travel & UPI spends'], 'Lifetime Free (₹0 fee); break-even spend is ₹0.'],
  ['Canara Bank RuPay Select Credit Card', 'Canara Bank', 'RuPay', 'Lifestyle & Lounge', 500, 500, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 4, 4.1, 'Public-sector RuPay Select card with ₹1L fee waiver & UPI support', ['Spend ₹1,00,000/yr to waive ₹500 annual fee', 'RuPay Select domestic perks & UPI'], 'Waived at ₹1L spend; ~₹1,18,000 spend offsets ₹590 incl. GST.'],
  ['PNB RuPay Select Credit Card', 'Punjab National Bank', 'RuPay', 'Lifestyle & Lounge', 500, 500, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 4, 4.1, 'PNB RuPay Select card with ₹1L spend waiver & lounge/UPI access', ['Spend ₹1,00,000/yr to waive ₹500 annual fee', 'RuPay Select benefits & UPI payments'], 'Waived at ₹1L spend; ~₹1,18,000 spend offsets ₹590 incl. GST.'],

  // --- 26 ADDITIONAL CARDS (VISA / MASTERCARD / AMEX / DINERS) ---
  ['HDFC Bank Freedom Credit Card', 'HDFC Bank', 'Visa', 'Cashback & Shopping', 500, 500, 50000, 'Waived on ₹50,000 annual spend', false, '3.5% + GST', 0.15, 150, 1, 150, 10, 4.0, 'Entry-level everyday spends & 5X CashPoints on select partners', ['Spend ₹50,000/yr for annual fee waiver', '5X points on select partner categories'], 'Waived at ₹50k spend; ~₹59,000 partner spend offsets ₹590 incl. GST.'],
  ['HDFC Bank Marriott Bonvoy Credit Card', 'HDFC Bank', 'Diners Club', 'Travel & Miles', 3000, 3000, 600000, 'Waived on ₹6,00,000 annual spend', false, '3.5% + GST', 0.5, 150, 4, 150, 8, 4.6, 'Marriott hotel stays, free night award & airline mile transfers', ['Spend ₹6,00,000/yr to waive ₹3,000 annual fee', 'Free night award & Marriott Bonvoy points'], 'Waived at ₹6L spend; free night/points offset ₹3,540 incl. GST.'],
  ['ICICI Bank MakeMyTrip Signature Credit Card', 'ICICI Bank', 'Visa', 'Travel & Miles', 2500, 2500, 300000, 'Waived on ₹3,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 6, 4.3, 'Flights, hotels & holiday packages on MakeMyTrip plus lounge access', ['Spend ₹3,00,000/yr to waive ₹2,500 renewal fee', 'MyCash & travel vouchers on MakeMyTrip'], 'Waived at ₹3L spend; travel vouchers/MyCash offset ₹2,950 incl. GST.'],
  ['ICICI Bank Coral Visa Credit Card', 'ICICI Bank', 'Visa', 'Lifestyle & Lounge', 500, 500, 150000, 'Waived on ₹1,50,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 4, 4.2, 'Domestic airport/railway lounge access & INOX/BookMyShow offers', ['Spend ₹1,50,000/yr for annual fee waiver', 'Movie & domestic lounge benefits'], 'Waived at ₹1.5L spend; ~₹75,000 spend/perks offset ₹590 incl. GST.'],
  ['SBI SimplySAVE Credit Card', 'SBI Card', 'Visa', 'UPI & Everyday', 499, 499, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 1, 100, 10, 4.3, 'Grocery, dining, department stores & utility bill payments', ['Spend ₹1,00,000/yr to waive ₹499 renewal fee', '10X points on dining, groceries & departmental stores'], 'Waived at ₹1L spend; ~₹23,600 10X category spend offsets ₹589 incl. GST.'],
  ['SBI Prime Credit Card', 'SBI Card', 'Mastercard', 'Lifestyle & Lounge', 2999, 2999, 300000, 'Waived on ₹3,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 10, 4.4, 'Milestone e-vouchers, domestic/international lounge & dining rewards', ['Spend ₹3,00,000/yr to waive ₹2,999 renewal fee', 'Milestone vouchers on ₹50k/₹1L quarterly/annual spends'], 'Waived at ₹3L spend; milestone vouchers offset ₹3,539 incl. GST.'],
  ['Axis Bank Neo Credit Card', 'Axis Bank', 'Visa', 'Cashback & Shopping', 250, 250, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 0.2, 200, 1, 200, 4, 4.1, 'Blinkit, Zomato & utility discounts with low ₹250 annual fee', ['Spend ₹1,00,000/yr to waive ₹250 renewal fee', 'Quick-commerce & utility discounts'], 'Waived at ₹1L spend; ~₹14,750 recurring quick-commerce/bill spend offsets ₹295 incl. GST.'],
  ['Axis Bank Privilege Credit Card', 'Axis Bank', 'Mastercard', 'Lifestyle & Lounge', 1500, 1500, 250000, 'Waived on ₹2,50,000 annual spend', false, '3.5% + GST', 0.2, 200, 2, 200, 6, 4.3, 'Domestic lounge visits, dining privileges & travel milestone points', ['Spend ₹2,50,000/yr to waive ₹1,500 renewal fee', 'EDGE points on travel & dining'], 'Waived at ₹2.5L spend; ~₹1,77,000 spend offsets ₹1,770 incl. GST.'],
  ['Axis Bank Flipkart Credit Card', 'Axis Bank', 'Visa', 'Cashback & Shopping', 500, 500, 200000, 'Waived on ₹2,00,000 annual spend', false, '3.5% + GST', 1.0, 100, 1, 100, 5, 4.5, 'Flipkart, Myntra, Cleartrip & preferred partner cashback', ['Spend ₹2,00,000/yr to waive ₹500 renewal fee', 'Cashback on Flipkart & partner merchants'], 'Waived at ₹2L spend; ~₹59,000 base or ~₹11,800 5% cashback spend offsets ₹590 incl. GST.'],
  ['Kotak League Platinum Credit Card', 'Kotak Mahindra Bank', 'Visa', 'Cashback & Shopping', 499, 499, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 4, 4.1, 'Milestone reward points on ₹1L spend & low renewal fee', ['Spend ₹1,00,000/yr to waive ₹499 renewal fee', '4X points on select milestone spends'], 'Waived at ₹1L spend; ~₹1,17,800 spend offsets ₹589 incl. GST.'],
  ['Kotak White Credit Card', 'Kotak Mahindra Bank', 'Visa', 'Super-Premium', 3000, 1000, 500000, 'Waived on ₹5,00,000 annual spend', false, '3.5% + GST', 0.5, 100, 2, 100, 5, 4.3, 'High-value spends, travel/shopping milestones & premium privileges', ['Spend ₹5,00,000/yr to waive ₹1,000 renewal fee', 'Milestone rewards on high annual spends'], 'Waived at ₹5L spend; ~₹1,18,000 spend offsets ₹1,180 incl. GST.'],
  ['IDFC FIRST Wealth Credit Card', 'IDFC FIRST Bank', 'Visa', 'Super-Premium', 0, 0, 0, 'Lifetime Free', true, '1.5% + GST', 0.25, 100, 3, 100, 10, 4.6, 'Lifetime-free premium travel, low 1.5% forex & lounge access', ['Lifetime Free — zero annual fee or waiver condition', 'Up to 10X rewards on accelerated spends'], 'Lifetime Free (₹0 fee); break-even spend is ₹0.'],
  ['IDFC FIRST Classic Credit Card', 'IDFC FIRST Bank', 'Visa', 'UPI & Everyday', 0, 0, 0, 'Lifetime Free', true, '3.5% + GST', 0.25, 100, 1, 100, 6, 4.2, 'Lifetime-free starter card with non-expiring reward points', ['Lifetime Free — zero annual fee', 'Reward points never expire'], 'Lifetime Free (₹0 fee); break-even spend is ₹0.'],
  ['IndusInd Bank Legend Credit Card', 'IndusInd Bank', 'Visa', 'Lifestyle & Lounge', 0, 0, 0, 'Lifetime Free', true, '3.5% + GST', 0.35, 100, 1, 100, 2, 4.2, 'Lifetime-free dining & weekend spend perks with no fee waiver needed', ['Lifetime Free — no annual spend threshold', 'Weekend reward points & dining offers'], 'Lifetime Free (₹0 fee); break-even spend is ₹0.'],
  ['IndusInd Bank Pinnacle Credit Card', 'IndusInd Bank', 'Visa', 'Super-Premium', 2500, 2500, 250000, 'Waived on ₹2,50,000 annual spend', false, '1.8% + GST', 0.5, 100, 1.5, 100, 4, 4.4, 'Low 1.8% forex, domestic/international lounges & ₹2.5L waiver', ['Spend ₹2,50,000/yr to waive ₹2,500 renewal fee', 'Travel & lifestyle lounge benefits'], 'Waived at ₹2.5L spend; ~₹3,93,000 base spend offsets ₹2,950 incl. GST.'],
  ['AU Altura Plus Credit Card', 'AU Small Finance Bank', 'Visa', 'Cashback & Shopping', 499, 499, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 6, 4.2, 'Cashback on POS/online spends & ₹1,00,000 annual fee waiver', ['Spend ₹1,00,000/yr to waive ₹499 renewal fee', 'Milestone cashback on eligible spends'], 'Waived at ₹1L spend; ~₹1,17,800 spend offsets ₹589 incl. GST.'],
  ['AU Zenith+ Credit Card', 'AU Small Finance Bank', 'Visa', 'Super-Premium', 5999, 5999, 500000, 'Waived on ₹5,00,000 annual spend', false, '0.99% + GST', 0.25, 100, 2, 100, 10, 4.5, 'Ultra-low 0.99% forex, golf, lounges & ₹5L fee waiver', ['Spend ₹5,00,000/yr to waive ₹5,999 renewal fee', 'Milestone vouchers & golf/lounge privileges'], 'Waived at ₹5L spend; milestone & lounge value offsets ₹7,079 incl. GST.'],
  ['Federal Bank Celesta Credit Card', 'Federal Bank', 'Visa', 'Lifestyle & Lounge', 2999, 2999, 300000, 'Waived on ₹3,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 6, 4.4, 'Domestic & international lounge access, golf & ₹3L fee waiver', ['Spend ₹3,00,000/yr to waive ₹2,999 renewal fee', 'Lounge & lifestyle privileges'], 'Waived at ₹3L spend; ~₹3,54,000 base spend offsets ₹3,539 incl. GST.'],
  ['Federal Bank Signet Credit Card', 'Federal Bank', 'Visa', 'Cashback & Shopping', 999, 999, 150000, 'Waived on ₹1,50,000 annual spend', false, '3.5% + GST', 0.25, 100, 1.5, 100, 4, 4.1, 'Everyday retail rewards & ₹1,50,000 annual spend waiver', ['Spend ₹1,50,000/yr to waive ₹999 renewal fee', 'Dining & retail reward points'], 'Waived at ₹1.5L spend; ~₹3,14,400 base spend offsets ₹1,179 incl. GST.'],
  ['American Express Gold Charge Card', 'American Express', 'American Express', 'Travel & Miles', 1000, 4500, 0, '1,000 bonus points on 6x ₹1,000 txns/mo', false, '3.5% + GST', 0.5, 50, 1, 50, 5, 4.6, 'Monthly 6x ₹1,000 transaction bonus points & hotel/airline transfers', ['6x ₹1,000 monthly transactions earn 1,000 bonus MR points', '1:1 Membership Rewards transfer to partners'], 'Monthly 6x ₹1k habit earns 12,000 bonus pts/yr (~₹6,000 value), exceeding ₹5,310 incl. GST.'],
  ['American Express Platinum Travel Credit Card', 'American Express', 'American Express', 'Travel & Miles', 5000, 5000, 0, 'Travel vouchers at ₹1.5L & ₹4L milestones', false, '3.5% + GST', 0.5, 50, 1, 50, 4, 4.6, '₹1.5L and ₹4L milestone travel vouchers + Membership Rewards', ['Hit ₹1,50,000 and ₹4,00,000 annual spend milestones', 'Transferable Membership Rewards points'], '₹4L milestone travel vouchers & points offset ₹5,900 incl. GST.'],
  ['Standard Chartered Smart Credit Card', 'Standard Chartered', 'Visa', 'Cashback & Shopping', 499, 499, 120000, 'Waived on ₹1,20,000 annual spend', false, '3.5% + GST', 1.0, 100, 1, 100, 2, 4.2, 'Online shopping & digital spends with ₹1.2L annual fee waiver', ['Spend ₹1,20,000/yr to waive ₹499 renewal fee', 'Cashback on online & digital transactions'], 'Waived at ₹1.2L spend; ~₹58,900 spend offsets ₹589 incl. GST.'],
  ['Standard Chartered EaseMyTrip Credit Card', 'Standard Chartered', 'Mastercard', 'Travel & Miles', 349, 349, 100000, 'Waived on ₹1,00,000 annual spend', false, '3.5% + GST', 0.25, 100, 2, 100, 10, 4.3, 'EaseMyTrip flight & hotel discounts with low ₹349 annual fee', ['Spend ₹1,00,000/yr to waive ₹349 renewal fee', 'EaseMyTrip booking discounts & lounge perks'], 'Waived at ₹1L spend; flight/hotel savings offset ₹412 incl. GST.'],
  ['HSBC Platinum Credit Card', 'HSBC Bank', 'Visa', 'Cashback & Shopping', 0, 0, 0, 'Lifetime Free', true, '3.5% + GST', 0.25, 150, 2, 150, 6, 4.3, 'Lifetime-free HSBC card with online/dining offers & no fee waiver needed', ['Lifetime Free — zero joining or annual fee', 'Partner dining & e-commerce offers'], 'Lifetime Free (₹0 fee); break-even spend is ₹0.'],
  ['YES BANK Marquee Credit Card', 'YES BANK', 'Mastercard', 'Super-Premium', 9999, 4999, 1000000, 'Waived on ₹10,00,000 annual spend', false, '0.99% + GST', 0.25, 200, 4, 200, 18, 4.5, 'Ultra-low 0.99% forex, golf, domestic/international lounges & ₹10L waiver', ['Spend ₹10,00,000/yr to waive ₹4,999 renewal fee', 'High reward rate on online/travel & lounge access'], 'Waived at ₹10L spend; ~₹3,93,000 accelerated spend offsets ₹5,899 incl. GST.'],
  ['RBL Bank World Safari Credit Card', 'RBL Bank', 'Mastercard', 'Travel & Miles', 3000, 3000, 350000, 'Waived on ₹3,50,000 annual spend', false, '0% Forex', 0.25, 100, 2, 100, 5, 4.4, 'Zero-forex international spends, travel miles & ₹3.5L fee waiver', ['Spend ₹3,50,000/yr to waive ₹3,000 renewal fee', 'Zero forex markup & travel reward miles'], 'Waived at ₹3.5L spend; ~₹3,54,000 forex/travel spend saves forex + offsets ₹3,540 incl. GST.']
];

if (RAW_50_CARDS.length !== 50) {
  console.error(`Expected 50 cards, got ${RAW_50_CARDS.length}`);
  process.exit(1);
}

const nowIso = new Date().toISOString();
const records = RAW_50_CARDS.map((row, idx) => {
  const [
    name,
    issuerBank,
    cardNetwork,
    cardCategory,
    joiningFee,
    annualFee,
    feeWaiverSpend,
    feeWaiverLabel,
    isLifetimeFree,
    forexMarkup,
    pointValueInr,
    baseSpendUnit,
    basePointsPerUnit,
    accSpendUnit,
    accPointsPerUnit,
    rating,
    bestUsedFor,
    fastTrack,
    offsetExplanation,
  ] = row;

  const annualFeeWithGst = isLifetimeFree ? 0 : Math.round(annualFee * 1.18);
  const baseRatePerRupee = (basePointsPerUnit / baseSpendUnit) * pointValueInr;
  const feeOffsetSpend = isLifetimeFree
    ? 0
    : baseRatePerRupee > 0
      ? Math.round(annualFeeWithGst / baseRatePerRupee)
      : feeWaiverSpend;

  const complimentaryBenefits =
    cardCategory === 'Super-Premium' || cardCategory === 'Travel & Miles'
      ? ['Airport Lounge', 'Golf', 'Insurance']
      : cardCategory === 'Lifestyle & Lounge'
        ? ['Airport Lounge', 'Insurance']
        : ['Insurance'];

  return {
    name,
    slug: slugify(name),
    issuer_bank: issuerBank,
    card_network: cardNetwork,
    card_category: cardCategory,
    best_used_for: bestUsedFor,
    use_cases: [cardCategory, cardNetwork === 'RuPay' ? 'UPI Spends' : 'Online Shopping', 'Fee Waiver'],
    complimentary_benefits: complimentaryBenefits,
    joining_fee: joiningFee,
    annual_fee: annualFee,
    annual_fee_with_gst: annualFeeWithGst,
    fee_waiver_spend: feeWaiverSpend,
    fee_waiver_label: feeWaiverLabel,
    is_lifetime_free: isLifetimeFree,
    forex_markup: forexMarkup,
    fee_offset_spend: feeOffsetSpend,
    fee_offset_explanation: offsetExplanation,
    reward_unit_name: cardNetwork === 'RuPay' ? 'RuPay Reward Points' : 'Reward Points',
    point_value_inr: pointValueInr,
    base_spend_unit: baseSpendUnit,
    base_points_per_unit: basePointsPerUnit,
    base_earn_label: `${basePointsPerUnit} pts per ₹${baseSpendUnit}`,
    accelerated_spend_unit: accSpendUnit,
    accelerated_points_per_unit: accPointsPerUnit,
    accelerated_earn_label: `${accPointsPerUnit} pts per ₹${accSpendUnit}`,
    fast_track_ways: fastTrack,
    key_features: [
      `${cardNetwork} network (${issuerBank})`,
      isLifetimeFree ? 'Lifetime Free (₹0 annual fee)' : `${feeWaiverLabel} (₹${annualFeeWithGst.toLocaleString('en-IN')} incl. GST)`,
      `Forex markup: ${forexMarkup}`,
    ],
    complimentary_details: complimentaryBenefits.map((b) => ({
      type: b,
      title: b,
      details: `${b} eligibility subject to issuer & network terms.`,
    })),
    redemption_options: [
      {
        channel: 'Statement / Portal Redemption',
        valueLabel: `1 pt ≈ ₹${pointValueInr}`,
        notes: 'Subject to minimum redemption threshold & category rules.',
      },
    ],
    transfer_partners: [],
    exclusions_notes: 'Rent, fuel, wallet loads, government/tax & cash advances may have separate earn/waiver exclusions per issuer T&Cs.',
    rating,
    image_url: null,
    official_url: null,
    affiliate_url: null,
    is_featured: idx < 4,
    is_active: true,
    sort_order: 100 + idx,
    last_verified_at: nowIso,
    created_at: nowIso,
    updated_at: nowIso,
  };
});

const res = await fetch(`${supabaseUrl}/rest/v1/credit_cards?on_conflict=slug`, {
  method: 'POST',
  headers: {
    apikey: apiKey,
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates,return=representation',
  },
  body: JSON.stringify(records),
});

if (!res.ok) {
  const errText = await res.text();
  console.error(`Supabase upsert failed (${res.status}):`, errText);
  process.exit(1);
}

const inserted = await res.json();
const rupayCount = records.filter((r) => r.card_network === 'RuPay').length;
console.log(`Upserted ${Array.isArray(inserted) ? inserted.length : records.length} cards (${rupayCount} RuPay cards).`);