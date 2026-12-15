import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicCreditCards } from '@/lib/data/credit-cards';
import { CreditCardsCompareView } from '@/components/CreditCardsCompareView';

export const metadata: Metadata = {
  title: 'Compare Credit Cards Side-by-Side (2026) | The Live Time',
  description: 'Compare Indian credit cards side-by-side by annual fee, break-even spend, forex markup, rewards, and lounge perks.',
};

export default async function CompareCreditCardsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ cards?: string }>;
}) {
  const { locale } = await params;
  const resolvedSearch = await searchParams;
  setRequestLocale(locale);

  const cards = await getPublicCreditCards();
  const initialSlugs = (resolvedSearch?.cards || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <CreditCardsCompareView
      allCards={cards}
      initialSlugs={initialSlugs}
      locale={locale}
    />
  );
}
