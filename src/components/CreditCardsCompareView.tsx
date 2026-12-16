'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Plus,
  Star,
  X,
} from 'lucide-react';
import type { CreditCardItem } from '@/lib/credit-card-types';

const R2_PUBLIC_BASE = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  'https://pub-2cc7e62dac4e483f99ea3ee1009b49a7.r2.dev'
).replace(/\/+$/, '');

function cleanText(val: string | null | undefined): string {
  return (val || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&(apos|#039|#39);/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function CreditCardsCompareView({
  allCards,
  initialSlugs,
  locale,
}: {
  allCards: CreditCardItem[];
  initialSlugs: string[];
  locale: string;
}) {
  const defaultSlugs = useMemo(() => {
    const valid = initialSlugs
      .map((s) => s.trim().toLowerCase())
      .filter((s) => allCards.some((c) => c.slug.toLowerCase() === s));
    if (valid.length > 0) return valid.slice(0, 3);
    return allCards.slice(0, 2).map((c) => c.slug);
  }, [allCards, initialSlugs]);

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(defaultSlugs);
  const [pickerSlug, setPickerSlug] = useState<string>('');

  const selectedCards = useMemo(() => {
    return selectedSlugs
      .map((slug) =>
        allCards.find((c) => c.slug.toLowerCase() === slug.toLowerCase())
      )
      .filter((c): c is CreditCardItem => Boolean(c))
      .slice(0, 3);
  }, [allCards, selectedSlugs]);

  const availableToAdd = useMemo(() => {
    return allCards.filter(
      (c) => !selectedSlugs.some((s) => s.toLowerCase() === c.slug.toLowerCase())
    );
  }, [allCards, selectedSlugs]);

  const handleAddCard = (slugToAdd: string) => {
    if (!slugToAdd || selectedSlugs.length >= 3) return;
    if (!selectedSlugs.includes(slugToAdd)) {
      setSelectedSlugs((prev) => [...prev, slugToAdd]);
    }
    setPickerSlug('');
  };

  const handleRemoveCard = (slugToRemove: string) => {
    if (selectedSlugs.length <= 1) return;
    setSelectedSlugs((prev) => prev.filter((s) => s !== slugToRemove));
  };

  const getOffsetSpend = (card: CreditCardItem) => {
    if (card.isLifetimeFree) return 0;
    if (card.feeOffsetSpend > 0) return card.feeOffsetSpend;
    const feeGst =
      card.annualFeeWithGst > 0
        ? card.annualFeeWithGst
        : Math.round((card.annualFee || 0) * 1.18);
    const rate =
      card.baseSpendUnit > 0
        ? (card.basePointsPerUnit * card.pointValueInr) / card.baseSpendUnit
        : 0;
    return rate > 0 && feeGst > 0 ? Math.ceil(feeGst / rate) : 0;
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/${locale}/credit-cards`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to All Credit Cards</span>
          </Link>

          {selectedCards.length < 3 && availableToAdd.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={pickerSlug}
                onChange={(e) => setPickerSlug(e.target.value)}
                aria-label="Select credit card to compare"
                className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="">+ Choose card to compare...</option>
                {availableToAdd.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {cleanText(c.name)} ({cleanText(c.issuerBank)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!pickerSlug}
                onClick={() => handleAddCard(pickerSlug)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#1D4ED8] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-[#1E40AF] disabled:opacity-50 dark:bg-[#2563EB]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>
          )}
        </div>

        <section className="rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#111827] sm:p-6">
          <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-2xl">
            Side-by-Side Credit Card Comparison
          </h1>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] sm:text-sm">
            Compare up to 3 cards across annual fees, break-even spend, forex markup, rewards, and transfer partners.
          </p>

          <div
            className={`mt-6 grid grid-cols-1 gap-4 ${
              selectedCards.length === 1
                ? 'md:grid-cols-1 max-w-md'
                : selectedCards.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-3'
            }`}
          >
            {selectedCards.map((card) => {
              const offset = getOffsetSpend(card);
              const imgUrl =
                card.imageUrl?.trim() ||
                (R2_PUBLIC_BASE && card.slug
                  ? `${R2_PUBLIC_BASE}/cards/${card.slug}.png`
                  : null);
              const applyHref =
                card.affiliateUrl?.trim() ||
                card.officialUrl?.trim() ||
                `/go/card/${card.id}`;

              return (
                <div
                  key={card.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-white/10 dark:bg-[#090D16]"
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-extrabold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        <span>{card.rating.toFixed(1)}</span>
                      </span>

                      {selectedCards.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCard(card.slug)}
                          aria-label={`Remove ${card.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-bold text-[#475569] hover:text-rose-600 dark:border-white/15 dark:bg-[#111827] dark:text-[#94A3B8]"
                        >
                          <X className="h-3 w-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    {imgUrl && (
                      <div className="flex h-36 w-full items-center justify-center overflow-hidden rounded-xl bg-white p-2 dark:bg-[#111827]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgUrl}
                          alt={card.name}
                          className="max-h-full max-w-full rounded-lg object-contain"
                        />
                      </div>
                    )}

                    <Link
                      href={`/${locale}/credit-cards/${card.slug}`}
                      className="mt-3 block text-base font-extrabold text-[#0F172A] hover:text-[#1D4ED8] dark:text-[#F8FAFC] dark:hover:text-[#60A5FA]"
                    >
                      {cleanText(card.name)}
                    </Link>
                    <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                      {cleanText(card.issuerBank)} &bull; {cleanText(card.cardNetwork)}
                    </p>

                    <dl className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-3 text-xs dark:border-white/10">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#475569] dark:text-[#94A3B8]">Annual Fee</dt>
                        <dd className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                          {card.isLifetimeFree || Number(card.annualFee || 0) === 0
                            ? 'Lifetime Free (₹0)'
                            : `₹${Number(card.annualFee).toLocaleString('en-IN')} + GST`}
                        </dd>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#475569] dark:text-[#94A3B8]">Break-Even Spend</dt>
                        <dd className="font-extrabold text-amber-700 dark:text-amber-300">
                          {card.isLifetimeFree
                            ? '₹0 (LTF)'
                            : offset > 0
                              ? formatInr(offset)
                              : 'N/A'}
                        </dd>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#475569] dark:text-[#94A3B8]">Waiver Spend</dt>
                        <dd className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {card.feeWaiverSpend > 0
                            ? formatInr(card.feeWaiverSpend)
                            : cleanText(card.feeWaiverLabel) || 'N/A'}
                        </dd>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#475569] dark:text-[#94A3B8]">Forex Markup</dt>
                        <dd className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {cleanText(card.forexMarkup) || '3.5% + GST'}
                        </dd>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#475569] dark:text-[#94A3B8]">Transfer Partners</dt>
                        <dd className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {card.transferPartners.length}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-3 space-y-1.5 border-t border-[#E2E8F0] pt-3 text-xs dark:border-white/10">
                      <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        Best For
                      </div>
                      <p className="text-[11px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                        {cleanText(card.bestUsedFor)}
                      </p>
                      {card.complimentaryBenefits.slice(0, 3).map((perk) => (
                        <div
                          key={perk}
                          className="flex items-center gap-1.5 text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          <span>{cleanText(perk)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 pt-2">
                    <Link
                      href={`/${locale}/credit-cards/${card.slug}`}
                      className="inline-flex items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#0F172A] transition hover:bg-slate-100 dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                    >
                      Full Review
                    </Link>
                    <a
                      href={applyHref}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#1D4ED8] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1E40AF] dark:bg-[#2563EB]"
                    >
                      <span>Apply Now</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
