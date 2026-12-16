'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminNavBar } from '@/components/AdminNavBar';
import type { BankingInstitutionItem } from '@/lib/banking-types';
import { AdminPaginationBar } from '@/components/AdminPaginationBar';
import { AdminSubHeader } from '@/components/AdminSubHeader';

const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] placeholder:text-slate-400 dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-slate-500 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20';


const BANK_CATEGORIES = [
  'Public Sector Bank',
  'Private Bank',
  'Neo Bank',
  'Small Finance Bank',
  'Payments Bank',
  'Co-operative Bank',
  'Foreign Bank',
];

export default function BankingAdminManagerPage() {
  const params = useParams();
  const locale = typeof params?.locale === 'string' ? params.locale : 'en';

  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const [banks, setBanks] = useState<BankingInstitutionItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bankSearch, setBankSearch] = useState('');
  const [bankCatFilter, setBankCatFilter] = useState('all');
  const [bankPage, setBankPage] = useState(1);
  const [bankPageSize, setBankPageSize] = useState(10);
  const [formState, setFormState] = useState<Record<string, unknown>>({});

  const setField = (key: string, value: unknown) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
  };

  const resetForm = () => {
    setEditingId(null);
    setFormState({
      name: '',
      slug: '',
      bankCategory: 'Private Bank',
      isScheduled: true,
      isDigitalOnly: false,
      isZeroBalance: false,
      headOffice: 'Mumbai, Maharashtra',
      approxCustomers: '',
      branchesCount: 0,
      branchesDisplay: '',
      foundedYear: '',
      rating: '4.5',
      interestRateMax: '6.50',
      interestRateLabel: 'Up to 6.50% p.a.',
      minBalanceAmount: 0,
      minBalanceLabel: '₹0 (Zero Balance)',
      heroProductName: '',
      heroProductSummary: '',
      heroProductPerks: '',
      productsOffered: '',
      keyHighlights: '',
      bankTrivia: '',
      logoUrl: '',
      websiteUrl: '',
      affiliateUrl: '',
      badgeText: '',
      sortOrder: 0,
      isFeatured: false,
      isActive: true,
    });
  };

  const loadBanks = async (authSecret: string) => {
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/banking', {
        credentials: 'same-origin', cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Admin session expired. Please sign in on the main Admin page.');
        setUnlocked(false);
        return;
      }
      setBanks(Array.isArray(data.banks) ? data.banks : []);
      setUnlocked(true);
            resetForm();
    } catch {
      setIsError(true);
      setStatusMsg('Failed to connect to Banking Admin API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetch('/api/admin/auth/session', { credentials: 'same-origin', cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => { if (d?.authenticated) { setUnlocked(true); void loadBanks(''); } })
          .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);

    try {
      const res = await fetch('/api/admin/banking', {
        method: editingId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
                  },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          data: formState,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Failed to save bank record.');
        return;
      }
      setBanks(Array.isArray(data.banks) ? data.banks : []);
      setStatusMsg(editingId ? 'Bank updated!' : 'Bank added and published!');
      resetForm();
    } catch {
      setIsError(true);
      setStatusMsg('Network error saving bank record.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}" permanently?`)) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/banking?id=${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          credentials: 'same-origin', cache: 'no-store',
        }
      );
      const data = await res.json();
      if (res.ok) {
        setBanks(Array.isArray(data.banks) ? data.banks : []);
        if (editingId === id) resetForm();
        setStatusMsg(`Deleted "${name}".`);
        setIsError(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredBanks = banks.filter((b) => {
    if (bankCatFilter !== 'all' && b.bankCategory !== bankCatFilter) return false;
    const q = bankSearch.trim().toLowerCase();
    if (!q) return true;
    return [b.name, b.slug, b.headOffice, b.bankCategory, b.heroProductName]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
  const bankTotalPages = Math.max(1, Math.ceil(filteredBanks.length / bankPageSize));
  const safeBankPage = Math.min(bankPage, bankTotalPages);
  const pagedBanks = filteredBanks.slice((safeBankPage - 1) * bankPageSize, safeBankPage * bankPageSize);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <AdminSubHeader locale={locale} currentSection="banking" publicHref={'/' + locale + '/banking'} />

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-[#0F172A] shadow-xs dark:border-white/10 dark:bg-[#111827] dark:text-[#F8FAFC]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Banking &amp; Savings Affiliate Manager ({banks.length})
            </h1>
            <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
              Manage banks, savings interest rates, hero products, product
              lists, bank trivia, and tracked affiliate URLs.
            </p>
          </div>
          <Link
            href={`/${locale}/banking`}
            target="_blank"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:hover:bg-[#1E293B]"
          >
            View Live Banking Page &rarr;
          </Link>
        </div>

        {!unlocked ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center dark:border-white/10 dark:bg-[#090D16]">
              <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">Banking CMS Requires Admin Session</h2>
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
                  onClick={() => void loadBanks('')}
                  className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                >
                  Retry Session Check
                </button>
              </div>
            </div>
          ) : (
          <>
            <form
              onSubmit={handleSave}
              className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-white/10 dark:bg-[#090D16]"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  {editingId ? 'Edit Bank & Affiliate Link' : 'Add New Bank'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs font-bold text-orange-600 hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Bank Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={String(formState.name || '')}
                    onChange={(e) => setField('name', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Bank Category *
                  </label>
                  <select
                    value={String(formState.bankCategory || 'Private Bank')}
                    onChange={(e) => setField('bankCategory', e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {BANK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Head Office *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Mumbai, Maharashtra"
                    value={String(formState.headOffice || '')}
                    onChange={(e) => setField('headOffice', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Approx. Customers
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 5.1 Crore+"
                    value={String(formState.approxCustomers || '')}
                    onChange={(e) => setField('approxCustomers', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Branches Display Label
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 1,950+ Branches or 100% Digital"
                    value={String(formState.branchesDisplay || '')}
                    onChange={(e) => setField('branchesDisplay', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Branches #
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={Number(formState.branchesCount || 0)}
                      onChange={(e) => setField('branchesCount', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Rating (1-5)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      max={5}
                      value={String(formState.rating || '4.5')}
                      onChange={(e) => setField('rating', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Max Interest Rate % (for Calculator) *
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    required
                    value={String(formState.interestRateMax || '6.50')}
                    onChange={(e) => setField('interestRateMax', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Interest Rate Display Label *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Up to 7.25% p.a."
                    value={String(formState.interestRateLabel || '')}
                    onChange={(e) =>
                      setField('interestRateLabel', e.target.value)
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Min Bal ₹
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={Number(formState.minBalanceAmount || 0)}
                      onChange={(e) =>
                        setField('minBalanceAmount', e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Min Bal Label
                    </label>
                    <input
                      type="text"
                      value={String(formState.minBalanceLabel || '')}
                      onChange={(e) =>
                        setField('minBalanceLabel', e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Affiliate Destination URL (HTTPS — Primary CTA)
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={String(formState.affiliateUrl || '')}
                    onChange={(e) => setField('affiliateUrl', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Official Website Fallback (HTTPS)
                  </label>
                  <input
                    type="url"
                    placeholder="https://www..."
                    value={String(formState.websiteUrl || '')}
                    onChange={(e) => setField('websiteUrl', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Hero / Featured Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kotak 811 Digital Zero-Balance Savings Account"
                    value={String(formState.heroProductName || '')}
                    onChange={(e) => setField('heroProductName', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Brand Logo URL (HTTPS)
                  </label>
                  <input
                    type="url"
                    value={String(formState.logoUrl || '')}
                    onChange={(e) => setField('logoUrl', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Hero Product Summary
                  </label>
                  <input
                    type="text"
                    value={String(formState.heroProductSummary || '')}
                    onChange={(e) =>
                      setField('heroProductSummary', e.target.value)
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Products Offered (One per line: Category | Product Name | Highlight | Optional Affiliate URL)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Savings Account | Kotak 811 Zero-Balance | ₹0 minimum balance with virtual card&#10;Credit Cards | Kotak White Card | Travel & lounge rewards"
                    value={String(formState.productsOffered || '')}
                    onChange={(e) => setField('productsOffered', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Key Highlights (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={String(formState.keyHighlights || '')}
                    onChange={(e) => setField('keyHighlights', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Bank Trivia / Unique Story
                  </label>
                  <textarea
                    rows={2}
                    value={String(formState.bankTrivia || '')}
                    onChange={(e) => setField('bankTrivia', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#334155] dark:text-slate-300">
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={formState.isScheduled !== false}
                      onChange={(e) =>
                        setField('isScheduled', e.target.checked)
                      }
                      className="h-4 w-4 rounded"
                    />
                    <span>Scheduled Bank</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.isZeroBalance)}
                      onChange={(e) =>
                        setField('isZeroBalance', e.target.checked)
                      }
                      className="h-4 w-4 rounded"
                    />
                    <span>Zero Balance</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.isDigitalOnly)}
                      onChange={(e) =>
                        setField('isDigitalOnly', e.target.checked)
                      }
                      className="h-4 w-4 rounded"
                    />
                    <span>Digital-Only</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.isFeatured)}
                      onChange={(e) => setField('isFeatured', e.target.checked)}
                      className="h-4 w-4 rounded"
                    />
                    <span>Featured</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={formState.isActive !== false}
                      onChange={(e) => setField('isActive', e.target.checked)}
                      className="h-4 w-4 rounded"
                    />
                    <span>Active</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-2xs hover:bg-emerald-700"
                >
                  {loading
                    ? 'Saving...'
                    : editingId
                      ? 'Update Bank'
                      : 'Save Bank'}
                </button>
              </div>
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

            {/* Existing Banks List (Tabular View) */}
            <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <input
                  type="search"
                  value={bankSearch}
                  onChange={(e) => {
                    setBankSearch(e.target.value);
                    setBankPage(1);
                  }}
                  placeholder="Search bank name, city, category, savings product..."
                  className="w-full max-w-sm rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-medium text-[#0F172A] dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC]"
                />
                <select
                  value={bankCatFilter}
                  onChange={(e) => {
                    setBankCatFilter(e.target.value);
                    setBankPage(1);
                  }}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F172A] dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC]"
                >
                  <option value="all">All Categories</option>
                  {BANK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-white/10">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold tracking-wider text-[#475569] uppercase dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]">
                      <th className="px-4 py-3">Institution</th>
                      <th className="px-4 py-3">Category &amp; HQ</th>
                      <th className="px-4 py-3">Rate &amp; Hero Product</th>
                      <th className="px-4 py-3">Link &amp; Clicks</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/10">
                    {pagedBanks.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                          No banks match your current search or category filter.
                        </td>
                      </tr>
                    ) : (
                      pagedBanks.map((b) => (
                        <tr key={b.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/50">
                          <td className="px-4 py-3">
                            <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{b.name}</div>
                            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">/{b.slug}</div>
                          </td>
                          <td className="px-4 py-3 text-[#475569] dark:text-slate-300">
                            <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{b.bankCategory}</div>
                            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{b.headOffice}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              {b.interestRateLabel}
                            </span>
                            <div className="mt-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">{b.heroProductName}</div>
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{b.clickCount} clicks</div>
                            {b.affiliateUrl ? (
                              <span className="mt-0.5 inline-block rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                                Affiliate Link Set
                              </span>
                            ) : (
                              <span className="mt-0.5 inline-block rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                Official Site
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(b.id);
                                  setFormState({
                                    name: b.name,
                                    slug: b.slug,
                                    bankCategory: b.bankCategory,
                                    isScheduled: b.isScheduled,
                                    isDigitalOnly: b.isDigitalOnly,
                                    isZeroBalance: b.isZeroBalance,
                                    headOffice: b.headOffice,
                                    approxCustomers: b.approxCustomers || '',
                                    branchesCount: b.branchesCount,
                                    branchesDisplay: b.branchesDisplay || '',
                                    foundedYear: b.foundedYear ?? '',
                                    rating: String(b.rating),
                                    interestRateMax: String(b.interestRateMax),
                                    interestRateLabel: b.interestRateLabel,
                                    minBalanceAmount: b.minBalanceAmount,
                                    minBalanceLabel: b.minBalanceLabel,
                                    heroProductName: b.heroProductName,
                                    heroProductSummary: b.heroProductSummary || '',
                                    heroProductPerks: b.heroProductPerks.join('\n'),
                                    productsOffered: b.productsOffered
                                      .map(
                                        (p) => p.category + ' | ' + p.name + ' | ' + p.highlight + (p.applyUrl ? ' | ' + p.applyUrl : '')
                                      )
                                      .join('\n'),
                                    keyHighlights: b.keyHighlights.join('\n'),
                                    bankTrivia: b.bankTrivia || '',
                                    logoUrl: b.logoUrl || '',
                                    websiteUrl: b.websiteUrl || '',
                                    affiliateUrl: b.affiliateUrl || '',
                                    badgeText: b.badgeText || '',
                                    sortOrder: b.sortOrder,
                                    isFeatured: b.isFeatured,
                                    isActive: b.isActive,
                                  });
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] hover:bg-blue-50 dark:border-white/15 dark:bg-[#111827] dark:text-[#60A5FA]"
                              >
                                Edit Link
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(b.id, b.name)}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <AdminPaginationBar
                totalItems={filteredBanks.length}
                page={safeBankPage}
                pageSize={bankPageSize}
                onPageChange={setBankPage}
                onPageSizeChange={setBankPageSize}
                itemLabel="banks"
              />
            </div>
          </>
        )}
      </div>
    </main>
  );
}