'use client';

import { useEffect, useMemo, useState } from 'react';
import { Calculator, Flame, Gauge, Sparkles, Zap } from 'lucide-react';
import type { CreditCardItem } from '@/lib/credit-card-types';

const TARGET_PRESETS = [2500, 5000, 10000, 25000, 50000];

function formatInr(val: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.ceil(val));
}

export function CardRewardCalculator({ card }: { card: CreditCardItem }) {
  const isCashbackCard =
    card.rewardUnitName.toLowerCase().includes('cashback') &&
    card.pointValueInr >= 1;

  const defaultTarget = isCashbackCard ? 2500 : 10000;
  const minTarget = isCashbackCard ? 500 : 1000;
  const maxTarget = isCashbackCard ? 50000 : 100000;
  const stepTarget = isCashbackCard ? 500 : 1000;

  const [targetRewards, setTargetRewards] = useState<number>(defaultTarget);

  useEffect(() => {
        window.setTimeout(() => {
      setTargetRewards(defaultTarget);
    }, 0);
  }, [card.slug, defaultTarget]);

  const calculation = useMemo(() => {
    const safeBaseUnit = Math.max(1, Number(card.baseSpendUnit) || 1);
    const safeBasePts =
      Number(card.basePointsPerUnit) > 0 ? Number(card.basePointsPerUnit) : 1;
    const safeAccUnit = Math.max(1, Number(card.acceleratedSpendUnit) || 1);
    const safeAccPts =
      Number(card.acceleratedPointsPerUnit) > 0
        ? Number(card.acceleratedPointsPerUnit)
        : 1;
    const safePointValue =
      Number(card.pointValueInr) >= 0 ? Number(card.pointValueInr) : 0;

    const regularSpend = (targetRewards / safeBasePts) * safeBaseUnit;
    const acceleratedSpend = (targetRewards / safeAccPts) * safeAccUnit;
    const estimatedValueInr = targetRewards * safePointValue;

    return {
      regularSpend,
      acceleratedSpend,
      estimatedValueInr,
    };
  }, [targetRewards, card]);

  const baseLabelText =
    card.baseEarnLabel?.trim() || 'Standard base earn rate per issuer terms';
  const acceleratedLabelText =
    card.acceleratedEarnLabel?.trim() ||
    'Accelerated partner earn rate per issuer terms';

  return (
    <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-slate-50 dark:from-[#111827] dark:via-[#111827] dark:to-[#090D16] p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 dark:text-indigo-300 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
          <Calculator className="h-3.5 w-3.5" />
          <span>Interactive Spend-to-Reward Calculator</span>
        </div>

        <span className="rounded-lg bg-white dark:bg-[#111827] px-3 py-1 text-xs font-bold text-slate-800 dark:text-[#F8FAFC] dark:text-slate-100 ring-1 ring-inset ring-slate-200">
          Est. Redemption Value:{' '}
          <strong className="text-emerald-700">
            {formatInr(calculation.estimatedValueInr)}
          </strong>{' '}
          (1 {card.rewardUnitName.replace(/s$/, '')} â‰ˆ ₹
          {card.pointValueInr.toFixed(2)})
        </span>
      </div>

      <h2 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC] sm:text-2xl">
        How much do you need to spend to earn{' '}
        <span className="text-indigo-700">
          {targetRewards.toLocaleString('en-IN')} {card.rewardUnitName}
        </span>
        ?
      </h2>

      {/* Slider + Presets */}
      <div className="mt-4 rounded-xl border border-slate-200/90 bg-white dark:bg-[#111827] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
          <span>
            Target {card.rewardUnitName}:{' '}
            <strong className="text-base text-slate-900 dark:text-[#F8FAFC]">
              {targetRewards.toLocaleString('en-IN')}
            </strong>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {TARGET_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTargetRewards(Math.min(maxTarget, Math.max(minTarget, preset)))}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  targetRewards === preset
                    ? 'bg-blue-600 dark:text-indigo-300 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
                }`}
              >
                {preset.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>

        <input
          type="range"
          min={minTarget}
          max={maxTarget}
          step={stepTarget}
          value={targetRewards}
          onChange={(e) => setTargetRewards(Number(e.target.value))}
          aria-label={`Target ${card.rewardUnitName}`}
          className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-indigo-200 accent-indigo-600"
        />
      </div>

      {/* 3 Ways Breakdown: Regular Spend, Accelerated Spend & Fast-Track */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 1. Regular Spend */}
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] dark:text-slate-300">
            <Gauge className="h-4 w-4 text-slate-700 dark:text-slate-200" />
            <span>1. Regular Everyday Spend</span>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-[#F8FAFC] tabular-nums">
            {formatInr(calculation.regularSpend)}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Based on standard earn rate: <strong>{baseLabelText}</strong>
          </p>
        </div>

        {/* 2. Accelerated Spend */}
        <div className="rounded-xl border border-emerald-300 bg-emerald-50/60 p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
            <Zap className="h-4 w-4 text-emerald-600" />
            <span>2. Accelerated Partner Spend</span>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700 tabular-nums">
            {formatInr(calculation.acceleratedSpend)}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            Based on top multiplier:{' '}
            <strong>{acceleratedLabelText}</strong>
          </p>
        </div>
      </div>

      {/* 3. Fast-Track Ways */}
      {card.fastTrackWays.length > 0 && (
        <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 dark:bg-orange-950/70/60 p-4">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-orange-800 dark:text-orange-200">
            <Flame className="h-4 w-4 text-orange-600" />
            <span>3. Fast-Track Ways to Earn Faster</span>
          </div>
          <ul className="mt-2.5 space-y-2">
            {card.fastTrackWays.map((tip) => (
              <li
                key={tip}
                className="flex items-start gap-2 text-xs leading-relaxed text-slate-800 dark:text-[#F8FAFC] dark:text-slate-100"
              >
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-500" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
