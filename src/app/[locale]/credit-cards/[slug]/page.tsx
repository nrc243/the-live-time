import LinkedLoyaltyText from '@/components/LinkedLoyaltyText';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  Coins,
  Plane,
  Plus,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import type { CreditCardItem } from '@/lib/credit-card-types';
import {
  getPublicCreditCardBySlug,
  getPublicCreditCards,
} from '@/lib/data/credit-cards';
import { CreditCardVisual } from '@/components/CreditCardVisual';
import { ShareShortUrlBar } from '@/components/ShareShortUrlBar';
import { DetailVoteButtons } from '@/components/DetailVoteButtons';
import { getShortInfoBySlug } from '@/lib/short-urls';
import { ApplyCardButton } from '@/components/ApplyCardButton';
import {
  BreakEvenGaugePanel,
  MobileStickyApplyBar,
  SpendAndRewardEstimator,
} from '@/components/CardDetailInteractiveSuite';

function cleanText(val: string | null | undefined): string {
  return (val || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&(apos|#039|#39);/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const [allCards, shortInfo] = await Promise.all([
    getPublicCreditCards(),
    getShortInfoBySlug('card', slug, locale),
  ]);
  const card = allCards.find((c) => c.slug === slug);
  if (!card) return { title: 'Credit Card Not Found | The Live Time' };

  const title = `${card.name} Review | The Live Time`;
  const feeSummary =
    card.isLifetimeFree || card.annualFee === 0
      ? 'Lifetime Free'
      : `₹${card.annualFee.toLocaleString('en-IN')} + GST`;
  const description = `${card.name} (${card.issuerBank}): Best used for ${cleanText(card.bestUsedFor)}. Annual fee: ${feeSummary} | The Live Time`;
  const url = shortInfo
    ? `https://${shortInfo.shortUrl}`
    : `https://thelivetime.com/${locale}/credit-cards/${encodeURIComponent(slug)}`;
  const previewImages = card.imageUrl
    ? [card.imageUrl]
    : [{ url: '/og-preview.png?v3', width: 1200, height: 630, alt: card.name }];

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: 'The Live Time',
      type: 'website',
      images: previewImages,
    },
    twitter: {
      card: 'summary_large_image',
      site: '@the_live_time',
      title,
      description,
      images: card.imageUrl ? [card.imageUrl] : ['/og-preview.png?v3'],
    },
  };
}

