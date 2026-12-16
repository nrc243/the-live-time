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
  'mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] placeholder:text-slate-400 dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-slate-500 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20';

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
        credentials: 'same-origin', cache: 'no-store',
      });
      if (!res.ok) {
        setIsError(true);
        setStatusMsg('Admin session expired. Please sign in on the main Admin page.');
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
          credentials: 'same-origin', cache: 'no-store',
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
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-[#0F172A] shadow-xs dark:border-white/10 dark:bg-[#111827] dark:text-[#F8FAFC]">
        <h1 className="text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
          Klook Affiliate Campaign Code Manager
        </h1>
        <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
          Add verified campaign promo codes from affiliate.klook.com and match
          them only to eligible destinations &amp; attractions.
        </p>

        {!unlocked ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center dark:border-white/10 dark:bg-[#090D16]">
              <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">Klook Campaigns Requires Admin Session</h2>
              <p className="mt-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                Sign in with your admin credentials on the main Admin portal to access this section.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="../admin"
                  className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
                >
                  Go to Admin Sign-In
                </a>
                <button
                  type="button"
                  onClick={() => void loadCampaigns('')}
                  className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                >
                  Retry Session Check
                </button>
              </div>
            </div>
          ) : (
          <>
            <form onSubmit={handleSaveCampaign} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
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
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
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
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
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
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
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
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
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
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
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
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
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
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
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

            <hr className="my-6 border-[#E2E8F0] dark:border-white/10" />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Active Klook Campaign Codes ({filteredCampaigns.length} / {campaigns.length})
              </h2>
              <input
                type="search"
                value={klookSearch}
                onChange={(e) => {
                  setKlookSearch(e.target.value);
                  setKlookPage(1);
                }}
                placeholder="Search code, campaign, country, city..."
                className="w-full max-w-xs rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-medium text-[#0F172A] dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC]"
              />
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-white/10">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold tracking-wider text-[#475569] uppercase dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]">
                    <th className="px-4 py-3">Promo Code</th>
                    <th className="px-4 py-3">Campaign &amp; Note</th>
                    <th className="px-4 py-3">Expiry &amp; Clicks</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/10">
                  {pagedCampaigns.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                        No Klook promo codes match your filter.
                      </td>
                    </tr>
                  ) : (
                    pagedCampaigns.map((camp) => (
                      <tr key={camp.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/50">
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-orange-100 px-2 py-0.5 font-mono text-[11px] font-bold text-orange-800 dark:bg-orange-950 dark:text-orange-300">
                            {camp.couponCode}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{camp.title}</div>
                          
                        </td>
                        <td className="px-4 py-3 tabular-nums text-[#475569] dark:text-slate-300">
                          <div>
                            {camp.expiresAt ? 'Expires: ' + new Date(camp.expiresAt).toLocaleString() : 'No expiry set'}
                          </div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{camp.clickCount} clicks</div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {camp.couponCode ? (
                            <button
                              type="button"
                              onClick={() => handleRevoke(camp.couponCode!)}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300"
                            >
                              Revoke
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <AdminPaginationBar
              totalItems={filteredCampaigns.length}
              page={safeKlookPage}
              pageSize={klookPageSize}
              onPageChange={setKlookPage}
              onPageSizeChange={setKlookPageSize}
              itemLabel="campaigns"
            />
          </>
        )}
      </div>
    </main>
  );
}