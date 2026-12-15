'use client';

import React from 'react';
import Link from 'next/link';

interface LoyaltyLinkRule {
  pattern: RegExp;
  pathSuffix: string;
}

const LOYALTY_LINK_RULES: LoyaltyLinkRule[] = [
  // Hotel Loyalty Programs (/hotels#<id>)
  { pattern: /Marriott\s+Bonvoy/gi, pathSuffix: '/hotels#marriott-bonvoy' },
  { pattern: /Accor(?:\s+ALL(?:\s+-\s+Accor\s+Live\s+Limitless)?|\s+Live\s+Limitless)?/gi, pathSuffix: '/hotels#accor-all' },
  { pattern: /Hilton\s+Honors/gi, pathSuffix: '/hotels#hilton-honors' },
  { pattern: /IHG(?:\s+One\s+Rewards)?/gi, pathSuffix: '/hotels#ihg-one-rewards' },
  { pattern: /(?:World\s+of\s+Hyatt|\bHyatt\b)/gi, pathSuffix: '/hotels#world-of-hyatt' },
  { pattern: /Club\s+ITC/gi, pathSuffix: '/hotels#club-itc' },
  { pattern: /(?:Tata\s+NeuPass|Taj\s+InnerCircle)/gi, pathSuffix: '/hotels#ihcl-taj' },
  { pattern: /Wyndham\s+Rewards/gi, pathSuffix: '/hotels#wyndham-rewards' },
  { pattern: /Radisson\s+Rewards/gi, pathSuffix: '/hotels#radisson-rewards' },
  { pattern: /Choice\s+Privileges/gi, pathSuffix: '/hotels#choice-privileges' },
  { pattern: /GHA\s+DISCOVERY/gi, pathSuffix: '/hotels#gha-discovery' },
  { pattern: /Shangri-La\s+Circle/gi, pathSuffix: '/hotels#shangri-la-circle' },

  // Airline Loyalty Programs (/airlines-loyalty#<id>)
  { pattern: /(?:Air\s+India\s+)?(?:Maharaja\s+Club|Maharaja\s+Points?|Flying\s+Returns)/gi, pathSuffix: '/airlines-loyalty#maharaja-club' },
  { pattern: /IndiGo\s+BluChip/gi, pathSuffix: '/airlines-loyalty#indigo-bluchip' },
  { pattern: /(?:Singapore\s+Airlines\s+)?KrisFlyer/gi, pathSuffix: '/airlines-loyalty#krisflyer' },
  { pattern: /(?:The\s+British\s+Airways\s+Club|British\s+Airways\s+(?:Club|Executive\s+Club)|\bBA\s+Avios\b)/gi, pathSuffix: '/airlines-loyalty#british-airways-club' },
  { pattern: /(?:Qatar\s+(?:Airways\s+)?Privilege\s+Club|Privilege\s+Club|\bQatar\s+Avios\b)/gi, pathSuffix: '/airlines-loyalty#qatar-privilege-club' },
  { pattern: /Finnair\s+Plus/gi, pathSuffix: '/airlines-loyalty#finnair-plus' },
  { pattern: /Avios/gi, pathSuffix: '/airlines-loyalty#british-airways-club' },
  { pattern: /(?:Cathay\s+Pacific(?:\s+Asia\s+Miles?)?|Cathay\s*\(\s*Asia\s+Miles?\s*\)|Asia\s+Miles?)/gi, pathSuffix: '/airlines-loyalty#asia-miles' },
  { pattern: /Flying\s+Blue/gi, pathSuffix: '/airlines-loyalty#flying-blue' },
  { pattern: /Virgin\s+(?:Atlantic\s+)?(?:Flying\s+Club|Points)/gi, pathSuffix: '/airlines-loyalty#virgin-flying-club' },
  { pattern: /Aeroplan/gi, pathSuffix: '/airlines-loyalty#aeroplan' },
  { pattern: /(?:United\s+)?MileagePlus/gi, pathSuffix: '/airlines-loyalty#united-mileageplus' },
  { pattern: /Miles\s*&\s*Smiles/gi, pathSuffix: '/airlines-loyalty#miles-and-smiles' },
  { pattern: /Etihad\s+Guest/gi, pathSuffix: '/airlines-loyalty#etihad-guest' },
  { pattern: /JAL\s+Mileage\s+Bank/gi, pathSuffix: '/airlines-loyalty#jal-mileage-bank' },
];

export function renderLinkedLoyaltyNodes(
  text: string | null | undefined,
  locale = 'en'
): React.ReactNode {
  if (!text) return text ?? null;

  const combined = new RegExp(
    LOYALTY_LINK_RULES.map((r) => `(${r.pattern.source})`).join('|'),
    'gi'
  );

  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = combined.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    const matched = match[0];
    const rule = LOYALTY_LINK_RULES.find((r) => {
      r.pattern.lastIndex = 0;
      return r.pattern.test(matched);
    });

    if (rule) {
      nodes.push(
        <Link
          key={`loy-${keyCounter++}`}
          href={`/${locale}${rule.pathSuffix}`}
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

  if (nodes.length === 0) return text;
  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }
  return nodes;
}

export default function LinkedLoyaltyText({
  text,
  locale = 'en',
}: {
  text: string | null | undefined;
  locale?: string;
}) {
  return <>{renderLinkedLoyaltyNodes(text, locale)}</>;
}
