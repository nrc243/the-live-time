import type { Metadata } from 'next';
import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';

export const metadata: Metadata = {
  title: 'About Us | The Live Time',
  description:
    'Learn how The Live Time compares attraction ticket prices, tour tiers, and bank card offers across global booking platforms.',
};

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#0b1120] dark:text-slate-100">
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 shadow-xs sm:p-10">
        <span className="inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700 ring-1 ring-inset ring-orange-200">
          About The Live Time
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-3xl">
          Transparent Attraction Price &amp; Card Offer Comparison
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-base">
          <strong>The Live Time</strong> (<code>thelivetime.com</code>) is an
          independent travel and personal finance comparison platform built to
          help travelers find the best ticket prices and stackable bank or
          credit card discounts for theme parks, landmarks, museums, and tours
          worldwide.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120]/70 p-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
              1. Side-by-Side Rates
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300">
              We aggregate live ticket tiers and starting rates across major
              authorized booking platforms including Klook, Viator, and KKday
              in one clean view.
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120]/70 p-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
              2. Bank &amp; Card Savings
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300">
              We surface active promo codes and bank card offers alongside
              partner prices so you can maximize rewards and instant checkout
              discounts.
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120]/70 p-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
              3. Direct Redirection
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300">
              We never take direct bookings or add hidden markups. Clicking{' '}
              <strong>Compare &amp; Go</strong> sends you straight to your
              preferred partner platform.
            </p>
          </div>
        </div>

        <h2 className="mt-8 text-lg font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
          Follow Our Updates
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300">
          Beyond live attraction comparisons, we share daily insights on
          aviation, public transit, credit card rewards, and travel tips across
          X, Instagram, Facebook, and YouTube.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={`/${locale}`}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Explore Live Attraction Deals
          </Link>
          <Link
            href={`/${locale}/contact`}
            className="rounded-xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:bg-[#0b1120]"
          >
            Get in Touch
          </Link>
        </div>
      </div>
    </main>
  );
}