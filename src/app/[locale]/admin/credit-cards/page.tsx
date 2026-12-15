'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminNavBar } from '@/components/AdminNavBar';
import type { CreditCardItem } from '@/lib/credit-card-types';
import { AdminPaginationBar } from '@/components/AdminPaginationBar';

const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 [color-scheme:light] focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20';

const SESSION_KEY = 'tlt_admin_secret';

export default function CreditCardsAdminPage() {
  const params = useParams();
  const locale = typeof params?.locale === 'string' ? params.locale : 'en';

  const [secret, setSecret] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const [cards, setCards] = useState<CreditCardItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [ccSearch, setCcSearch] = useState('');
  const [ccStatusFilter, setCcStatusFilter] = useState<'all' | 'active' | 'inactive' | 'hero'>('all');
  const [ccPage, setCcPage] = useState(1);
  const [ccPageSize, setCcPageSize] = useState(10);
  const [formState, setFormState] = useState<Record<string, unknown>>({});

  const setField = (key: string, value: unknown) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
  };

  const resetForm = () => {
    setEditingId(null);
    setFormState({
      name: '',
      slug: '',
      issuerBank: '',
      cardNetwork: 'Visa',
      cardCategory: 'Travel & Miles',
      bestUsedFor: '',
      useCases: 'Travel, Reward Points',
      complimentaryBenefits: 'Airport Lounge',
      joiningFee: 0,
      annualFee: 0,
      annualFeeWithGst: 0,
      feeWaiverSpend: 0,
      feeWaiverLabel: 'Lifetime Free (₹0)',
      isLifetimeFree: false,
      forexMarkup: '3.5% + GST',
      feeOffsetSpend: 0,
      feeOffsetExplanation: '',
      rewardUnitName: 'Reward Points',
      pointValueInr: '0.50',
      baseSpendUnit: 150,
      basePointsPerUnit: '4',
      baseEarnLabel: '',
      acceleratedSpendUnit: 150,
      acceleratedPointsPerUnit: '20',
      acceleratedEarnLabel: '',
      fastTrackWays: '',
      keyFeatures: '',
      complimentaryDetails: '',
      exclusionsNotes: '',
      rating: '4.5',
      imageUrl: '',
      officialUrl: '',
      affiliateUrl: '',
      sortOrder: 0,
      isFeatured: false,
      isHeroFeatured: false,
      heroBadge: "EDITOR'S PICK",
      isActive: true,
    });
  };

  const loadCards = async (authSecret: string) => {
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/credit-cards', {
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
      setCards(Array.isArray(data.cards) ? data.cards : []);
      setUnlocked(true);
      sessionStorage.setItem(SESSION_KEY, authSecret);
      resetForm();
    } catch {
      setIsError(true);
      setStatusMsg('Failed to connect to Credit Cards Admin API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      setSecret(saved);
      loadCards(saved);
    } else {
      resetForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);

    try {
      const res = await fetch('/api/admin/credit-cards', {
        method: editingId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${secret}`,
        },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          data: formState,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Failed to save credit card.');
        return;
      }
      setCards(Array.isArray(data.cards) ? data.cards : []);
      setStatusMsg(
        editingId
          ? 'Credit card updated & timestamp refreshed!'
          : 'Credit card added!'
      );
      resetForm();
    } catch {
      setIsError(true);
      setStatusMsg('Network error saving credit card.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}" permanently?`)) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/credit-cards?id=${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${secret}` },
        }
      );
      const data = await res.json();
      if (res.ok) {
        setCards(Array.isArray(data.cards) ? data.cards : []);
        if (editingId === id) resetForm();
        setStatusMsg(`Deleted "${name}".`);
        setIsError(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredCc = cards.filter((c) => {
    if (ccStatusFilter === 'active' && !c.isActive) return false;
    if (ccStatusFilter === 'inactive' && c.isActive) return false;
    if (ccStatusFilter === 'hero' && !c.isHeroFeatured) return false;
    const q = ccSearch.trim().toLowerCase();
    if (!q) return true;
    return [c.name, c.issuerBank, c.cardCategory, c.cardNetwork, c.bestUsedFor]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
  const ccTotalPages = Math.max(1, Math.ceil(filteredCc.length / ccPageSize));
  const safeCcPage = Math.min(ccPage, ccTotalPages);
  const pagedCc = filteredCc.slice((safeCcPage - 1) * ccPageSize, safeCcPage * ccPageSize);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <AdminNavBar locale={locale} />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Credit Cards &amp; Affiliate Links Manager ({cards.length})
            </h1>
            <p className="mt-0.5 text-xs text-slate-600">
              Add/edit credit cards, paste affiliate links, update fee-offset
              spends, and refresh verification dates.
            </p>
          </div>
          <Link
            href={`/${locale}/credit-cards`}
            target="_blank"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
          >
            View Live Credit Cards Page &rarr;
          </Link>
        </div>

        {!unlocked ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadCards(secret);
            }}
            className="mt-5 flex max-w-xl flex-wrap items-end gap-3"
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
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              {loading ? 'Unlocking...' : 'Unlock Credit Cards CMS'}
            </button>
          </form>
        ) : (
          <>
            <form
              onSubmit={handleSave}
              className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">
                  {editingId
                    ? 'Edit Credit Card & Affiliate Link'
                    : 'Add New Credit Card'}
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
                  <label className="block text-xs font-bold text-slate-700">
                    Card Name *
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
                  <label className="block text-xs font-bold text-slate-700">
                    Issuing Bank *
                  </label>
                  <input
                    type="text"
                    required
                    value={String(formState.issuerBank || '')}
                    onChange={(e) => setField('issuerBank', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Category *
                    </label>
                    <input
                      type="text"
                      required
                      value={String(formState.cardCategory || '')}
                      onChange={(e) => setField('cardCategory', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Network
                    </label>
                    <input
                      type="text"
                      value={String(formState.cardNetwork || '')}
                      onChange={(e) => setField('cardNetwork', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-700">
                    Best Used For Caption *
                  </label>
                  <input
                    type="text"
                    required
                    value={String(formState.bestUsedFor || '')}
                    onChange={(e) => setField('bestUsedFor', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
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
                  <label className="block text-xs font-bold text-slate-700">
                    Official Bank URL Fallback (HTTPS)
                  </label>
                  <input
                    type="url"
                    value={String(formState.officialUrl || '')}
                    onChange={(e) => setField('officialUrl', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Official Card Photo URL (HTTPS)
                  </label>
                  <input
                    type="url"
                    value={String(formState.imageUrl || '')}
                    onChange={(e) => setField('imageUrl', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Forex Markup
                  </label>
                  <input
                    type="text"
                    value={String(formState.forexMarkup || '')}
                    onChange={(e) => setField('forexMarkup', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Annual ₹
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={Number(formState.annualFee || 0)}
                      onChange={(e) => setField('annualFee', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Offset ₹
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={Number(formState.feeOffsetSpend || 0)}
                      onChange={(e) =>
                        setField('feeOffsetSpend', e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Waiver ₹
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={Number(formState.feeWaiverSpend || 0)}
                      onChange={(e) =>
                        setField('feeWaiverSpend', e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    USP Fee-Offset Explanation
                  </label>
                  <input
                    type="text"
                    value={String(formState.feeOffsetExplanation || '')}
                    onChange={(e) =>
                      setField('feeOffsetExplanation', e.target.value)
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Use Cases (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={String(formState.useCases || '')}
                    onChange={(e) => setField('useCases', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Complimentary Benefits Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={String(formState.complimentaryBenefits || '')}
                    onChange={(e) =>
                      setField('complimentaryBenefits', e.target.value)
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Unit ₹
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={Number(formState.baseSpendUnit || 150)}
                      onChange={(e) =>
                        setField('baseSpendUnit', e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Base RP
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={String(formState.basePointsPerUnit || '4')}
                      onChange={(e) =>
                        setField('basePointsPerUnit', e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Accel RP
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={String(formState.acceleratedPointsPerUnit || '20')}
                      onChange={(e) =>
                        setField('acceleratedPointsPerUnit', e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Base &amp; Accelerated Labels
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Base earn label"
                      value={String(formState.baseEarnLabel || '')}
                      onChange={(e) =>
                        setField('baseEarnLabel', e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      placeholder="Accelerated earn label"
                      value={String(formState.acceleratedEarnLabel || '')}
                      onChange={(e) =>
                        setField('acceleratedEarnLabel', e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-700">
                    Fast-Track Ways (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={String(formState.fastTrackWays || '')}
                    onChange={(e) => setField('fastTrackWays', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-700">
                    Key Features (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={String(formState.keyFeatures || '')}
                    onChange={(e) => setField('keyFeatures', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-700">
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.isLifetimeFree)}
                      onChange={(e) =>
                        setField('isLifetimeFree', e.target.checked)
                      }
                      className="h-4 w-4 rounded"
                    />
                    <span>Lifetime Free</span>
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
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-800">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.isHeroFeatured)}
                      onChange={(e) => setField('isHeroFeatured', e.target.checked)}
                    />
                    <span>Home Hero Banner Spotlight (Card of the Week)</span>
                  </label>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Hero Spotlight Badge Text
                    </label>
                    <input
                      type="text"
                      value={String(formState.heroBadge || '')}
                      onChange={(e) => setField('heroBadge', e.target.value)}
                      placeholder="e.g. EDITOR'S PICK or LIMITED TIME OFFER"
                      className={INPUT_CLASS}
                    />
                  </div>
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
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-2xs hover:bg-indigo-700"
                >
                  {loading
                    ? 'Saving...'
                    : editingId
                      ? 'Update Credit Card'
                      : 'Save Credit Card'}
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

            {/* Existing Credit Cards List */}
            <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <input
                  type="search"
                  value={ccSearch}
                  onChange={(e) => {
                    setCcSearch(e.target.value);
                    setCcPage(1);
                  }}
                  placeholder="Search card name, bank, network, category..."
                  className="w-full max-w-sm rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-medium text-[#0F172A] dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC]"
                />
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                  {(['all', 'active', 'inactive', 'hero'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setCcStatusFilter(st);
                        setCcPage(1);
                      }}
                      className={
                        ccStatusFilter === st
                          ? 'rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-white dark:bg-[#3B82F6]'
                          : 'rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[#475569] dark:border-white/10 dark:bg-[#1E293B] dark:text-slate-300'
                      }
                    >
                      {st === 'all' ? 'All' : st === 'active' ? 'Active' : st === 'inactive' ? 'Draft' : 'Hero Spotlight'}
                    </button>
                  ))}
                </div>
              </div>
              {pagedCc.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-slate-900 px-2 py-0.5 font-bold text-white">
                        {c.cardCategory}
                      </span>
                      <span className="text-sm font-extrabold text-slate-900">
                        {c.name}
                      </span>
                      <span className="rounded bg-orange-50 px-2 py-0.5 font-bold text-orange-800">
                        Offset: ₹{c.feeOffsetSpend.toLocaleString('en-IN')}
                      </span>
                      <span className="rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-800">
                        {c.clickCount} clicks
                      </span>
                      {c.affiliateUrl ? (
                        <span className="rounded bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                          Affiliate Link Active
                        </span>
                      ) : (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-500">
                          Official Link
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-slate-500">
                      {c.issuerBank} &bull; Best for: {c.bestUsedFor}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(c.id);
                        setFormState({
                          name: c.name,
                          slug: c.slug,
                          issuerBank: c.issuerBank,
                          cardNetwork: c.cardNetwork,
                          cardCategory: c.cardCategory,
                          bestUsedFor: c.bestUsedFor,
                          useCases: c.useCases.join(', '),
                          complimentaryBenefits:
                            c.complimentaryBenefits.join(', '),
                          joiningFee: c.joiningFee,
                          annualFee: c.annualFee,
                          annualFeeWithGst: c.annualFeeWithGst,
                          feeWaiverSpend: c.feeWaiverSpend,
                          feeWaiverLabel: c.feeWaiverLabel,
                          isLifetimeFree: c.isLifetimeFree,
                          forexMarkup: c.forexMarkup,
                          feeOffsetSpend: c.feeOffsetSpend,
                          feeOffsetExplanation: c.feeOffsetExplanation,
                          rewardUnitName: c.rewardUnitName,
                          pointValueInr: String(c.pointValueInr),
                          baseSpendUnit: c.baseSpendUnit,
                          basePointsPerUnit: String(c.basePointsPerUnit),
                          baseEarnLabel: c.baseEarnLabel,
                          acceleratedSpendUnit: c.acceleratedSpendUnit,
                          acceleratedPointsPerUnit: String(
                            c.acceleratedPointsPerUnit
                          ),
                          acceleratedEarnLabel: c.acceleratedEarnLabel,
                          fastTrackWays: c.fastTrackWays.join('\n'),
                          keyFeatures: c.keyFeatures.join('\n'),
                          complimentaryDetails: c.complimentaryDetails
                            .map((d) => `${d.type} | ${d.title} | ${d.details}`)
                            .join('\n'),
                          exclusionsNotes: c.exclusionsNotes || '',
                          rating: String(c.rating),
                          imageUrl: c.imageUrl || '',
                          officialUrl: c.officialUrl || '',
                          affiliateUrl: c.affiliateUrl || '',
                          sortOrder: c.sortOrder,
                          isFeatured: c.isFeatured,
                          isHeroFeatured: Boolean(c.isHeroFeatured),
                          heroBadge: c.heroBadge || "EDITOR'S PICK",
                          isActive: c.isActive,
                        });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="rounded-lg bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700"
                    >
                      Edit / Add Affiliate Link
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id, c.name)}
                      className="rounded-lg bg-rose-50 px-3 py-1.5 font-bold text-rose-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              <AdminPaginationBar
                totalItems={filteredCc.length}
                page={safeCcPage}
                pageSize={ccPageSize}
                onPageChange={setCcPage}
                onPageSizeChange={setCcPageSize}
                itemLabel="cards"
              />
            </div>
          </>
        )}
      </div>
    <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
          <div className="text-xs font-semibold text-slate-700">
            Transfer Partners: explore loyalty programs, milestones &amp; transfer ratios
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/en/hotels"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              <span>Hotel Chains ?</span>
            </Link>
            <Link
              href="/en/airlines-loyalty"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 transition hover:bg-slate-100"
            >
              <span>Airline Miles &amp; Programs ?</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}