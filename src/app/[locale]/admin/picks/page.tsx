'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AFFILIATE_CATEGORIES,
  getCategoryLabel,
  type AffiliatePickItem,
} from '@/lib/affiliate-categories';
import { AdminPaginationBar } from '@/components/AdminPaginationBar';
import { AdminSubHeader } from '@/components/AdminSubHeader';

const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] placeholder:text-slate-400 dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-slate-500 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20';


export default function AffiliatePicksAdminPage() {
  const params = useParams();
  const locale = typeof params?.locale === 'string' ? params.locale : 'en';

  const [unlocked, setUnlocked] = useState(false);
  const [picks, setPicks] = useState<AffiliatePickItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  // Edit mode state
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [categoryPreset, setCategoryPreset] = useState('travel-gear');
  const [customCategory, setCustomCategory] = useState('');
  const [merchantName, setMerchantName] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [priceLabel, setPriceLabel] = useState('');
  const [numericPrice, setNumericPrice] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [badgeText, setBadgeText] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Admin table filters
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [adminSearch, setAdminSearch] = useState('');
  const [picksPage, setPicksPage] = useState(1);
  const [picksPageSize, setPicksPageSize] = useState(10);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategoryPreset('travel-gear');
    setCustomCategory('');
    setMerchantName('');
    setDestinationUrl('');
    setPriceLabel('');
    setNumericPrice('');
    setCurrency('INR');
    setBadgeText('');
    setCouponCode('');
    setImageUrl('');
    setTagsInput('');
    setDescription('');
    setSortOrder('0');
    setIsFeatured(false);
    setIsActive(true);
  };

  const fetchPicks = async () => {
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/affiliate-picks', {
        credentials: 'same-origin', cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Admin session expired. Please sign in on the main Admin page.');
        setUnlocked(false);
        return;
      }
      setPicks(data.picks || []);
      setUnlocked(true);
    } catch {
      setIsError(true);
      setStatusMsg('Failed to connect to admin API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetch('/api/admin/auth/session', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.authenticated) { setUnlocked(true); void fetchPicks(); } })
      .catch(() => { });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);

    const resolvedCategory =
      categoryPreset === '__custom__'
        ? customCategory.trim() || 'everyday-essentials'
        : categoryPreset;

    const parsedNum =
      numericPrice.trim() !== '' && !Number.isNaN(Number(numericPrice))
        ? Number(numericPrice)
        : null;

    const payload = {
      ...(editingId ? { id: editingId } : {}),
      title,
      category: resolvedCategory,
      merchantName,
      description: description.trim() || null,
      badgeText: badgeText.trim() || null,
      priceLabel: priceLabel.trim() || null,
      numericPrice: parsedNum,
      currency: currency.trim().toUpperCase() || 'INR',
      imageUrl: imageUrl.trim() || null,
      destinationUrl: destinationUrl.trim(),
      couponCode: couponCode.trim() || null,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      isFeatured,
      isActive,
      sortOrder: Number.parseInt(sortOrder, 10) || 0,
    };

    try {
      const res = await fetch('/api/admin/affiliate-picks', {
        method: editingId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Failed to save affiliate pick.');
        return;
      }
      setPicks(data.picks || []);
      setStatusMsg(
        editingId
          ? 'Affiliate pick updated!'
          : 'Affiliate pick added and live!'
      );
      resetForm();
    } catch {
      setIsError(true);
      setStatusMsg('Network error saving affiliate pick.');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (item: AffiliatePickItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    const isPreset = AFFILIATE_CATEGORIES.some((c) => c.slug === item.category);
    if (isPreset) {
      setCategoryPreset(item.category);
      setCustomCategory('');
    } else {
      setCategoryPreset('__custom__');
      setCustomCategory(item.category);
    }
    setMerchantName(item.merchantName);
    setDestinationUrl(item.destinationUrl);
    setPriceLabel(item.priceLabel || '');
    setNumericPrice(
      item.numericPrice !== null ? String(item.numericPrice) : ''
    );
    setCurrency(item.currency || 'INR');
    setBadgeText(item.badgeText || '');
    setCouponCode(item.couponCode || '');
    setImageUrl(item.imageUrl || '');
    setTagsInput(item.tags.join(', '));
    setDescription(item.description || '');
    setSortOrder(String(item.sortOrder || 0));
    setIsFeatured(item.isFeatured);
    setIsActive(item.isActive);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickPatch = async (
    id: string,
    patch: Partial<{ isActive: boolean; isFeatured: boolean }>
  ) => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/affiliate-picks', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json();
      if (res.ok) {
        setPicks(data.picks || []);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (item: AffiliatePickItem) => {
    if (!window.confirm(`Delete "${item.title}" permanently?`)) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/affiliate-picks?id=${encodeURIComponent(item.id)}`,
        {
          method: 'DELETE',
          credentials: 'same-origin', cache: 'no-store',
        }
      );
      const data = await res.json();
      if (res.ok) {
        setPicks(data.picks || []);
        if (editingId === item.id) resetForm();
        setStatusMsg(`Deleted "${item.title}".`);
        setIsError(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredAdminPicks = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return picks.filter((p) => {
      if (filterCategory !== 'all' && p.category !== filterCategory) return false;
      if (filterStatus === 'active' && !p.isActive) return false;
      if (filterStatus === 'inactive' && p.isActive) return false;
      if (q) {
        const blob = `${p.title} ${p.merchantName} ${p.category} ${p.couponCode || ''}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }, [picks, filterCategory, filterStatus, adminSearch]);

  const activeCount = picks.filter((p) => p.isActive).length;
  const picksTotalPages = Math.max(1, Math.ceil(filteredAdminPicks.length / picksPageSize));
  const safePicksPage = Math.min(picksPage, picksTotalPages);
  const pagedAdminPicks = filteredAdminPicks.slice((safePicksPage - 1) * picksPageSize, safePicksPage * picksPageSize);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <AdminSubHeader locale={locale} currentSection="picks" publicHref={'/' + locale + '/affiliate-picks'} />
      </div>
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-[#0F172A] shadow-xs dark:border-white/10 dark:bg-[#111827] dark:text-[#F8FAFC]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Affiliate Picks Manager
            </h1>
            <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
              Add, edit, activate, or remove curated affiliate products shown on
              the public Affiliate Picks page.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/${locale}/picks`}
              target="_blank"
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:hover:bg-[#1E293B]"
            >
              View Live Page &rarr;
            </Link>
            {unlocked && (
              <button
                type="button"
                onClick={() => {
                  setUnlocked(false);
                }}
                className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-200 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Lock
              </button>
            )}
          </div>
        </div>

        {!unlocked ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center dark:border-white/10 dark:bg-[#090D16]">
            <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">Affiliate Picks Requires Admin Session</h2>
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
                onClick={() => void fetchPicks()}
                className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
              >
                Retry Session Check
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Add / Edit Form */}
            <form
              onSubmit={handleSubmit}
              className="mt-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-white/10 dark:bg-[#090D16]"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  {editingId ? 'Edit Affiliate Pick' : 'Add New Affiliate Pick'}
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Item Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Airalo Global Travel eSIM (10GB)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Category *
                  </label>
                  <select
                    value={categoryPreset}
                    onChange={(e) => setCategoryPreset(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {AFFILIATE_CATEGORIES.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.label}
                      </option>
                    ))}
                    <option value="__custom__">+ Custom Category...</option>
                  </select>
                </div>

                {categoryPreset === '__custom__' && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Custom Category Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Airport Lounge Passes"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Merchant / Partner Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Amazon, Airalo, Klook, Samsonite"
                    value={merchantName}
                    onChange={(e) => setMerchantName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Affiliate Destination URL (HTTPS) *
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://..."
                    value={destinationUrl}
                    onChange={(e) => setDestinationUrl(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Display Price Label (shown on card)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ₹2,499 or From $9.50 or Lifetime Free"
                    value={priceLabel}
                    onChange={(e) => setPriceLabel(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Numeric Price (for sorting)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 2499"
                      value={numericPrice}
                      onChange={(e) => setNumericPrice(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Currency
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className={INPUT_CLASS}
                    >
                      <option value="INR">INR</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="SGD">SGD</option>
                      <option value="AED">AED</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Highlight Badge (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Editor's Pick, Zero Forex, Cabin Approved"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Coupon / Referral Code (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. TLT15"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className={`${INPUT_CLASS} font-mono uppercase`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Image URL (optional, R2 / CDN HTTPS link)
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Search Tags (comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="cabin bag, international, wifi"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Short Description / Why We Recommend It
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Concise summary of key features, weight limits, or card reward benefits..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-[#334155] dark:text-slate-300">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                    />
                    <span>Active (Visible on Affiliate Picks menu)</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-orange-500"
                    />
                    <span>Pin as Featured Pick</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-indigo-700"
                >
                  {loading
                    ? 'Saving...'
                    : editingId
                      ? 'Update Affiliate Pick'
                      : 'Save Affiliate Pick'}
                </button>
              </div>
            </form>

            {statusMsg && (
              <div
                className={`mt-4 rounded-xl border px-4 py-3 text-xs font-semibold ${isError
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
              >
                {statusMsg}
              </div>
            )}

            {/* Existing Picks Management List */}
            <div className="mt-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  Manage Affiliate Links ({activeCount} active / {picks.length}{' '}
                  total)
                </h2>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <input
                    type="search"
                    placeholder="Filter list..."
                    value={adminSearch}
                    onChange={(e) => { setAdminSearch(e.target.value); setPicksPage(1); }}
                    className="rounded-lg border border-slate-200 bg-[#F8FAFC] dark:bg-[#090D16] px-2.5 py-1.5 text-slate-800"
                  />
                  <select
                    value={filterCategory}
                    onChange={(e) => { setFilterCategory(e.target.value); setPicksPage(1); }}
                    className="rounded-lg border border-slate-200 bg-[#F8FAFC] dark:bg-[#090D16] px-2.5 py-1.5 font-semibold text-slate-800"
                  >
                    <option value="all">All Categories</option>
                    {AFFILIATE_CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filterStatus}
                    onChange={(e) => {
                      setFilterStatus(e.target.value as 'all' | 'active' | 'inactive');
                      setPicksPage(1);
                    }}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-semibold text-[#0F172A] dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC]"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Hidden</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-white/10">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold tracking-wider text-[#475569] uppercase dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]">
                      <th className="px-4 py-3">Pick &amp; Destination</th>
                      <th className="px-4 py-3">Merchant &amp; Category</th>
                      <th className="px-4 py-3">Price &amp; Clicks</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/10">
                    {filteredAdminPicks.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                          No affiliate picks found. Add your first link above!
                        </td>
                      </tr>
                    ) : (
                      pagedAdminPicks.map((item) => (
                        <tr
                          key={item.id}
                          className={item.isActive ? 'hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/50' : 'bg-slate-50/70 opacity-80 dark:bg-[#090D16]/50'}
                        >
                          <td className="px-4 py-3">
                            <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{item.title}</div>
                            <div className="max-w-xs truncate text-[11px] text-[#475569] dark:text-[#94A3B8]">{item.destinationUrl}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{item.merchantName}</div>
                            <span className="mt-0.5 inline-block rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                              {getCategoryLabel(item.category)}
                            </span>
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{item.priceLabel || '—'}</div>
                            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{item.clickCount} clicks</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              <span
                                className={
                                  item.isActive
                                    ? 'rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                    : 'rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                }
                              >
                                {item.isActive ? 'Active' : 'Hidden'}
                              </span>
                              {item.isFeatured && (
                                <span className="rounded-md bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800 dark:bg-orange-950 dark:text-orange-300">
                                  Featured
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleQuickPatch(item.id, { isActive: !item.isActive })}
                                disabled={loading}
                                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                              >
                                {item.isActive ? 'Hide' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickPatch(item.id, { isFeatured: !item.isFeatured })}
                                disabled={loading}
                                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                              >
                                {item.isFeatured ? 'Unpin' : 'Feature'}
                              </button>
                              <button
                                type="button"
                                onClick={() => startEdit(item)}
                                disabled={loading}
                                className="rounded-lg border border-[#E2E8F0] bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-950/60 dark:text-indigo-300"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                disabled={loading}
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
                totalItems={filteredAdminPicks.length}
                page={safePicksPage}
                pageSize={picksPageSize}
                onPageChange={setPicksPage}
                onPageSizeChange={setPicksPageSize}
                itemLabel="picks"
              />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
