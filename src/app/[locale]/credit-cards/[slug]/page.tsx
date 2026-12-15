import LinkedLoyaltyText from '@/components/LinkedLoyaltyText';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Gift,
  Globe,
  Percent,
  ShieldCheck,
  ArrowLeftRight,
  Coins,
  Plane,
  Sparkles,
  Star,
  Target,
  Wallet,
} from 'lucide-react';
import {
  getPublicCreditCardBySlug,
  getPublicCreditCards,
} from '@/lib/data/credit-cards';
import { CreditCardVisual } from '@/components/CreditCardVisual';
import { CardRewardCalculator } from '@/components/CardRewardCalculator';
import { ShareShortUrlBar } from '@/components/ShareShortUrlBar';
import { formatShortUrl, getShortInfoBySlug } from '@/lib/short-urls';
import { ApplyCardButton } from '@/components/ApplyCardButton';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const [card, shortInfo] = await Promise.all([
    getPublicCreditCardBySlug(slug),
    getShortInfoBySlug('card', slug, locale),
  ]);
  if (!card) return { title: 'Credit Card Not Found | The Live Time' };

  const title = `${card.name} Review (2026) — Fee-Offset Spend, Reward Calculator & Perks | The Live Time`;
  const feeSummary = card.annualFee === 0 ? 'Free' : `₹${card.annualFee.toLocaleString('en-IN')} + GST`;
  const description = `${card.name} (${card.issuerBank}): Best used for ${card.bestUsedFor}. Annual fee: ${feeSummary} | The Live Time`;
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

  const [card, allCards, shortInfo] = await Promise.all([
    getPublicCreditCardBySlug(slug),
    getPublicCreditCards(),
    getShortInfoBySlug('card', slug, locale),
  ]);

  if (!card) notFound();

  const relatedCards = allCards
    .filter((c) => c.id !== card.id && c.cardCategory === card.cardCategory)
    .slice(0, 3);

  const updatedDateFormatted = new Date(card.lastVerifiedAt).toLocaleDateString(
    'en-IN',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  );

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] dark:text-slate-100">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/${locale}/credit-cards`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to All Credit Cards</span>
          </Link>

          <ShareShortUrlBar
            title={card.name}
            shortUrl={shortInfo?.shortUrl || `https://thelivetime.com/${locale}/credit-cards/${encodeURIComponent(slug)}`}
            entityType="card"
          slug={slug}
          canonicalPath={`/${locale}/credit-cards/${encodeURIComponent(slug)}`}
          />
        </div>

