import React from 'react';
import Link from 'next/link';

export interface MinimalCardSlug {
  name: string;
  slug: string;
}

interface AliasRule {
  pattern: RegExp;
  slugKeywords: string[];
}

const CARD_ALIAS_RULES: AliasRule[] = [
  { pattern: /Magnus\s+for\s+Burgundy|\bM4B\b/gi, slugKeywords: ['magnus-for-burgundy', 'burgundy'] },
  { pattern: /Diners\s+Club\s+Black|\bDCB(?:\s+Metal)?\b/gi, slugKeywords: ['diners-club-black', 'dcb'] },
  { pattern: /Regalia\s+Gold/gi, slugKeywords: ['regalia-gold'] },
  { pattern: /Regalia\b/gi, slugKeywords: ['regalia'] },
  { pattern: /BizBlack|Biz\s+Black/gi, slugKeywords: ['bizblack', 'biz-black'] },
  { pattern: /Infinia/gi, slugKeywords: ['infinia'] },
  { pattern: /HDFC\s+Marriott\s+Bonvoy/gi, slugKeywords: ['marriott-bonvoy'] },
  { pattern: /Tata\s+Neu\s+Infinity/gi, slugKeywords: ['tata-neu-infinity', 'neu-infinity'] },
  { pattern: /Tata\s+Neu\s+Plus/gi, slugKeywords: ['tata-neu-plus', 'neu-plus'] },
  { pattern: /TravelOne|Travel\s+One/gi, slugKeywords: ['travelone', 'travel-one'] },
  { pattern: /HSBC\s+Premier|\bPremier\b/gi, slugKeywords: ['hsbc-premier', 'premier'] },
  { pattern: /Axis\s+Atlas|\bAtlas\b/gi, slugKeywords: ['atlas'] },
  { pattern: /Axis\s+Horizon|\bHorizon\b/gi, slugKeywords: ['horizon'] },
  { pattern: /Axis\s+Olympus|\bOlympus\b/gi, slugKeywords: ['olympus'] },
  { pattern: /Axis\s+Magnus|\bMagnus\b/gi, slugKeywords: ['magnus'] },
  { pattern: /Axis\s+Reserve|\bReserve\b/gi, slugKeywords: ['reserve'] },
  { pattern: /Emeralde\s+Private\s+Metal|\bEPM\b/gi, slugKeywords: ['emeralde-private', 'emeralde'] },
  { pattern: /ICICI\s+Sapphiro|\bSapphiro\b/gi, slugKeywords: ['sapphiro'] },
  { pattern: /IDFC\s+FIRST\s+Mayura|\bMayura\b/gi, slugKeywords: ['mayura'] },
  { pattern: /IDFC\s+FIRST\s+Ashva|\bAshva\b/gi, slugKeywords: ['ashva'] },
  { pattern: /IDFC\s+FIRST\s+Wealth/gi, slugKeywords: ['idfc-first-wealth', 'wealth'] },
  { pattern: /IDFC\s+FIRST\s+Select/gi, slugKeywords: ['idfc-first-select', 'select'] },
  { pattern: /AU\s+Zenith\+|\bZenith\+\b/gi, slugKeywords: ['zenith-plus', 'zenith'] },
  { pattern: /SBI\s+Card\s+MILES|SBI\s+Miles/gi, slugKeywords: ['sbi-card-miles', 'miles'] },
  { pattern: /SBI\s+Card\s+ELITE|SBI\s+Elite/gi, slugKeywords: ['sbi-card-elite', 'elite'] },
  { pattern: /SBI\s+Aurum|\bAurum\b/gi, slugKeywords: ['aurum'] },
  { pattern: /IndusInd\s+Avios/gi, slugKeywords: ['indusind-avios', 'avios'] },
  { pattern: /IndusInd\s+Pinnacle|\bPinnacle\b/gi, slugKeywords: ['pinnacle'] },
  { pattern: /Pioneer\s+Heritage/gi, slugKeywords: ['pioneer-heritage', 'heritage'] },
  { pattern: /Plat(?:inum)?\s+Travel/gi, slugKeywords: ['platinum-travel'] },
  { pattern: /Amex\s+Platinum|Platinum\s+Charge/gi, slugKeywords: ['platinum-charge', 'amex-platinum'] },
  { pattern: /\bMRCC\b|Membership\s+Rewards\s+Credit\s+Card/gi, slugKeywords: ['membership-rewards', 'mrcc'] },
  { pattern: /Amex\s+Gold|\bGold\b/gi, slugKeywords: ['amex-gold', 'gold-charge'] },
];

function resolveSlug(
  matchedText: string,
  cards: MinimalCardSlug[],
  contextText: string
): string | null {
  const lowerMatch = matchedText.toLowerCase().trim();
  const lowerCtx = contextText.toLowerCase();

  const direct = cards.find((c) => c.name.toLowerCase() === lowerMatch);
  if (direct) return direct.slug;

  for (const rule of CARD_ALIAS_RULES) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(matchedText)) {
      if (lowerMatch === 'gold' && !lowerCtx.includes('amex')) {
        continue;
      }
      const found = cards.find((c) =>
        rule.slugKeywords.some((kw) => c.slug.toLowerCase().includes(kw))
      );
      if (found) return found.slug;
    }
  }
  return null;
}

export default function LinkedCreditCardText({
  text,
  cards,
  locale = 'en',
}: {
  text: string | null | undefined;
  cards: MinimalCardSlug[];
  locale?: string;
}) {
  if (!text) return null;
  if (!cards || cards.length === 0) return <>{text}</>;

  const escapeRegex = new RegExp('[.*+?^$' + '{}()|[\\]\\\\]', 'g');
  const escapedCardNames = cards
    .map((c) => c.name.trim())
    .filter((n) => n.length >= 5)
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(escapeRegex, '\\$&'));

  const patternSources = [
    ...escapedCardNames,
    ...CARD_ALIAS_RULES.map((r) => r.pattern.source),
  ];

  const combined = new RegExp(`(${patternSources.join('|')})`, 'gi');
  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = combined.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    const matched = match[0];
    const slug = resolveSlug(matched, cards, text);
    if (slug) {
      nodes.push(
        <Link
          key={`cc-${keyIdx++}`}
          href={`/${locale}/credit-cards/${slug}`}
          className="font-semibold text-indigo-600 underline decoration-indigo-300 underline-offset-2 transition hover:text-indigo-800"
        >
          {matched}
        </Link>
      );
    } else {
      nodes.push(matched);
    }
    lastIdx = match.index + matched.length;
  }

  if (nodes.length === 0) return <>{text}</>;
  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }
  return <>{nodes}</>;
}
