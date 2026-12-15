import type { CreditCardItem } from '@/lib/credit-card-types';

export interface TransferOptionItem {
  issuerAndCard: string;
  ratio: string;
  note?: string;
}

const PROGRAM_KEYWORDS: Record<string, string[]> = {
  // Hotels
  'marriott-bonvoy': ['marriott'],
  'accor-all': ['accor'],
  'hilton-honors': ['hilton'],
  'ihg-one-rewards': ['ihg', 'intercontinental'],
  'world-of-hyatt': ['hyatt'],
  'club-itc': ['itc'],
  'ihcl-taj': ['taj', 'neupass', 'innercircle'],
  'wyndham-rewards': ['wyndham'],
  'radisson-rewards': ['radisson'],
  'choice-privileges': ['choice privileges'],
  'gha-discovery': ['gha', 'discovery'],
  'shangri-la-circle': ['shangri-la', 'shangri la'],

  // Airlines
  'maharaja-club': ['maharaja', 'air india', 'flying returns'],
  'indigo-bluchip': ['indigo', 'bluchip'],
  'krisflyer': ['krisflyer', 'singapore airlines'],
  'british-airways-club': ['british airways', 'ba avios', 'executive club'],
  'qatar-privilege-club': ['qatar', 'privilege club'],
  'finnair-plus': ['finnair'],
  'asia-miles': ['asia miles', 'cathay'],
  'flying-blue': ['flying blue', 'air france', 'klm'],
  'virgin-flying-club': ['virgin'],
  'aeroplan': ['aeroplan', 'air canada'],
  'united-mileageplus': ['united', 'mileageplus'],
  'miles-and-smiles': ['turkish', 'miles&smiles', 'miles & smiles'],
  'etihad-guest': ['etihad'],
  'jal-mileage-bank': ['jal', 'japan airlines'],
};

export function mergeDynamicCardTransfers(
  programId: string,
  baseOptions: TransferOptionItem[],
  allCards: CreditCardItem[]
): TransferOptionItem[] {
  const keywords = PROGRAM_KEYWORDS[programId] ?? [];
  if (keywords.length === 0 || !Array.isArray(allCards)) return baseOptions;

  const existingBlob = baseOptions
    .map((o) => `${o.issuerAndCard} ${o.note ?? ''}`)
    .join(' ')
    .toLowerCase();

  const merged = [...baseOptions];

  for (const card of allCards) {
    if (!Array.isArray(card.transferPartners) || card.transferPartners.length === 0) continue;

    const matchedTp = card.transferPartners.find((tp) => {
      const progLower = (tp.program ?? '').toLowerCase();
      return keywords.some((kw) => progLower.includes(kw));
    });

    if (!matchedTp) continue;

    // Check if this card is already represented in baseOptions
    const cardNameLower = card.name.toLowerCase();
    const shortTokens = cardNameLower
      .replace(/credit card|bank|limited|ltd/gi, '')
      .trim()
      .split(/\s+/)
      .filter((t) => t.length >= 4);

    const alreadyIncluded =
      existingBlob.includes(cardNameLower) ||
      (shortTokens.length > 0 && shortTokens.every((tok) => existingBlob.includes(tok)));

    if (!alreadyIncluded) {
      merged.push({
        issuerAndCard: card.name,
        ratio: matchedTp.ratio || 'Check Portal',
        note: matchedTp.notes || `Direct transfer partner (${matchedTp.program})`,
      });
    }
  }

  return merged;
}
