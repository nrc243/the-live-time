'use client';

import { useState } from 'react';
import { ArrowRightLeft, Plane, Sparkles } from 'lucide-react';

const PROGRAMS = [
  {
    id: 'hdfc-regalia',
    name: 'HDFC Regalia Gold / Diners',
    partners: [
      { name: 'Accor Live Limitless (ALL)', ratio: 0.5, pointValueInr: 1.9 },
      { name: 'Air India Maharaja Club', ratio: 0.5, pointValueInr: 1.1 },
      { name: 'Singapore KrisFlyer', ratio: 0.5, pointValueInr: 1.4 },
    ],
  },
  {
    id: 'amex-mr',
    name: 'American Express Membership Rewards',
    partners: [
      { name: 'Marriott Bonvoy', ratio: 1.0, pointValueInr: 0.85 },
      { name: 'Virgin Atlantic Flying Club', ratio: 0.5, pointValueInr: 1.5 },
      { name: 'Qatar Airways Privilege Club', ratio: 0.5, pointValueInr: 1.45 },
    ],
  },
  {
    id: 'axis-edge',
    name: 'Axis Atlas / EDGE Miles',
    partners: [
      { name: 'Accor Live Limitless (ALL)', ratio: 2.0, pointValueInr: 1.9 },
      { name: 'Air India Maharaja Club', ratio: 2.0, pointValueInr: 1.1 },
      { name: 'ITC Green Points', ratio: 2.0, pointValueInr: 1.0 },
    ],
  },
];

export function PointsEstimator() {
  const [selectedProgramId, setSelectedProgramId] = useState(PROGRAMS[0].id);
  const [partnerIndex, setPartnerIndex] = useState(0);
  const [points, setPoints] = useState(25000);

  const activeProgram =
    PROGRAMS.find((p) => p.id === selectedProgramId) || PROGRAMS[0];
  const activePartner =
    activeProgram.partners[partnerIndex] || activeProgram.partners[0];

  const transferredMiles = Math.round(points * activePartner.ratio);
  const estimatedValueInr = Math.round(
    transferredMiles * activePartner.pointValueInr
  );

  return (
    <section
      id="points-tool"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="overflow-hidden rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Explanation */}
          <div className="flex flex-col justify-between bg-slate-900 p-8 text-white lg:col-span-5 lg:p-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-inset ring-indigo-400/30">
                <Plane className="h-3.5 w-3.5" />
                Credit Cards × Aviation Tool
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                Interactive Points Transfer Estimator
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Calculate how many airline miles or hotel points your bank
                reward balance unlocks before transferring.
              </p>
            </div>

            <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-white">
                <Sparkles className="h-4 w-4 text-amber-400" />
                Pro Tip
              </div>
              <p className="mt-1 leading-relaxed">
                Always verify award seat availability with the airline before
                initiating an irreversible bank points transfer.
              </p>
            </div>
          </div>

          {/* Right Calculator Controls */}
          <div className="p-8 lg:col-span-7 lg:p-10">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                  1. Select Card / Bank Program
                </label>
                <select
                  value={selectedProgramId}
                  onChange={(e) => {
                    setSelectedProgramId(e.target.value);
                    setPartnerIndex(0);
                  }}
                  className="mt-2 w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-[#F8FAFC] shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                >
                  {PROGRAMS.map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                  2. Transfer Partner
                </label>
                <select
                  value={partnerIndex}
                  onChange={(e) => setPartnerIndex(Number(e.target.value))}
                  className="mt-2 w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#111827] px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-[#F8FAFC] shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                >
                  {activeProgram.partners.map((partner, idx) => (
                    <option key={partner.name} value={idx}>
                      {partner.name} ({partner.ratio}:1)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Points Slider & Numeric Input */}
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                  3. Reward Points Balance
                </label>
                <input
                  type="number"
                  min={1000}
                  max={1000000}
                  step={1000}
                  value={points}
                  onChange={(e) =>
                    setPoints(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-32 rounded-lg border border-slate-300 dark:border-white/15 px-3 py-1 text-right font-mono text-sm font-bold text-slate-900 dark:text-[#F8FAFC]"
                />
              </div>
              <input
                type="range"
                min={1000}
                max={200000}
                step={1000}
                value={Math.min(points, 200000)}
                onChange={(e) => setPoints(Number(e.target.value))}
                className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
              />
            </div>

            {/* Live Calculation Output */}
            <div className="mt-7 grid grid-cols-1 gap-4 rounded-2xl bg-slate-50 dark:bg-[#090D16] p-5 ring-1 ring-slate-200/80 sm:grid-cols-3">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-300">
                  Transfer Ratio
                </span>
                <p className="mt-1 flex items-center gap-1.5 font-mono text-lg font-bold text-slate-900 dark:text-[#F8FAFC]">
                  <ArrowRightLeft className="h-4 w-4 text-indigo-600" />
                  1 : {activePartner.ratio}
                </p>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-300">
                  Partner Miles / Points
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-indigo-600">
                  {transferredMiles.toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-300">
                  Est. Redemption Value
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-emerald-600">
                  ₹{estimatedValueInr.toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}