export default async function CreditCardDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const [allCards, shortInfo] = await Promise.all([
    getPublicCreditCards(),
    getShortInfoBySlug('card', slug, locale),
  ]);

  const card = allCards.find((c) => c.slug === slug);
  if (!card) notFound();

  const relatedCards: CreditCardItem[] = allCards
    .filter((c: CreditCardItem) => c.id !== card.id && c.cardCategory === card.cardCategory)
    .slice(0, 3);

  const updatedDateFormatted = new Date(card.lastVerifiedAt).toLocaleDateString(
    'en-IN',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  );

  const loungeText =
    card.complimentaryDetails.find((d) =>
      (d.title + ' ' + d.details).toLowerCase().includes('lounge')
    )?.details ||
    card.keyFeatures.find((f) => f.toLowerCase().includes('lounge')) ||
    (card.complimentaryBenefits.some((b) => b.toLowerCase().includes('lounge'))
      ? 'Complimentary domestic and/or international airport lounge visits subject to issuer terms.'
      : 'This card does not offer complimentary airport or railway lounge access.');

  const milestoneText =
    card.complimentaryDetails.find((d) =>
      (d.title + ' ' + d.details + ' ' + d.type)
        .toLowerCase()
        .match(/milestone|voucher|spend|perk/)
    )?.details ||
    card.feeWaiverLabel ||
    'Milestone & spend-based perks as per card schedule.';

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-20 text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC] sm:pb-0">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Back + Share Bar */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <Link
            href={`/${locale}/credit-cards`}
            className="inline-flex w-fit items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Credit Cards</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <DetailVoteButtons entityType="credit-card" slug={slug} compact />
            <ShareShortUrlBar
              title={card.name}
              shortUrl={
                shortInfo?.shortUrl ||
                `https://thelivetime.com/${locale}/credit-cards/${encodeURIComponent(slug)}`
              }
              entityType="card"
              slug={slug}
              canonicalPath={`/${locale}/credit-cards/${encodeURIComponent(slug)}`}
            />
          </div>
        </div>

        {/* Hero Card + Fee-Recovery & Break-Even Gauge */}
        <section className="rounded-3xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827] sm:p-6 lg:p-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left Column: Title, Card Visual, Primary & Secondary CTAs */}
            <div className="space-y-4 lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/60 bg-amber-50 px-2.5 py-0.5 font-extrabold text-amber-800 dark:border-amber-400/30 dark:bg-amber-950/60 dark:text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  <span>{card.rating.toFixed(1)} / 5 Rating</span>
                </span>

                <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 font-bold text-[#475569] uppercase dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]">
                  {cleanText(card.cardCategory)}
                </span>

                {card.isLifetimeFree && (
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-extrabold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Lifetime Free
                  </span>
                )}
              </div>

              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
                  {cleanText(card.name)}
                </h1>
                <p className="mt-1 text-xs font-medium text-[#475569] dark:text-[#94A3B8] sm:text-sm">
                  Issued by {cleanText(card.issuerBank)} &bull; Network:{' '}
                  {cleanText(card.cardNetwork)} &bull;{' '}
                  {cleanText(card.shortDescription || card.bestUsedFor)}
                </p>
              </div>

              <div className="mx-auto flex max-h-56 w-full max-w-md items-center justify-center overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-white/10 dark:bg-[#090D16]">
                <div className="max-h-48 w-full [&>div]:max-h-48 [&>div>img]:mx-auto [&>div>img]:max-h-44 [&>div>img]:w-auto [&>div>img]:object-contain">
                  <CreditCardVisual card={card} large />
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:items-center">
                  <div className="w-full [&>a]:w-full [&>a]:justify-center [&>button]:w-full [&>button]:justify-center">
                    <ApplyCardButton cardId={card.id} label="Apply Now" />
                  </div>

                  <Link
                    href={`/${locale}/credit-cards/compare?cards=${encodeURIComponent(card.slug)}`}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-extrabold text-[#0F172A] transition hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:bg-slate-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Compare Card</span>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Verified fee &amp; waiver math</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{card.transferPartners.length} transfer partners</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Fee-Recovery & Break-Even Gauge */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-white/10 dark:bg-[#111827] lg:col-span-6 lg:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  Fee-Recovery &amp; Spend Math
                </h2>
              </div>
              <BreakEvenGaugePanel card={card} />
            </div>
          </div>
        </section>

        {/* Core Benefits & Reward Highlights (4-Column Grid) */}
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
            Core Benefits &amp; Reward Highlights
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1D4ED8] dark:bg-sky-950/70 dark:text-[#60A5FA]">
                <Plane className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Airport Lounge Access
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                {cleanText(loungeText)}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                <Coins className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Base &amp; Everyday Rewards
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                {cleanText(card.baseEarnLabel) ||
                  `${card.basePointsPerUnit} ${card.rewardUnitName} per ₹${card.baseSpendUnit}`}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Accelerated Multipliers
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                {cleanText(card.acceleratedEarnLabel) ||
                  `${card.acceleratedPointsPerUnit} ${card.rewardUnitName} per ₹${card.acceleratedSpendUnit}`}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                <Trophy className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Milestone &amp; Waiver Perks
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                {cleanText(milestoneText)}
              </p>
            </div>
          </div>
        </section>

        {/* Spend & Reward Estimator */}
        <SpendAndRewardEstimator card={card} />

        {/* Official Point Transfer Partners */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#111827] sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
                Official Point Transfer Partners (Hotel Chains &amp; Airline Programmes)
              </h2>
            </div>
          </div>

          {card.transferPartners.length > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {card.transferPartners.map((tp, idx) => (
                <div
                  key={`${tp.program}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-white/10 dark:bg-[#090D16]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-sm">
                      {cleanText(tp.program)}
                    </div>
                    <div className="mt-0.5 line-clamp-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {cleanText(tp.notes) || cleanText(tp.type)}
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-xs font-extrabold text-[#1D4ED8] dark:bg-sky-950/70 dark:text-[#60A5FA]">
                    <ArrowLeftRight className="h-3 w-3" />
                    <span>{cleanText(tp.ratio)}</span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#475569] dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]">
              No direct airline or hotel transfer partners listed for this card. Rewards redeem directly via issuer portal, cashback, or vouchers.
            </p>
          )}
        </section>

        {/* Editorial Verdict: Best Suited For vs. Important Exclusions & Caps */}
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
            Editorial Verdict — Who It&apos;s For vs. Key Terms
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
              <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Best Suited For
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 font-bold text-emerald-500">✓</span>
                  <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {cleanText(card.bestUsedFor)}
                  </span>
                </li>
                {card.keyFeatures.slice(0, 3).map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <span className="mt-0.5 font-bold text-emerald-500">✓</span>
                    <span>
                      <LinkedLoyaltyText locale={locale} text={cleanText(feat)} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
              <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Important Exclusions &amp; Caps
              </h3>
              <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>
                  <LinkedLoyaltyText
                    locale={locale}
                    text={cleanText(
                      card.exclusionsNotes ||
                      'Standard bank exclusions apply on fuel, rent, wallet loads, government spends, and cash advances.'
                    )}
                  />
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* Related Cards */}
        {relatedCards.length > 0 && (
          <section className="space-y-3 pt-2">
            <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
              Similar {cleanText(card.cardCategory)} Credit Cards
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {relatedCards.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/${locale}/credit-cards/${rel.slug}`}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs transition hover:border-[#1D4ED8]/40 hover:shadow-md dark:border-white/10 dark:bg-[#111827] dark:hover:border-sky-400/35"
                >
                  <div className="text-[11px] font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                    {cleanText(rel.issuerBank)}
                  </div>
                  <div className="mt-1 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    {cleanText(rel.name)}
                  </div>
                  <div className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                    Break-Even Spend:{' '}
                    {rel.isLifetimeFree
                      ? '₹0 (LTF)'
                      : `₹${rel.feeOffsetSpend.toLocaleString('en-IN')}`}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Footer Last Verified Caption */}
        <footer className="border-t border-[#E2E8F0] pt-4 text-center text-[11px] text-[#475569] dark:border-white/10 dark:text-[#94A3B8]">
          &copy; 2026 TheLiveTime. All reward rates, terms, and break-even calculations verified as of{' '}
          <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {updatedDateFormatted}
          </strong>
          .
        </footer>
      </div>
      <MobileStickyApplyBar card={card} />
    </main>
  );
}
