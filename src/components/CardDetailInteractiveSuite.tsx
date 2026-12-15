'use client';

import { useMemo, useState } from 'react';
import { ArrowUpRight, Sparkles, TrendingUp, Zap } from 'lucide-react';
import type { CreditCardItem } from '@/lib/credit-card-types';

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

function formatLakhsShort(amount: number): string {
  if (amount <= 0) return '₹0';
  if (amount >= 100000) {
    const l = amount / 100000;
    return Number.isInteger(l) ? `₹${l}L` : `₹${l.toFixed(2)}L`;
  }
  return `₹${Math.round(amount / 1000)}k`;
}

function decodeHtml(val: string): string {
  return (val || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&(apos|#039|#39);/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
}

export function BreakEvenGaugePanel({ card }: { card: CreditCardItem }) {
  const [simulatedSpend, setSimulatedSpend] = useState<number>(300000);

  const metrics = useMemo(() => {
    const feeWithGst = card.isLifetimeFree
      ? 0
      : card.annualFeeWithGst > 0
        ? card.annualFeeWithGst
        : Math.round((card.annualFee || 0) * 1.18);

    const baseRatePerRupee =
      card.baseSpendUnit > 0
        ? (card.basePointsPerUnit * card.pointValueInr) / card.baseSpendUnit
        : 0;

    const accelRatePerRupee =
      card.acceleratedSpendUnit > 0
        ? (card.acceleratedPointsPerUnit * card.pointValueInr) /
          card.acceleratedSpendUnit
        : baseRatePerRupee;

    const offsetSpend = card.isLifetimeFree
      ? 0
      : card.feeOffsetSpend > 0
        ? card.feeOffsetSpend
        : baseRatePerRupee > 0 && feeWithGst > 0
          ? Math.ceil(feeWithGst / baseRatePerRupee)
          : 0;

    const earnedValue = simulatedSpend * baseRatePerRupee;
    const isWaived =
      card.isLifetimeFree ||
      (card.feeWaiverSpend > 0 && simulatedSpend >= card.feeWaiverSpend);
    const effectiveFeeCost = isWaived ? 0 : feeWithGst;
    const netValue = Math.round(earnedValue - effectiveFeeCost);

    const recoveryPct = card.isLifetimeFree
      ? 100
      : feeWithGst > 0
        ? Math.min(200, Math.round((earnedValue / feeWithGst) * 100))
        : 100;

    const isAchieved = card.isLifetimeFree || recoveryPct >= 100;
    const arcProgress = isAchieved ? 1 : Math.min(0.96, Math.max(0.08, recoveryPct / 100));

    return {
      feeWithGst,
      baseRatePerRupee,
      accelRatePerRupee,
      offsetSpend,
      earnedValue,
      isWaived,
      netValue,
      recoveryPct,
      arcProgress,
    };
  }, [card, simulatedSpend]);

  const gaugeAchieved = card.isLifetimeFree || metrics.recoveryPct >= 100;
  const gaugePercent = gaugeAchieved
    ? 100
    : Math.min(99, Math.max(4, Math.round(metrics.recoveryPct)));
  const gaugeDashOffset = Math.max(0, 100 - gaugePercent);

  return (
    <div className="space-y-4">
      {/* Top 3 Mini Metric Cards */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-white/10 dark:bg-[#090D16]">
          <div className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            Annual Fee
          </div>
          <div className="mt-1 text-xs font-extrabold text-[#0F172A] tabular-nums dark:text-[#F8FAFC] sm:text-sm">
            {card.isLifetimeFree || Number(card.annualFee || 0) === 0
              ? 'Lifetime Free'
              : `₹${Number(card.annualFee).toLocaleString('en-IN')} + GST`}
          </div>
          <div className="mt-0.5 line-clamp-1 text-[10px] text-[#475569] dark:text-[#94A3B8]">
            {card.feeWaiverSpend > 0
              ? `Waived at ${formatLakhsShort(card.feeWaiverSpend)} spend`
              : card.feeWaiverLabel || 'Standard terms'}
          </div>
        </div>

        <div className="rounded-xl border border-amber-300/80 bg-amber-50/80 p-2.5 dark:border-amber-400/30 dark:bg-amber-950/35">
          <div className="text-[10px] font-bold text-amber-800 dark:text-amber-300">
            Break-Even Spend
          </div>
          <div className="mt-1 text-xs font-black text-amber-950 tabular-nums dark:text-amber-200 sm:text-sm">
            {card.isLifetimeFree
              ? '₹0 (LTF)'
              : metrics.offsetSpend > 0
                ? formatInr(metrics.offsetSpend)
                : 'N/A'}
          </div>
          <div className="mt-0.5 line-clamp-1 text-[10px] text-amber-800/85 dark:text-amber-300/80">
            without milestones
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-white/10 dark:bg-[#090D16]">
          <div className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            Forex Markup
          </div>
          <div className="mt-1 text-xs font-extrabold text-[#0F172A] tabular-nums dark:text-[#F8FAFC] sm:text-sm">
            {decodeHtml(card.forexMarkup || '3.5% + GST')}
          </div>
          <div className="mt-0.5 line-clamp-1 text-[10px] text-[#475569] dark:text-[#94A3B8]">
            {card.forexMarkup?.trim().startsWith('0%')
              ? 'Zero forex markup'
              : 'Standard issuer rate'}
          </div>
        </div>
      </div>

      {/* Break-Even Progress Meter / Gauge */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-white/10 dark:bg-[#090D16]">
        <div className="text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
          Break-Even Progress Meter / Gauge
        </div>

        <div className="mt-3 flex flex-col items-center text-center">
          <svg
            viewBox="0 0 200 104"
            className="h-28 w-48 overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M 20 92 A 80 80 0 0 1 180 92"
              pathLength={100}
              fill="none"
              stroke="currentColor"
              strokeWidth="12"
              strokeLinecap="round"
              className="text-slate-200 dark:text-slate-800"
            />
            <path
              d="M 20 92 A 80 80 0 0 1 180 92"
              pathLength={100}
              fill="none"
              stroke={gaugeAchieved ? '#10B981' : '#F59E0B'}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="100"
              strokeDashoffset={gaugeDashOffset}
              className="transition-all duration-300"
            />
          </svg>

          <div className="-mt-12 space-y-0.5">
            <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              {card.isLifetimeFree || metrics.recoveryPct >= 100
                ? 'Fee Recovered at'
                : 'Target Break-Even'}
            </div>
            <div className="text-lg font-black text-[#0F172A] tabular-nums dark:text-[#F8FAFC] sm:text-xl">
              {card.isLifetimeFree
                ? '₹0 (Lifetime Free)'
                : metrics.offsetSpend > 0
                  ? `${formatLakhsShort(metrics.offsetSpend)} Spend`
                  : formatInr(simulatedSpend)}
            </div>
            <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              ({metrics.recoveryPct}% Offset at {formatLakhsShort(simulatedSpend)})
            </div>
          </div>

          <div className="mt-3 text-xs font-extrabold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
            {formatInr(simulatedSpend)}/yr spend
          </div>
          <div className="mt-0.5 text-xs font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            {formatInr(metrics.earnedValue)} Est. Reward Value ({metrics.recoveryPct}% Recovery)
          </div>

          <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-emerald-300/70 bg-emerald-50 px-3 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
            <span>
              {metrics.netValue >= 0
                ? `✓ Net Positive (+${formatInr(metrics.netValue)})`
                : `${formatInr(metrics.netValue)} Net vs Fee`}
            </span>
          </div>
        </div>

        {/* Interactive Slider */}
        <div className="mt-4 border-t border-[#E2E8F0] pt-3 dark:border-white/10">
          <input
            type="range"
            min={50000}
            max={1000000}
            step={25000}
            value={simulatedSpend}
            onChange={(e) => setSimulatedSpend(Number(e.target.value))}
            aria-label="Simulate annual card spend"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#1D4ED8] dark:bg-slate-700 dark:accent-[#3B82F6]"
          />
          <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            <span>₹1L</span>
            <span className="font-bold text-amber-600 dark:text-amber-300">
              {card.isLifetimeFree
                ? '₹0 LTF'
                : `${formatLakhsShort(metrics.offsetSpend)} Break-Even`}
            </span>
            <span>₹10L</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const TARGET_POINT_PRESETS = [2500, 5000, 10000, 25000, 50000];

export function SpendAndRewardEstimator({ card }: { card: CreditCardItem }) {
  const [targetPoints, setTargetPoints] = useState<number>(10000);

  const unitName = decodeHtml(card.rewardUnitName || 'Reward Points');
  const pointValue = card.pointValueInr > 0 ? card.pointValueInr : 0.25;
  const baseUnit = Math.max(1, card.baseSpendUnit || 100);
  const basePts = Math.max(0.01, card.basePointsPerUnit || 1);
  const accelUnit = Math.max(1, card.acceleratedSpendUnit || baseUnit);
  const accelPts = Math.max(0.01, card.acceleratedPointsPerUnit || basePts * 3);

  const regularSpendNeeded = Math.round((targetPoints / basePts) * baseUnit);
  const acceleratedSpendNeeded = Math.round((targetPoints / accelPts) * accelUnit);
  const estimatedValueInr = Math.round(targetPoints * pointValue);

  const baseReturnPct = ((basePts * pointValue) / baseUnit) * 100;
  const accelReturnPct = ((accelPts * pointValue) / accelUnit) * 100;

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#111827] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
            Spend &amp; Reward Estimator
          </h2>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
            See how much spend is required to earn target {unitName.toLowerCase()}
          </p>
        </div>
      </div>

      {/* Preset Point Pills */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {TARGET_POINT_PRESETS.map((preset) => {
          const active = targetPoints === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => setTargetPoints(preset)}
              className={`rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                active
                  ? 'bg-[#1D4ED8] text-white shadow-2xs dark:bg-[#3B82F6]'
                  : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {preset.toLocaleString('en-IN')}
            </button>
          );
        })}
      </div>

      {/* Target Readout + Slider */}
      <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-white/10 dark:bg-[#090D16]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
          <span className="text-[#0F172A] dark:text-[#F8FAFC]">
            {targetPoints.toLocaleString('en-IN')} {unitName}
          </span>
          <span className="text-[#1D4ED8] dark:text-[#60A5FA]">
            Est. value: {formatInr(estimatedValueInr)}
          </span>
        </div>

        <input
          type="range"
          min={1000}
          max={100000}
          step={1000}
          value={targetPoints}
          onChange={(e) => setTargetPoints(Number(e.target.value))}
          aria-label="Target reward points"
          className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#1D4ED8] dark:bg-slate-700 dark:accent-[#3B82F6]"
        />
      </div>

      {/* Two Spend Breakdown Boxes */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-white/10 dark:bg-[#090D16]">
          <div className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
            Regular Everyday Spend
          </div>
          <div className="mt-1.5 text-lg font-black text-[#0F172A] tabular-nums dark:text-[#F8FAFC] sm:text-xl">
            {formatInr(regularSpendNeeded)}
          </div>
          <p className="mt-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
            {baseReturnPct.toFixed(2)}% return rate on base spend (
            {decodeHtml(card.baseEarnLabel) || `${basePts} pts / ₹${baseUnit}`})
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-white/10 dark:bg-[#090D16]">
          <div className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
            Accelerated Partner Spend
          </div>
          <div className="mt-1.5 text-lg font-black text-[#1D4ED8] tabular-nums dark:text-[#60A5FA] sm:text-xl">
            {formatInr(acceleratedSpendNeeded)}
          </div>
          <p className="mt-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
            {accelReturnPct.toFixed(2)}% return rate on accelerated spend (
            {decodeHtml(card.acceleratedEarnLabel) || `${accelPts} pts / ₹${accelUnit}`})
          </p>
        </div>
      </div>

      {/* Bottom Fast-Track Highlights */}
      {Array.isArray(card.fastTrackWays) && card.fastTrackWays.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#E2E8F0] pt-3 text-[11px] font-semibold text-[#475569] dark:border-white/10 dark:text-[#94A3B8]">
          {card.fastTrackWays.slice(0, 3).map((way) => (
            <span key={way} className="inline-flex items-center gap-1">
              <Zap className="h-3 w-3 text-amber-500" />
              <span>{decodeHtml(way)}</span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

export function MobileStickyApplyBar({ card }: { card: CreditCardItem }) {
  const applyHref =
    card.affiliateUrl?.trim() ||
    card.officialUrl?.trim() ||
    `/go/card/${card.id}`;

  const feeText =
    card.isLifetimeFree || Number(card.annualFee || 0) === 0
      ? 'Lifetime Free (₹0)'
      : `₹${Number(card.annualFee).toLocaleString('en-IN')} + GST`;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8F0] bg-white/95 px-4 py-3 backdrop-blur-md dark:border-white/10 dark:bg-[#111827]/95 sm:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            Annual Fee
          </div>
          <div className="truncate text-xs font-extrabold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
            {feeText}
          </div>
        </div>

        <a
          href={applyHref}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
        >
          <span>Apply Now</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
