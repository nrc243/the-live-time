import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getPublicCreditCards } from '@/lib/data/credit-cards';
import { CreditCardsCompareView } from '@/components/CreditCardsCompareView';

export const metadata: Metadata = {
  title: 'Credit Cards Comparison & Reviews | The Live Time',
  description: 'Compare Indian credit cards, lounge access, reward rates, annual fees, and transfer ratios.'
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
