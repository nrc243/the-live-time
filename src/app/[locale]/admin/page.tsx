'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminNavBar } from '@/components/AdminNavBar';

const SESSION_KEY = 'tlt_admin_secret';

interface AdminSummary {
  articlesCount: number;
  aircraftsCount: number;
  loungesCount: number;
  airlinesCount: number;
  creditCardsCount: number;
  affiliatePicksCount: number;
  activeOffersCount: number;
}

export default function AdminDashboardHubPage() {
  const params = useParams();
  const locale = typeof params?.locale === 'string' ? params.locale : 'en';

  const [secret, setSecret] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncingKkday, setSyncingKkday] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const loadSummary = async (authSecret: string) => {
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/aviation', {
        headers: { Authorization: `Bearer ${authSecret}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Invalid CRON_SECRET.');
        setUnlocked(false);
        sessionStorage.removeItem(SESSION_KEY);
        return;
      }
      setSummary(data.summary || null);
      setUnlocked(true);
      sessionStorage.setItem(SESSION_KEY, authSecret);
    } catch {
      setIsError(true);
      setStatusMsg('Failed to connect to admin API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      setSecret(saved);
      loadSummary(saved);
    }
  }, []);

  const handleTriggerKkdaySync = async () => {
    setSyncingKkday(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/sync/kkday', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secret}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'KKday sync failed.');
      } else {
        setStatusMsg(
          `KKday sync complete: ${data.synced} attractions updated (${data.newlyGeneratedLinks} new links generated).`
        );
        loadSummary(secret);
      }
    } catch {
      setIsError(true);
      setStatusMsg('Network error triggering KKday sync.');
    } finally {
      setSyncingKkday(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <AdminNavBar locale={locale} />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700 ring-1 ring-inset ring-orange-200">
              The Live Time &bull; Control Center
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
              Backend Data Management Hub
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Central workspace to manage Aviation content, Affiliate Picks,
              Klook promo campaigns, and partner feed sync jobs.
            </p>
          </div>

          {unlocked && (
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem(SESSION_KEY);
                setSecret('');
                setUnlocked(false);
              }}
              className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
            >
              Lock Admin Session
            </button>
          )}
        </div>

        {!unlocked ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadSummary(secret);
            }}
            className="mt-6 flex max-w-xl flex-wrap items-end gap-3"
          >
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-700">
                Admin Secret (CRON_SECRET)
              </label>
              <input
                type="password"
                required
                placeholder="Paste CRON_SECRET from .env.local"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
            >
              {loading ? 'Unlocking...' : 'Unlock All Managers'}
            </button>
          </form>
        ) : (
          <>
            {/* Quick Stat Strip */}
            {summary && (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {[
                  { label: 'Articles', val: summary.articlesCount },
                  { label: 'Aircrafts', val: summary.aircraftsCount },
                  { label: 'Lounges', val: summary.loungesCount },
                  { label: 'Airlines', val: summary.airlinesCount },
                  { label: 'Airline Cards', val: summary.creditCardsCount },
                  { label: 'Affiliate Picks', val: summary.affiliatePicksCount },
                  { label: 'Attraction Offers', val: summary.activeOffersCount },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 text-center"
                  >
                    <div className="text-xl font-black text-slate-900 tabular-nums">
                      {stat.val}
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Primary Backend Management Cards */}
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
              {/* Credit Cards & Affiliate Links CMS */}
              <div className="flex flex-col justify-between rounded-2xl border border-sky-200 bg-sky-50/40 p-5">
                <div>
                  <span className="rounded-md bg-sky-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    Credit Cards
                  </span>
                  <h2 className="mt-2.5 text-base font-extrabold text-slate-900">
                    Credit Cards &amp; Affiliate Links
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Add or edit Indian credit cards, fees, waivers, forex markups, active/draft status, and affiliate application URLs.
                  </p>
                </div>
                <Link
                  href={`/${locale}/admin/credit-cards`}
                  className="mt-5 inline-flex items-center justify-center rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-sky-700"
                >
                  Open Credit Cards Manager &rarr;
                </Link>
              </div>
              {/* Banking & Savings Affiliate CMS */}
              <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
                <div>
                  <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    Banking &amp; Savings
                  </span>
                  <h2 className="mt-2.5 text-base font-extrabold text-slate-900">
                    Savings Accounts &amp; Banks
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Paste savings account affiliate links, update interest rates, hero products, product suites, and bank trivia.
                  </p>
                </div>
                <Link
                  href={`/${locale}/admin/banking`}
                  className="mt-5 inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700"
                >
                  Open Banking Manager &rarr;
                </Link>
              </div>
              {/* 1. Aviation CMS */}
              <div className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5">
                <div>
                  <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    Aviation CMS
                  </span>
                  <h2 className="mt-2.5 text-base font-extrabold text-slate-900">
                    Aviation Content &amp; Directories
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Write and publish Aviation Articles, edit Aircraft specs,
                    add Airport Lounges, update Country-wise Airlines, and
                    curate Airline Credit Cards.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-indigo-800">
                    <Link href={`/${locale}/admin/aviation?tab=articles`} className="rounded bg-white px-2 py-0.5 ring-1 ring-indigo-200 hover:bg-indigo-100">
                      Articles
                    </Link>
                    <Link href={`/${locale}/admin/aviation?tab=aircrafts`} className="rounded bg-white px-2 py-0.5 ring-1 ring-indigo-200 hover:bg-indigo-100">
                      Aircrafts
                    </Link>
                    <Link href={`/${locale}/admin/aviation?tab=lounges`} className="rounded bg-white px-2 py-0.5 ring-1 ring-indigo-200 hover:bg-indigo-100">
                      Lounges
                    </Link>
                    <Link href={`/${locale}/admin/aviation?tab=airlines`} className="rounded bg-white px-2 py-0.5 ring-1 ring-indigo-200 hover:bg-indigo-100">
                      Airlines
                    </Link>
                    <Link href={`/${locale}/admin/aviation?tab=credit_cards`} className="rounded bg-white px-2 py-0.5 ring-1 ring-indigo-200 hover:bg-indigo-100">
                      Airline Cards
                    </Link>
                  </div>
                </div>

                <Link
                  href={`/${locale}/admin/aviation`}
                  className="mt-5 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-indigo-700"
                >
                  Open Aviation Manager &rarr;
                </Link>
              </div>

              {/* 2. Affiliate Picks Manager */}
              <div className="flex flex-col justify-between rounded-2xl border border-orange-200 bg-orange-50/40 p-5">
                <div>
                  <span className="rounded-md bg-orange-500 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    Affiliate Links
                  </span>
                  <h2 className="mt-2.5 text-base font-extrabold text-slate-900">
                    Affiliate Picks Catalog
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Add, edit, or hide category-wise affiliate links (Travel
                    Gear, eSIMs, Credit Cards, Forex, Tech) displayed under the
                    public Affiliate Picks menu.
                  </p>
                </div>

                <Link
                  href={`/${locale}/admin/picks`}
                  className="mt-5 inline-flex items-center justify-center rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-orange-600"
                >
                  Open Affiliate Picks Manager &rarr;
                </Link>
              </div>

              {/* 3. Klook Campaign Promo Codes */}
              <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
                <div>
                  <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    Attraction Deals
                  </span>
                  <h2 className="mt-2.5 text-base font-extrabold text-slate-900">
                    Klook Promo Campaigns
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Apply or revoke destination-specific Klook promo codes across
                    eligible attraction cards on the main comparison feed.
                  </p>
                </div>

                <Link
                  href={`/${locale}/admin/klook`}
                  className="mt-5 inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700"
                >
                  Open Klook Campaign Manager &rarr;
                </Link>
              </div>
              {/* Attractions & Passes Manager */}
              <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
                <div>
                  <span className="rounded-md bg-amber-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    Attractions &amp; Passes
                  </span>
                  <h2 className="mt-2.5 text-base font-extrabold text-slate-900">
                    Attractions &amp; Pass Offers
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Manage attraction listings, pass pricing, availability status, and partner offer rows.
                  </p>
                </div>
                <Link
                  href={`/${locale}/admin/attractions`}
                  className="mt-5 inline-flex items-center justify-center rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-amber-700"
                >
                  Open Attractions Manager &rarr;
                </Link>
              </div>
            </div>

            {/* Partner Sync & Quick Operations */}
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Partner Feed Sync &amp; Quick Tools
                  </h3>
                  <p className="text-xs text-slate-500">
                    Run on-demand partner link generation without opening a
                    terminal.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={syncingKkday}
                    onClick={handleTriggerKkdaySync}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {syncingKkday
                      ? 'Syncing KKday Links...'
                      : 'Sync KKday Attraction Links'}
                  </button>
                  <a
                    href="/sitemap.xml"
                    target="_blank"
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    View Sitemap.xml
                  </a>
                </div>
              </div>
            </div>
          </>
        )}

        {statusMsg && (
          <div
            className={`mt-5 rounded-xl border px-4 py-3 text-xs font-semibold ${
              isError
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {statusMsg}
          </div>
        )}
      </div>
    </main>
  );
}