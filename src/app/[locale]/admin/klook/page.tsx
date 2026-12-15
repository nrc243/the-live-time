'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { AdminPaginationBar } from '@/components/AdminPaginationBar';
import { AdminSubHeader } from '@/components/AdminSubHeader';

interface ActiveCampaign {
  id: string;
  title: string;
  couponCode: string | null;
  destinationUrl: string;
  expiresAt: string | null;
  lastVerifiedAt: string;
  clickCount: number;
}

const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 [color-scheme:light] focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20';

// locale helper
const _placeholder = '';
export default function KlookCampaignAdminPage() {
  
  const routeParams = useParams();
  const locale = typeof routeParams?.locale === 'string' ? routeParams.locale : 'en';
const [secret, setSecret] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [campaigns, setCampaigns] = useState<ActiveCampaign[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [affiliateUrl, setAffiliateUrl] = useState('https://www.klook.com/');
  const [targetCountries, setTargetCountries] = useState('');
  const [targetCities, setTargetCities] = useState('');
  const [excludedKeywords, setExcludedKeywords] = useState(
    'Universal Studios, Disneyland, DisneySea, JR Pass, teamLab'
  );
  const [summaryNote, setSummaryNote] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [klookSearch, setKlookSearch] = useState('');
  const [klookPage, setKlookPage] = useState(1);
  const [klookPageSize, setKlookPageSize] = useState(10);

  const loadCampaigns = async (authSecret: string) => {
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/klook-campaigns', {
        headers: { Authorization: `Bearer ${authSecret}` },
      });
      if (!res.ok) {
        setIsError(true);
        setStatusMsg('Invalid CRON_SECRET.');
        setUnlocked(false);
        return;
      }
      const data = await res.json();
      setCampaigns(data.campaigns || []);
      setUnlocked(true);
    } catch {
      setIsError(true);
      setStatusMsg('Failed to connect to admin API.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);

    try {
      const res = await fetch('/api/admin/klook-campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${secret}`,
        },
        body: JSON.stringify({
          code,
          title: title || `Klook Promo (${code.toUpperCase()})`,
          affiliateUrl,
          targetCountries: targetCountries
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          targetCities: targetCities
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          excludedKeywords: excludedKeywords
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          summaryNote,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Failed to save campaign.');
        return;
      }

      setCampaigns(data.campaigns || []);
      setCode('');
      setTitle('');
      setSummaryNote('');
      setIsError(false);
      setStatusMsg(
        `Saved! Applied promo code to ${data.updatedDeals} eligible Klook attraction deal(s).`
      );
    } catch {
      setIsError(true);
      setStatusMsg('Error saving Klook campaign.');
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (promoCode: string) => {
    setLoading(true);
    setIsError(false);
    try {
      const res = await fetch(
        `/api/admin/klook-campaigns?code=${encodeURIComponent(promoCode)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${secret}` },
        }
      );
      const data = await res.json();
      if (res.ok) {
        setCampaigns(data.campaigns || []);
        setStatusMsg(`Revoked ${promoCode} from all Klook deals.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredCampaigns = campaigns.filter((c) => {
    const q = klookSearch.trim().toLowerCase();
    if (!q) return true;
    return [c.title, c.couponCode, c.destinationUrl, c.expiresAt, c.lastVerifiedAt, c.clickCount]
      .flat()
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
  const klookTotalPages = Math.max(1, Math.ceil(filteredCampaigns.length / klookPageSize));
  const safeKlookPage = Math.min(klookPage, klookTotalPages);
  const pagedCampaigns = filteredCampaigns.slice((safeKlookPage - 1) * klookPageSize, safeKlookPage * klookPageSize);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <AdminSubHeader locale={locale} currentSection="klook" publicHref={'/' + locale + '/klook'} />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xs">
        <h1 className="text-xl font-extrabold text-slate-900">
          Klook Affiliate Campaign Code Manager
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          Add verified campaign promo codes from affiliate.klook.com and match
          them only to eligible destinations &amp; attractions.
        </p>

        {!unlocked ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadCampaigns(secret);
            }}
            className="mt-5 flex flex-wrap items-end gap-3"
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
                className={INPUT_CLASS}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
            >
              {loading ? 'Checking...' : 'Unlock Manager'}
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={handleSaveCampaign} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Klook Promo Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. YRENDMSTB"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className={`${INPUT_CLASS} font-mono uppercase`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Campaign Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mahanakhon SkyWalk Ticket in Bangkok 20%"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Target Countries (comma-separated, blank = all)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Thailand, Vietnam, Singapore"
                    value={targetCountries}
                    onChange={(e) => setTargetCountries(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Target Cities (comma-separated, blank = all)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bangkok, Da Nang, Singapore"
                    value={targetCities}
                    onChange={(e) => setTargetCities(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Excluded Attractions (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={excludedKeywords}
                    onChange={(e) => setExcludedKeywords(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Expiry Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Klook Affiliate Redirect URL
                  </label>
                  <input
                    type="url"
                    required
                    value={affiliateUrl}
                    onChange={(e) => setAffiliateUrl(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Deal Terms Note (shown on card)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 20% off • Valid on eligible activities"
                    value={summaryNote}
                    onChange={(e) => setSummaryNote(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                {loading ? 'Applying...' : 'Save & Match Eligible Klook Deals'}
              </button>
            </form>

            {statusMsg && (
              <div
                className={`mt-4 rounded-xl border px-4 py-3 text-xs font-semibold ${
                  isError
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {statusMsg}
              </div>
            )}

            <hr className="my-6 border-slate-200" />

            <h2 className="text-sm font-bold text-slate-900">
              Active Klook Campaign Codes ({campaigns.length})
            </h2>
            <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {campaigns.length === 0 ? (
                <p className="p-4 text-xs text-slate-500">
                  No active Klook promo codes configured yet.
                </p>
              ) : (
                pagedCampaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div>
                      <span className="rounded bg-orange-100 px-2 py-0.5 font-mono font-bold text-orange-800">
                        {camp.couponCode}
                      </span>
                      <span className="ml-2 font-semibold text-slate-900">
                        {camp.title}
                      </span>
                      <div className="mt-1 text-slate-500">
                        {camp.expiresAt
                          ? `Expires: ${new Date(camp.expiresAt).toLocaleString()}`
                          : 'No expiry set'}{' '}
                        • {camp.clickCount} clicks
                      </div>
                    </div>

                    {camp.couponCode && (
                      <button
                        type="button"
                        onClick={() => handleRevoke(camp.couponCode!)}
                        className="rounded-lg bg-rose-50 px-3 py-1.5 font-bold text-rose-700 hover:bg-rose-100"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}