{/* Top Card Header & Official Visual */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 shadow-xs sm:p-8">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
            <div className="md:col-span-5">
              <CreditCardVisual card={card} large />
            </div>

            <div className="space-y-4 md:col-span-7">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-slate-900 px-2.5 py-0.5 font-extrabold text-white">
                  {(card.cardCategory ?? '').replace(/&/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')}
                </span>
                {card.isLifetimeFree && (
                  <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    Lifetime Free (₹0)
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/50 dark:bg-amber-950/70 px-2.5 py-0.5 font-extrabold text-amber-800 dark:text-amber-200">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  <span>{card.rating.toFixed(1)} / 5</span>
                </span>
              </div>

              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-3xl">
                  {card.name}
                </h1>
                <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-[#94A3B8] dark:text-slate-500 dark:text-slate-300 sm:text-sm">
                  Issued by {card.issuerBank} &bull; Network: {card.cardNetwork}
                </p>
              </div>

              {/* Best Used For Banner */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 dark:bg-indigo-950/45 p-3.5 text-xs sm:text-sm">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Best used for</span>
                </div>
                <p className="mt-1 font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                  {card.bestUsedFor}
                </p>
                {Array.isArray(card.useCases) && card.useCases.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {card.useCases.map((uc) => (
                      <span
                        key={uc}
                        className="whitespace-nowrap rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200"
                      >
                        {uc}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <ApplyCardButton cardId={card.id} label="Apply on Official Partner Portal" />
              </div>
            </div>
          </div>

          {/* 4 Key Fee & Forex Metrics */}
          <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 dark:border-slate-800 pt-6 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] p-3.5">
              <dt className="flex items-center gap-1 text-xs text-slate-500 dark:text-[#94A3B8] dark:text-slate-500 dark:text-slate-300">
                <Wallet className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200" />
                <span>Joining / Annual Fee</span>
              </dt>
              <dd className="mt-1 text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                {card.annualFee === 0
                  ? '₹0 (Lifetime Free)'
                  : `₹${card.annualFee.toLocaleString('en-IN')} + GST`}
              </dd>
            </div>

            <div className="rounded-xl bg-orange-50 dark:bg-orange-950/50 dark:bg-orange-950/70/80 p-3.5 ring-1 ring-inset ring-orange-200">
              <dt className="flex items-center gap-1 text-xs font-bold text-orange-800 dark:text-orange-200">
                <Target className="h-3.5 w-3.5 text-orange-600" />
                <span>Break-Even Spend</span>
              </dt>
              <dd className="mt-1 text-sm font-black text-orange-900 dark:text-orange-200">
                {card.isLifetimeFree
                  ? '₹0 (No Fee)'
                  : `₹${card.feeOffsetSpend.toLocaleString('en-IN')}`}
              </dd>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] p-3.5">
              <dt className="flex items-center gap-1 text-xs text-slate-500 dark:text-[#94A3B8] dark:text-slate-500 dark:text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Official Waiver Spend</span>
              </dt>
              <dd className="mt-1 text-xs font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                {card.feeWaiverLabel}
              </dd>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] p-3.5">
              <dt className="flex items-center gap-1 text-xs text-slate-500 dark:text-[#94A3B8] dark:text-slate-500 dark:text-slate-300">
                <Globe className="h-3.5 w-3.5 text-sky-600" />
                <span>Forex Markup</span>
              </dt>
              <dd className="mt-1 text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                {card.forexMarkup}
              </dd>
            </div>
          </dl>
        </section>

        {/* USP Breakdown: How to Offset Annual Fee Without Milestone */}
        <section className="rounded-2xl border border-orange-200 dark:border-orange-500/30 bg-orange-50 dark:bg-orange-950/50 dark:bg-orange-950/70/70 p-6 shadow-xs sm:p-7">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
            <Percent className="h-3.5 w-3.5" />
            <span>Smart Fee-Recovery Math &bull; Without Milestone</span>
          </div>
          <h2 className="mt-2.5 text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-xl">
            How to Offset the Annual Fee on {card.name}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
            <LinkedLoyaltyText locale={locale} text={card.feeOffsetExplanation} />
          </p>
        </section>

        {/* Reward Point Redemption Strategy & Official Transfer Partners */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-indigo-600" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-xl">
                Reward Point Redemption Strategy
              </h2>
            </div>
            <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1 text-xs font-bold text-indigo-700">
              Unit: {card.rewardUnitName}
            </span>
          </div>

          {/* Redemption Options Grid */}
          {card.redemptionOptions.length > 0 && (
            <div className="mt-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] dark:text-slate-500 dark:text-slate-300">
                Ways to Redeem {card.rewardUnitName}
              </h3>
              <div className="mt-2.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {card.redemptionOptions.map((opt, idx) => (
                  <div
                    key={`$<LinkedLoyaltyText locale={locale} text={opt.channel} />-${idx}`}
                    className="rounded-xl border border-slate-200 dark:border-white/10 dark:border-slate-800/90 bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120]/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                        {opt.channel}
                      </span>
                      {opt.valueLabel && (
                        <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          {opt.valueLabel}
                        </span>
                      )}
                    </div>
                    {opt.notes && (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        <LinkedLoyaltyText locale={locale} text={opt.notes} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Official Point Transfer Partners (Hotel Chains & Airline Programmes) */}
          <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-5">
            <div className="flex items-center gap-1.5">
              <Plane className="h-4 w-4 text-orange-500" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Official Point Transfer Partners (Hotel Chains & Airline
                Programmes)
              </h3>
            </div>

            {card.transferPartners.length > 0 ? (
              <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-[#0b1120] text-[11px] font-bold uppercase text-slate-500 dark:text-[#94A3B8] dark:text-slate-500 dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-2.5">Programme / Hotel Chain</th>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5">Transfer Ratio</th>
                      <th className="px-4 py-2.5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white dark:bg-[#111827] dark:bg-[#0d1528]">
                    {card.transferPartners.map((tp, idx) => (
                      <tr key={`$<LinkedLoyaltyText locale={locale} text={tp.program} />-${idx}`}>
                        <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                          {tp.program}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{tp.type}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1 font-mono text-xs font-black text-indigo-800">
                            <ArrowLeftRight className="h-3 w-3" />
                            <span>{tp.ratio}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          <LinkedLoyaltyText locale={locale} text={tp.notes} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-2 rounded-xl bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] p-3.5 text-xs text-slate-600 dark:text-slate-300">
                No direct airline or hotel point transfer partners on this card
                (redeemable via direct cashback or issuer reward options
                above).
              </p>
            )}
          </div>
        </section>

        {/* Interactive Reward Points Spend Calculator */}
        <CardRewardCalculator card={card} />

        {/* Complimentary Benefits Breakdown */}
        {card.complimentaryDetails.length > 0 && (
          <section className="rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 shadow-xs sm:p-8">
            <div className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-xl">
                Complimentary Privileges & Lifestyle Perks
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {card.complimentaryDetails.map((perk, idx) => (
                <div
                  key={`$<LinkedLoyaltyText locale={locale} text={perk.title} />-${idx}`}
                  className="rounded-xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/35 p-4"
                >
                  <span className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    {perk.type}
                  </span>
                  <h3 className="mt-2 text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                    {perk.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <LinkedLoyaltyText locale={locale} text={perk.details} />
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Key Features & Exclusions */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <section className="rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 shadow-xs md:col-span-7">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
              Verified Key Features & Reward Structure
            </h2>
            <ul className="mt-4 space-y-3">
              {card.keyFeatures.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span><LinkedLoyaltyText locale={locale} text={feat} /></span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/50 dark:bg-amber-950/70/60 p-6 shadow-xs md:col-span-5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-xs font-extrabold text-amber-900 dark:text-amber-200 dark:text-amber-100">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Important Exclusions & Caps</span>
            </div>
            <h2 className="mt-3 text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
              Good to Know Before You Swipe
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
              <LinkedLoyaltyText locale={locale} text={card.exclusionsNotes ||
                'Standard bank exclusions apply on fuel, rent, wallet loads, and cash advances.'} />
            </p>
          </section>
        </div>

        {/* Related Cards */}
        {relatedCards.length > 0 && (
          <section className="border-t border-slate-200 dark:border-white/10 dark:border-slate-800 pt-6">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-lg">
              Similar {(card.cardCategory ?? '').replace(/&/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')} Credit Cards
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {relatedCards.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/${locale}/credit-cards/${rel.slug}`}
                  className="rounded-xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-4 shadow-2xs transition hover:border-indigo-400"
                >
                  <div className="text-xs font-bold text-indigo-700">
                    {rel.issuerBank}
                  </div>
                  <div className="mt-1 text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                    {rel.name}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8] dark:text-slate-500 dark:text-slate-300">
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

        {/* Bottom Last Updated Caption */}
        <div className="border-t border-slate-200 dark:border-white/10 dark:border-slate-800 pt-4 text-center text-xs text-slate-500 dark:text-[#94A3B8] dark:text-slate-500 dark:text-slate-300">
          Card terms, fees, caps, and reward rules last verified & updated
          on <strong className="text-slate-700 dark:text-slate-200">{updatedDateFormatted}</strong>.
        </div>
      </div>
    <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-4 py-2.5">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Transfer Partners: explore loyalty programs, milestones &amp; transfer ratios
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/${locale}/hotels`}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              <span>Hotel Chains -&gt;</span>
            </Link>
            <Link
              href={`/${locale}/airlines-loyalty`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-[#F8FAFC] transition hover:bg-slate-100"
            >
              <span>Airline Miles &amp; Programs -&gt;</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}