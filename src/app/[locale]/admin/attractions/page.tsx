'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { AdminNavBar } from '@/components/AdminNavBar';
import { CURRENCY_OPTIONS } from '@/lib/currency';
import { AdminPaginationBar } from '@/components/AdminPaginationBar';
import { AdminSubHeader } from '@/components/AdminSubHeader';

const SESSION_KEY = 'tlt_admin_secret';

interface AdminDealRow {
  id: string;
  offer_id: string;
  partner_name: string;
  partner_slug: string;
  partner_type: string | null;
  ticket_tier_name: string;
  deal_price: number | null;
  currency: string;
  deal_summary: string | null;
  is_active: boolean;
  click_count: number;
  destination_url: string | null;
}

interface AdminAttractionRow {
  id: string;
  name: string;
  slug: string;
  attractionType: string;
  city: string;
  country: string;
  description: string;
  rating: string;
  isActive: boolean;
  isFeatured: boolean;
  totalClicks: number;
  deals: AdminDealRow[];
}

export default function AdminAttractionsPage() {
  const params = useParams();
  const locale = typeof params?.locale === 'string' ? params.locale : 'en';

  const [secret, setSecret] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [items, setItems] = useState<AdminAttractionRow[]>([]);
  const [search, setSearch] = useState('');
  const [attrPage, setAttrPage] = useState(1);
  const [attrPageSize, setAttrPageSize] = useState(10);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [currencyDrafts, setCurrencyDrafts] = useState<Record<string, string>>({});
  const [urlDrafts, setUrlDrafts] = useState<Record<string, string>>({});

  const loadAttractions = async (authSecret: string) => {
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/attractions', {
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

      const loaded: AdminAttractionRow[] = data.items || [];
      setItems(loaded);
      setUnlocked(true);
      sessionStorage.setItem(SESSION_KEY, authSecret);

      const nextPrices: Record<string, string> = {};
      const nextCurrencies: Record<string, string> = {};
      const nextUrls: Record<string, string> = {};

      for (const a of loaded) {
        for (const d of a.deals) {
          nextPrices[d.id] = d.deal_price !== null ? String(d.deal_price) : '';
          nextCurrencies[d.id] = d.currency || 'USD';
          nextUrls[d.id] = d.destination_url || '';
        }
      }
      setPriceDrafts(nextPrices);
      setCurrencyDrafts(nextCurrencies);
      setUrlDrafts(nextUrls);
    } catch {
      setIsError(true);
      setStatusMsg('Network error loading master attractions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      setSecret(saved);
      loadAttractions(saved);
    }
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.country.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q)
    );
  }, [items, search]);

  const handleToggleActive = async (attr: AdminAttractionRow) => {
    setSavingId(attr.id);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/attractions', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${secret}`,
        },
        body: JSON.stringify({
          attractionId: attr.id,
          isActive: !attr.isActive,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setIsError(true);
        setStatusMsg(d.error || 'Failed to toggle status.');
        return;
      }
      setItems((prev) =>
        prev.map((row) =>
          row.id === attr.id ? { ...row, isActive: !attr.isActive } : row
        )
      );
      setStatusMsg(
        `${attr.name} is now ${!attr.isActive ? 'ACTIVE' : 'HIDDEN'}.`
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveDealOverride = async (
    attrId: string,
    deal: AdminDealRow
  ) => {
    setSavingId(deal.id);
    setStatusMsg(null);
    setIsError(false);
    try {
      const rawPrice = priceDrafts[deal.id];
      const parsedPrice =
        rawPrice !== undefined && rawPrice.trim() !== ''
          ? Number(rawPrice)
          : null;
      const chosenCurrency = currencyDrafts[deal.id] || deal.currency || 'USD';
      const chosenUrl = urlDrafts[deal.id] || deal.destination_url || '';

      const res = await fetch('/api/admin/attractions', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${secret}`,
        },
        body: JSON.stringify({
          attractionId: attrId,
          dealId: deal.id,
          offerId: deal.offer_id,
          overridePrice: parsedPrice,
          overrideCurrency: chosenCurrency,
          destinationUrl: chosenUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Failed to save override.');
        return;
      }

      setItems((prev) =>
        prev.map((row) => {
          if (row.id !== attrId) return row;
          return {
            ...row,
            deals: row.deals.map((d) =>
              d.id === deal.id
                ? {
                    ...d,
                    deal_price: parsedPrice,
                    currency: chosenCurrency,
                    partner_type:
                      parsedPrice !== null ? 'manual' : d.partner_type,
                    destination_url: chosenUrl || d.destination_url,
                  }
                : d
            ),
          };
        })
      );
      setStatusMsg(
        `Saved ${deal.partner_name} deal for attraction (manual override hides Viator benchmark label).`
      );
    } finally {
      setSavingId(null);
    }
  };

  const attrTotalPages = Math.max(1, Math.ceil(filtered.length / attrPageSize));
  const safeAttrPage = Math.min(attrPage, attrTotalPages);
  const pagedAttractions = filtered.slice((safeAttrPage - 1) * attrPageSize, safeAttrPage * attrPageSize);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <AdminSubHeader locale={locale} currentSection="attractions" publicHref={'/' + locale + '/attractions'} />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xs sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 ring-1 ring-inset ring-indigo-200">
              Master Catalog &bull; Price Override
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
              Attractions Master Data
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Toggle attraction visibility, overwrite benchmark/deal prices
              (hiding the Viator benchmark caption), and verify deep links.
            </p>
          </div>

          {unlocked && (
            <button
              type="button"
              onClick={() => loadAttractions(secret)}
              className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
            >
              Refresh List
            </button>
          )}
        </div>

        {!unlocked ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadAttractions(secret);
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
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              {loading ? 'Unlocking...' : 'Unlock Attractions'}
            </button>
          </form>
        ) : (
          <>
            <div className="mt-6 space-y-4">
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-white/10">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold tracking-wider text-[#475569] uppercase dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]">
                      <th className="px-4 py-3">Attraction &amp; Location</th>
                      <th className="px-4 py-3">Visibility</th>
                      <th className="px-4 py-3">Partner Deal Overrides</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/10">
                    {pagedAttractions.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                          No attractions match your current search.
                        </td>
                      </tr>
                    ) : (
                      pagedAttractions.map((attr) => (
                        <tr key={attr.id} className="align-top hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/50">
                          <td className="px-4 py-3">
                            <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{attr.name}</div>
                            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                              {[attr.city, attr.country].filter(Boolean).join(', ') || 'Global'}
                            </div>
                            {attr.description ? (
                              <p className="mt-1 line-clamp-2 max-w-xs text-[11px] text-[#475569] dark:text-[#94A3B8]">
                                {attr.description}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              disabled={savingId === attr.id}
                              onClick={() => handleToggleActive(attr)}
                              className={
                                attr.isActive
                                  ? 'rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-emerald-700'
                                  : 'rounded-xl bg-slate-200 px-3 py-1.5 text-[11px] font-extrabold text-slate-700 transition hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300'
                              }
                            >
                              {attr.isActive ? 'Active (Live)' : 'Hidden (Off)'}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            {attr.deals.length === 0 ? (
                              <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">No partner deals</span>
                            ) : (
                              <div className="space-y-2">
                                {attr.deals.map((deal) => (
                                  <div
                                    key={deal.id}
                                    className="grid grid-cols-1 gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 sm:grid-cols-12 sm:items-end dark:border-white/10 dark:bg-[#090D16]"
                                  >
                                    <div className="sm:col-span-3">
                                      <div className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">{deal.partner_name}</div>
                                      <div className="truncate text-[11px] text-[#475569] dark:text-[#94A3B8]">{deal.ticket_tier_name}</div>
                                      {deal.partner_type === 'manual' ? (
                                        <span className="mt-0.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                          Manual Override
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="sm:col-span-2">
                                      <label className="block text-[10px] font-bold uppercase text-[#475569] dark:text-[#94A3B8]">Price</label>
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={priceDrafts[deal.id] ?? ''}
                                        onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [deal.id]: e.target.value }))}
                                        className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 font-mono text-xs text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                                      />
                                    </div>
                                    <div className="sm:col-span-2">
                                      <label className="block text-[10px] font-bold uppercase text-[#475569] dark:text-[#94A3B8]">Currency</label>
                                      <select
                                        value={currencyDrafts[deal.id] ?? deal.currency}
                                        onChange={(e) => setCurrencyDrafts((prev) => ({ ...prev, [deal.id]: e.target.value }))}
                                        className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                                      >
                                        {CURRENCY_OPTIONS.map((c) => (
                                          <option key={c.code} value={c.code}>
                                            {c.code}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="sm:col-span-3">
                                      <label className="block text-[10px] font-bold uppercase text-[#475569] dark:text-[#94A3B8]">URL (https)</label>
                                      <input
                                        type="url"
                                        value={urlDrafts[deal.id] ?? ''}
                                        onChange={(e) => setUrlDrafts((prev) => ({ ...prev, [deal.id]: e.target.value }))}
                                        placeholder='https://...'
                                        className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-xs text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                                      />
                                    </div>
                                    <div className="flex justify-end sm:col-span-2">
                                      <button
                                        type="button"
                                        disabled={savingId === deal.id}
                                        onClick={() => handleSaveDealOverride(attr.id, deal)}
                                        className="w-full rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
                                      >
                                        {savingId === deal.id ? 'Saving...' : 'Save Deal'}
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <AdminPaginationBar
                totalItems={filtered.length}
                page={safeAttrPage}
                pageSize={attrPageSize}
                onPageChange={setAttrPage}
                onPageSizeChange={setAttrPageSize}
                itemLabel="attractions"
              />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
