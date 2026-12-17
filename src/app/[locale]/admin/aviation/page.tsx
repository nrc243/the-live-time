'use client';
import { RichTextEditor } from '@/components/RichTextEditor';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type {
  AviationAircraftItem,
  AviationAirlineItem,
  AviationArticleItem,
  AviationCreditCardItem,
  AviationEntityKey,
  AviationLoungeItem,
} from '@/lib/aviation-types';
import { AdminPaginationBar } from '@/components/AdminPaginationBar';
import { AdminSubHeader } from '@/components/AdminSubHeader';
const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] placeholder:text-slate-400 dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';
const TABS: Array<{ key: AviationEntityKey; label: string; publicPath: string }> = [
  { key: 'articles', label: 'Articles', publicPath: '/articles' },
  { key: 'aircrafts', label: 'Aircrafts', publicPath: '/aviation/aircrafts' },
  { key: 'lounges', label: 'Airport Lounges', publicPath: '/aviation/lounges' },
  { key: 'airlines', label: 'Country-wise Airlines', publicPath: '/aviation/airlines' },
  { key: 'credit_cards', label: 'Airline Credit Cards', publicPath: '/aviation/credit-cards' },
];
async function uploadArticleImage(file: File, folder = 'articles'): Promise<string | null> {
  const body = new FormData();
  body.append('file', file);
  body.append('folder', folder);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.url) {
    window.alert(data?.error || 'Failed to upload image');
    return null;
  }
  return String(data.url);
}
export default function AviationAdminManagerPage() {
  const params = useParams();
  const locale = typeof params?.locale === 'string' ? params.locale : 'en';
  const [activeTab, setActiveTab] = useState<AviationEntityKey>('articles');
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [articles, setArticles] = useState<AviationArticleItem[]>([]);
  const [aircrafts, setAircrafts] = useState<AviationAircraftItem[]>([]);
  const [lounges, setLounges] = useState<AviationLoungeItem[]>([]);
  const [airlines, setAirlines] = useState<AviationAirlineItem[]>([]);
  const [creditCards, setCreditCards] = useState<AviationCreditCardItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const setField = (key: string, value: unknown) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
  };
  const resetFormForTab = (tab: AviationEntityKey) => {
    setEditingId(null);
    if (tab === 'articles') {
      setFormState({
        title: '',
        slug: '',
        category: 'Aviation Guide',
        summary: '',
        content: '',
        coverImageUrl: '',
        authorName: 'The Live Time Editorial',
        readTimeMinutes: 4,
        tags: '',
        isFeatured: false,
        isPublished: true,
      });
    } else if (tab === 'aircrafts') {
      setFormState({
        modelName: '',
        slug: '',
        manufacturer: 'Airbus',
        bodyType: 'Wide-body',
        typicalSeats: '',
        rangeKm: '',
        cruiseSpeed: '',
        cabinHighlights: '',
        notableOperators: '',
        operatingCountries: '',
        imageUrl: '',
        imageCredit: '',
        sortOrder: 0,
        isActive: true,
      });
    } else if (tab === 'lounges') {
      setFormState({
        loungeName: '',
        airportCode: '',
        airportName: '',
        city: '',
        country: 'India',
        terminal: '',
        accessNetworks: 'Priority Pass, DreamFolks',
        eligibleCardsNote: '',
        amenities: 'Hot Buffet, Wi-Fi, Refreshments',
        operatingHours: '24 Hours',
        rating: '4.3',
        sortOrder: 0,
        isActive: true,
      });
    } else if (tab === 'airlines') {
      setFormState({
        name: '',
        iataCode: '',
        icaoCode: '',
        country: 'India',
        region: 'South Asia',
        airlineType: 'Full-Service',
        alliance: 'Independent',
        hubAirports: '',
        loyaltyProgram: '',
        websiteUrl: '',
        logoUrl: '',
        notes: '',
        sortOrder: 0,
        isActive: true,
      });
    } else {
      setFormState({
        cardName: '',
        issuerBank: '',
        country: 'India',
        cardNetwork: 'Visa Infinite',
        airlinePartner: '',
        annualFee: '',
        rewardRate: '',
        loungeBenefit: '',
        forexMarkup: '',
        welcomeBenefit: '',
        highlights: '',
        applyUrl: '',
        badgeText: '',
        sortOrder: 0,
        isFeatured: false,
        isActive: true,
      });
    }
  };
  const syncAllFromResponse = (data: Record<string, unknown>) => {
    if (Array.isArray(data.articles)) setArticles(data.articles as AviationArticleItem[]);
    if (Array.isArray(data.aircrafts)) setAircrafts(data.aircrafts as AviationAircraftItem[]);
    if (Array.isArray(data.lounges)) setLounges(data.lounges as AviationLoungeItem[]);
    if (Array.isArray(data.airlines)) setAirlines(data.airlines as AviationAirlineItem[]);
    if (Array.isArray(data.creditCards)) setCreditCards(data.creditCards as AviationCreditCardItem[]);
  };
  const loadAll = useCallback(async (tabOverride?: AviationEntityKey) => {
      setLoading(true);
      setStatusMsg(null);
      setIsError(false);
      try {
        const res = await fetch('/api/admin/aviation', {
          credentials: 'same-origin', cache: 'no-store',
        });
        const data = await res.json();
        if (!res.ok) {
          setIsError(true);
          setStatusMsg(data.error || 'Admin session expired. Please sign in on the main Admin page.');
          setUnlocked(false);
          return;
        }
        syncAllFromResponse(data);
        setUnlocked(true);
              resetFormForTab(tabOverride ?? activeTab);
      } catch {
        setIsError(true);
        setStatusMsg('Failed to connect to Aviation Admin API.');
      } finally {
        setLoading(false);
      }
  }, [activeTab]);
  useEffect(() => {
        window.setTimeout(() => {
      void fetch('/api/admin/auth/session', { credentials: 'same-origin', cache: 'no-store' })
                .then((r) => (r.ok ? r.json() : null))
                .then((d) => { if (d?.authenticated) { setUnlocked(true); void loadAll(); } })
                .catch(() => {});
          const urlTab =
            typeof window !== 'undefined'
              ? (new URLSearchParams(window.location.search).get('tab') as AviationEntityKey | null)
              : null;
          const resolvedTab: AviationEntityKey =
            urlTab && TABS.some((t) => t.key === urlTab) ? urlTab : 'articles';
          setActiveTab(resolvedTab);
           
    }, 0);
  }, [loadAll]);
  const switchTab = (tab: AviationEntityKey) => {
    setActiveTab(tab);
    setStatusMsg(null);
    setIsError(false);
    resetFormForTab(tab);
  };
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/aviation', {
        method: editingId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
                  },
        body: JSON.stringify({
          entity: activeTab,
          ...(editingId ? { id: editingId } : {}),
          data: formState,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Failed to save record.');
        return;
      }
      syncAllFromResponse(data);
      setStatusMsg(editingId ? 'Updated successfully!' : 'Added and published!');
      resetFormForTab(activeTab);
    } catch {
      setIsError(true);
      setStatusMsg('Network error saving record.');
    } finally {
      setLoading(false);
    }
  };
  const handleDelete = async (id: string, label: string) => {
    if (!window.confirm(`Delete "${label}" permanently?`)) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/aviation?entity=${activeTab}&id=${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          credentials: 'same-origin', cache: 'no-store',
        }
      );
      const data = await res.json();
      if (res.ok) {
        syncAllFromResponse(data);
        if (editingId === id) resetFormForTab(activeTab);
        setStatusMsg(`Deleted "${label}".`);
        setIsError(false);
      }
    } finally {
      setLoading(false);
    }
  };
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredArticles = normalizedQuery
    ? articles.filter((item) =>
        [item.title, item.slug, item.category, item.authorName, ...(item.tags || [])]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(normalizedQuery))
      )
    : articles;
  const filteredAircrafts = normalizedQuery
    ? aircrafts.filter((item) =>
        [item.modelName, item.slug, item.manufacturer, item.bodyType, ...(item.notableOperators || [])]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(normalizedQuery))
      )
    : aircrafts;
  const filteredLounges = normalizedQuery
    ? lounges.filter((item) =>
        [item.loungeName, item.airportCode, item.airportName, item.city, item.country, item.terminal]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(normalizedQuery))
      )
    : lounges;
  const filteredAirlines = normalizedQuery
    ? airlines.filter((item) =>
        [item.name, item.iataCode, item.icaoCode, item.country, item.alliance, item.loyaltyProgram]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(normalizedQuery))
      )
    : airlines;
  const filteredCreditCards = normalizedQuery
    ? creditCards.filter((item) =>
        [item.cardName, item.issuerBank, item.country, item.airlinePartner, item.cardNetwork]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(normalizedQuery))
      )
    : creditCards;
  const activeFilteredCount =
    activeTab === 'articles' ? filteredArticles.length :
    activeTab === 'aircrafts' ? filteredAircrafts.length :
    activeTab === 'lounges' ? filteredLounges.length :
    activeTab === 'airlines' ? filteredAirlines.length :
    filteredCreditCards.length;
  const totalPages = Math.max(1, Math.ceil(activeFilteredCount / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const pageEnd = pageStart + pageSize;
  const pagedArticles = filteredArticles.slice(pageStart, pageEnd);
  const pagedAircrafts = filteredAircrafts.slice(pageStart, pageEnd);
  const pagedLounges = filteredLounges.slice(pageStart, pageEnd);
  const pagedAirlines = filteredAirlines.slice(pageStart, pageEnd);
  const pagedCreditCards = filteredCreditCards.slice(pageStart, pageEnd);
  useEffect(() => {
        window.setTimeout(() => {
      setCurrentPage(1);
    }, 0);
  }, [activeTab, searchQuery, pageSize]);
  const currentTabMeta = TABS.find((t) => t.key === activeTab) || TABS[0];
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <AdminSubHeader locale={locale} currentSection="aviation" publicHref={'/' + locale + '/aviation'} />
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-[#0F172A] shadow-xs dark:border-white/10 dark:bg-[#111827] dark:text-[#F8FAFC]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Aviation Backend CMS
            </h1>
            <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
              Manage Articles, Aircraft types, Airport Lounges, Country-wise
              Airlines, and Airline Credit Cards.
            </p>
          </div>
          <Link
            href={`/${locale}${currentTabMeta.publicPath}`}
            target="_blank"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:hover:bg-[#1E293B]"
          >
            View Live {currentTabMeta.label} &rarr;
          </Link>
        </div>
        {!unlocked ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center dark:border-white/10 dark:bg-[#090D16]">
              <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">Aviation CMS Requires Admin Session</h2>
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
                  onClick={() => void loadAll()}
                  className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                >
                  Retry Session Check
                </button>
              </div>
            </div>
          ) : (
          <>
            {/* Entity Sub-Tabs */}
            <div className="mt-5 flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3 dark:border-white/10">
              {TABS.map((tab) => {
                const count =
                  tab.key === 'articles'
                    ? articles.length
                    : tab.key === 'aircrafts'
                      ? aircrafts.length
                      : tab.key === 'lounges'
                        ? lounges.length
                        : tab.key === 'airlines'
                          ? airlines.length
                          : creditCards.length;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => switchTab(tab.key)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      activeTab === tab.key
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-[#334155] hover:bg-slate-200 dark:bg-[#1E293B] dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>
            {/* Dynamic Form */}
            <form
              onSubmit={handleSave}
              className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-white/10 dark:bg-[#090D16]"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  {editingId ? `Edit ${currentTabMeta.label}` : `Add New ${currentTabMeta.label}`}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => resetFormForTab(activeTab)}
                    className="text-xs font-bold text-orange-600 hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              {activeTab === 'articles' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Article Title *</label>
                    <input type="text" required value={String(formState.title || '')} onChange={(e) => setField('title', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Category *</label>
                    <input type="text" required placeholder="e.g. Airport Guides, Flight Reviews, Miles & Points" value={String(formState.category || '')} onChange={(e) => setField('category', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">URL Slug (auto-generated if blank)</label>
                    <input type="text" placeholder="my-article-slug" value={String(formState.slug || '')} onChange={(e) => setField('slug', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Author</label>
                      <input type="text" value={String(formState.authorName || '')} onChange={(e) => setField('authorName', e.target.value)} className={INPUT_CLASS} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Read Time (min)</label>
                      <input type="number" min={1} value={Number(formState.readTimeMinutes || 4)} onChange={(e) => setField('readTimeMinutes', e.target.value)} className={INPUT_CLASS} />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Short Summary</label>
                    <input type="text" value={String(formState.summary || '')} onChange={(e) => setField('summary', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Article Content *</label>
                    <RichTextEditor
                      value={String(formState.content || '')}
                      onChange={(html) => setField('content', html)}
                      onUploadFile={(file) => uploadArticleImage(file, 'articles')}
                      placeholder="Format headings, bullet points, links, and highlights..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Cover Image URL (HTTPS or Upload to articles/)</label>
                    <div className="mt-1 flex items-center gap-2">
                      <input type="url" value={String(formState.coverImageUrl || '')} onChange={(e) => setField('coverImageUrl', e.target.value)} className={INPUT_CLASS.replace('mt-1 ', '')} />
                      <label className="cursor-pointer whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-950/50 dark:text-indigo-300">
                        Upload Cover
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            const uploaded = await uploadArticleImage(f, 'articles');
                            if (uploaded) setField('coverImageUrl', uploaded);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Tags (comma-separated)</label>
                    <input type="text" placeholder="Lounge Access, Air India, Aviation" value={String(formState.tags || '')} onChange={(e) => setField('tags', e.target.value)} className={INPUT_CLASS} />
                  </div>
                </div>
              )}
              {activeTab === 'aircrafts' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Aircraft Model Name *</label>
                    <input type="text" required placeholder="e.g. Airbus A350-900" value={String(formState.modelName || '')} onChange={(e) => setField('modelName', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Manufacturer *</label>
                    <input type="text" required placeholder="Airbus, Boeing, ATR, Embraer" value={String(formState.manufacturer || '')} onChange={(e) => setField('manufacturer', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Body Type *</label>
                    <select value={String(formState.bodyType || 'Wide-body')} onChange={(e) => setField('bodyType', e.target.value)} className={INPUT_CLASS}>
                      <option value="Wide-body">Wide-body</option>
                      <option value="Narrow-body">Narrow-body</option>
                      <option value="Regional Turboprop">Regional Turboprop</option>
                      <option value="Regional Jet">Regional Jet</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Typical Seat Capacity</label>
                    <input type="text" placeholder="e.g. 300 â€“ 350 seats" value={String(formState.typicalSeats || '')} onChange={(e) => setField('typicalSeats', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Max Range (km)</label>
                    <input type="number" placeholder="e.g. 15000" value={String(formState.rangeKm ?? '')} onChange={(e) => setField('rangeKm', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Cruise Speed</label>
                    <input type="text" placeholder="e.g. Mach 0.85 (903 km/h)" value={String(formState.cruiseSpeed || '')} onChange={(e) => setField('cruiseSpeed', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Cabin &amp; Passenger Highlights</label>
                    <input type="text" value={String(formState.cabinHighlights || '')} onChange={(e) => setField('cabinHighlights', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Operating Airlines (comma-separated)</label>
                    <input type="text" placeholder="Air India, Singapore Airlines, Qatar Airways" value={String(formState.notableOperators || '')} onChange={(e) => setField('notableOperators', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Operating Countries (comma-separated)</label>
                    <input type="text" placeholder="India, Singapore, United States, United Kingdom" value={String(formState.operatingCountries || '')} onChange={(e) => setField('operatingCountries', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Image URL (HTTPS optional)</label>
                    <input type="url" value={String(formState.imageUrl || '')} onChange={(e) => setField('imageUrl', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Photo Credit / License</label>
                    <input type="text" placeholder="e.g. Wikimedia Commons (CC BY-SA 4.0)" value={String(formState.imageCredit || '')} onChange={(e) => setField('imageCredit', e.target.value)} className={INPUT_CLASS} />
                  </div>
                </div>
              )}
              {activeTab === 'lounges' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Lounge Name *</label>
                    <input type="text" required placeholder="e.g. The Lounge (International)" value={String(formState.loungeName || '')} onChange={(e) => setField('loungeName', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">IATA Code *</label>
                      <input type="text" required maxLength={4} placeholder="AMD" value={String(formState.airportCode || '')} onChange={(e) => setField('airportCode', e.target.value.toUpperCase())} className={`${INPUT_CLASS} font-mono uppercase`} />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Airport Name *</label>
                      <input type="text" required placeholder="Sardar Vallabhbhai Patel Intl" value={String(formState.airportName || '')} onChange={(e) => setField('airportName', e.target.value)} className={INPUT_CLASS} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">City *</label>
                    <input type="text" required placeholder="Ahmedabad" value={String(formState.city || '')} onChange={(e) => setField('city', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Country *</label>
                    <input type="text" required placeholder="India" value={String(formState.country || '')} onChange={(e) => setField('country', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Terminal / Concourse</label>
                    <input type="text" placeholder="Terminal 2 (International Departures)" value={String(formState.terminal || '')} onChange={(e) => setField('terminal', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Operating Hours</label>
                    <input type="text" placeholder="24 Hours" value={String(formState.operatingHours || '')} onChange={(e) => setField('operatingHours', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Access Networks (comma-separated)</label>
                    <input type="text" placeholder="Priority Pass, DreamFolks, Visa Infinite" value={String(formState.accessNetworks || '')} onChange={(e) => setField('accessNetworks', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Amenities (comma-separated)</label>
                    <input type="text" placeholder="Hot Buffet, Showers, Wi-Fi" value={String(formState.amenities || '')} onChange={(e) => setField('amenities', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Eligible Cards &amp; Entry Note</label>
                    <input type="text" value={String(formState.eligibleCardsNote || '')} onChange={(e) => setField('eligibleCardsNote', e.target.value)} className={INPUT_CLASS} />
                  </div>
                </div>
              )}
              {activeTab === 'airlines' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Airline Name *</label>
                    <input type="text" required placeholder="e.g. Air India" value={String(formState.name || '')} onChange={(e) => setField('name', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">IATA Code</label>
                      <input type="text" maxLength={3} placeholder="AI" value={String(formState.iataCode || '')} onChange={(e) => setField('iataCode', e.target.value.toUpperCase())} className={`${INPUT_CLASS} font-mono uppercase`} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">ICAO Code</label>
                      <input type="text" maxLength={4} placeholder="AIC" value={String(formState.icaoCode || '')} onChange={(e) => setField('icaoCode', e.target.value.toUpperCase())} className={`${INPUT_CLASS} font-mono uppercase`} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Country *</label>
                    <input type="text" required placeholder="India" value={String(formState.country || '')} onChange={(e) => setField('country', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Region</label>
                    <input type="text" placeholder="South Asia, Southeast Asia, Middle East, Europe" value={String(formState.region || '')} onChange={(e) => setField('region', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Carrier Type</label>
                    <select value={String(formState.airlineType || 'Full-Service')} onChange={(e) => setField('airlineType', e.target.value)} className={INPUT_CLASS}>
                      <option value="Full-Service">Full-Service</option>
                      <option value="Low-Cost">Low-Cost</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="Regional">Regional</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Alliance</label>
                    <select value={String(formState.alliance || 'Independent')} onChange={(e) => setField('alliance', e.target.value)} className={INPUT_CLASS}>
                      <option value="Independent">Independent</option>
                      <option value="Star Alliance">Star Alliance</option>
                      <option value="oneworld">oneworld</option>
                      <option value="SkyTeam">SkyTeam</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Hub Airports (comma-separated IATA)</label>
                    <input type="text" placeholder="DEL, BOM, BLR" value={String(formState.hubAirports || '')} onChange={(e) => setField('hubAirports', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Frequent Flyer Program</label>
                    <input type="text" placeholder="Maharaja Club" value={String(formState.loyaltyProgram || '')} onChange={(e) => setField('loyaltyProgram', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Official / Affiliate URL (HTTPS)</label>
                    <input type="url" placeholder="https://www.airindia.com" value={String(formState.websiteUrl || '')} onChange={(e) => setField('websiteUrl', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Brand Logo URL (HTTPS optional)</label>
                    <input type="url" placeholder="https://..." value={String(formState.logoUrl || '')} onChange={(e) => setField('logoUrl', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Fleet &amp; Route Notes</label>
                    <input type="text" value={String(formState.notes || '')} onChange={(e) => setField('notes', e.target.value)} className={INPUT_CLASS} />
                  </div>
                </div>
              )}
              {activeTab === 'credit_cards' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Credit Card Name *</label>
                    <input type="text" required placeholder="e.g. Axis Atlas Credit Card" value={String(formState.cardName || '')} onChange={(e) => setField('cardName', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Issuer Bank *</label>
                    <input type="text" required placeholder="e.g. Axis Bank, HDFC Bank, SBI Card" value={String(formState.issuerBank || '')} onChange={(e) => setField('issuerBank', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Country</label>
                    <input type="text" value={String(formState.country || 'India')} onChange={(e) => setField('country', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Card Network</label>
                    <input type="text" placeholder="Visa Infinite, Mastercard World, RuPay Select" value={String(formState.cardNetwork || '')} onChange={(e) => setField('cardNetwork', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Airline / Transfer Partners</label>
                    <input type="text" placeholder="Air India, KrisFlyer, Qatar Avios" value={String(formState.airlinePartner || '')} onChange={(e) => setField('airlinePartner', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Annual Fee</label>
                    <input type="text" placeholder="₹5,000 + GST or ₹0 (Lifetime Free)" value={String(formState.annualFee || '')} onChange={(e) => setField('annualFee', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Flight / Travel Reward Rate</label>
                    <input type="text" placeholder="5 EDGE Miles/₹100 on direct airlines" value={String(formState.rewardRate || '')} onChange={(e) => setField('rewardRate', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Lounge Access Benefit</label>
                    <input type="text" placeholder="12 Domestic + 6 International Priority Pass/yr" value={String(formState.loungeBenefit || '')} onChange={(e) => setField('loungeBenefit', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Forex Markup</label>
                    <input type="text" placeholder="0% (Zero Forex) or 1.99%" value={String(formState.forexMarkup || '')} onChange={(e) => setField('forexMarkup', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Badge Text (optional)</label>
                    <input type="text" placeholder="Best Airline Transfer" value={String(formState.badgeText || '')} onChange={(e) => setField('badgeText', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Key Highlights (comma-separated)</label>
                    <input type="text" placeholder="1:2 miles transfer, Guest lounge visits included" value={String(formState.highlights || '')} onChange={(e) => setField('highlights', e.target.value)} className={INPUT_CLASS} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">Apply / Affiliate Link URL (HTTPS optional)</label>
                    <input type="url" placeholder="https://..." value={String(formState.applyUrl || '')} onChange={(e) => setField('applyUrl', e.target.value)} className={INPUT_CLASS} />
                  </div>
                </div>
              )}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#334155] dark:text-slate-300">
                  {activeTab === 'articles' ? (
                    <>
                      <label className="flex cursor-pointer items-center gap-2">
                        <input type="checkbox" checked={formState.isPublished !== false} onChange={(e) => setField('isPublished', e.target.checked)} className="h-4 w-4 rounded" />
                        <span>Published</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2">
                        <input type="checkbox" checked={Boolean(formState.isFeatured)} onChange={(e) => setField('isFeatured', e.target.checked)} className="h-4 w-4 rounded" />
                        <span>Featured</span>
                      </label>
                    </>
                  ) : (
                    <label className="flex cursor-pointer items-center gap-2">
                      <input type="checkbox" checked={formState.isActive !== false} onChange={(e) => setField('isActive', e.target.checked)} className="h-4 w-4 rounded" />
                      <span>Active (Visible on Public Menu)</span>
                    </label>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-2xs hover:bg-indigo-700"
                >
                  {loading ? 'Saving...' : editingId ? 'Update Record' : 'Save Record'}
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
            {/* Search & Tabular View with Pagination */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search current tab records..."
                className="w-full max-w-sm rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#475569] dark:text-[#94A3B8]"
              />
              <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                {activeFilteredCount} matching record{activeFilteredCount === 1 ? '' : 's'}
              </span>
            </div>
{/* Existing Records List (Tabular View) */}
            <div className="mt-6 overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-white/10">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold tracking-wider text-[#475569] uppercase dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]">
                    <th className="px-4 py-3">Record</th>
                    <th className="px-4 py-3">Category / Code</th>
                    <th className="px-4 py-3">Details</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/10">
                  {activeTab === 'articles' &&
                    pagedArticles.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/50">
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{item.title}</div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">/{item.slug}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">{item.category}</span>
                        </td>
                        <td className="px-4 py-3 text-[#475569] dark:text-slate-300">{item.readTimeMinutes} min read</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <button type="button" onClick={() => {
                              setEditingId(item.id);
                              setFormState({
                                title: item.title,
                                slug: item.slug,
                                category: item.category,
                                summary: item.summary || '',
                                content: item.content,
                                coverImageUrl: item.coverImageUrl || '',
                                authorName: item.authorName,
                                readTimeMinutes: item.readTimeMinutes,
                                tags: item.tags.join(', '),
                                isFeatured: item.isFeatured,
                                isPublished: item.isPublished,
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }} className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] hover:bg-blue-50 dark:border-white/15 dark:bg-[#111827] dark:text-[#60A5FA]">Edit</button>
                            <button type="button" onClick={() => handleDelete(item.id, item.title)} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  {activeTab === 'aircrafts' &&
                    pagedAircrafts.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/50">
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{item.modelName}</div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">/{item.slug}</div>
                        </td>
                        <td className="px-4 py-3 text-[#475569] dark:text-slate-300">{item.manufacturer} &bull; {item.bodyType}</td>
                        <td className="px-4 py-3 text-[#475569] dark:text-slate-300">{item.typicalSeats || ''} {item.rangeKm ? item.rangeKm.toLocaleString() + ' km' : ''}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <button type="button" onClick={() => {
                              setEditingId(item.id);
                              setFormState({
                                modelName: item.modelName,
                                slug: item.slug,
                                manufacturer: item.manufacturer,
                                bodyType: item.bodyType,
                                typicalSeats: item.typicalSeats || '',
                                rangeKm: item.rangeKm ?? '',
                                cruiseSpeed: item.cruiseSpeed || '',
                                cabinHighlights: item.cabinHighlights || '',
                                notableOperators: item.notableOperators.join(', '),
                                operatingCountries: (item.operatingCountries || []).join(', '),
                                imageUrl: item.imageUrl || '',
                                imageCredit: item.imageCredit || '',
                                sortOrder: item.sortOrder,
                                isActive: item.isActive,
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }} className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] hover:bg-blue-50 dark:border-white/15 dark:bg-[#111827] dark:text-[#60A5FA]">Edit</button>
                            <button type="button" onClick={() => handleDelete(item.id, item.modelName)} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  {activeTab === 'lounges' &&
                    pagedLounges.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/50">
                        <td className="px-4 py-3 font-bold text-[#0F172A] dark:text-[#F8FAFC]">{item.loungeName}</td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-900 dark:bg-amber-950 dark:text-amber-300">{item.airportCode}</span>
                        </td>
                        <td className="px-4 py-3 text-[#475569] dark:text-slate-300">{item.city}, {item.country} {item.terminal ? '• ' + item.terminal : ''}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <button type="button" onClick={() => {
                              setEditingId(item.id);
                              setFormState({
                                loungeName: item.loungeName,
                                airportCode: item.airportCode,
                                airportName: item.airportName,
                                city: item.city,
                                country: item.country,
                                terminal: item.terminal || '',
                                accessNetworks: item.accessNetworks.join(', '),
                                eligibleCardsNote: item.eligibleCardsNote || '',
                                amenities: item.amenities.join(', '),
                                operatingHours: item.operatingHours || '',
                                rating: item.rating ?? '',
                                sortOrder: item.sortOrder,
                                isActive: item.isActive,
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }} className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] hover:bg-blue-50 dark:border-white/15 dark:bg-[#111827] dark:text-[#60A5FA]">Edit</button>
                            <button type="button" onClick={() => handleDelete(item.id, item.loungeName)} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  {activeTab === 'airlines' &&
                    pagedAirlines.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/50">
                        <td className="px-4 py-3 font-bold text-[#0F172A] dark:text-[#F8FAFC]">{item.name}</td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">{item.country}</span>
                          {item.iataCode ? <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">{item.iataCode}</span> : null}
                        </td>
                        <td className="px-4 py-3 text-[#475569] dark:text-slate-300">{item.airlineType} {item.alliance ? '• ' + item.alliance : ''}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <button type="button" onClick={() => {
                              setEditingId(item.id);
                              setFormState({
                                name: item.name,
                                iataCode: item.iataCode || '',
                                icaoCode: item.icaoCode || '',
                                country: item.country,
                                region: item.region || '',
                                airlineType: item.airlineType,
                                alliance: item.alliance || '',
                                hubAirports: item.hubAirports.join(', '),
                                loyaltyProgram: item.loyaltyProgram || '',
                                websiteUrl: item.websiteUrl || '',
                                logoUrl: item.logoUrl || '',
                                notes: item.notes || '',
                                sortOrder: item.sortOrder,
                                isActive: item.isActive,
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }} className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] hover:bg-blue-50 dark:border-white/15 dark:bg-[#111827] dark:text-[#60A5FA]">Edit</button>
                            <button type="button" onClick={() => handleDelete(item.id, item.name)} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  {activeTab === 'credit_cards' &&
                    pagedCreditCards.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/50">
                        <td className="px-4 py-3 font-bold text-[#0F172A] dark:text-[#F8FAFC]">{item.cardName}</td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">{item.issuerBank}</span>
                        </td>
                        <td className="px-4 py-3 text-[#475569] dark:text-slate-300">{item.annualFee || ''} {item.forexMarkup ? '• Forex: ' + item.forexMarkup : ''}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <button type="button" onClick={() => {
                              setEditingId(item.id);
                              setFormState({
                                cardName: item.cardName,
                                issuerBank: item.issuerBank,
                                country: item.country,
                                cardNetwork: item.cardNetwork || '',
                                airlinePartner: item.airlinePartner || '',
                                annualFee: item.annualFee || '',
                                rewardRate: item.rewardRate || '',
                                loungeBenefit: item.loungeBenefit || '',
                                forexMarkup: item.forexMarkup || '',
                                welcomeBenefit: item.welcomeBenefit || '',
                                highlights: item.highlights.join(', '),
                                applyUrl: item.applyUrl || '',
                                badgeText: item.badgeText || '',
                                sortOrder: item.sortOrder,
                                isFeatured: item.isFeatured,
                                isActive: item.isActive,
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }} className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] hover:bg-blue-50 dark:border-white/15 dark:bg-[#111827] dark:text-[#60A5FA]">Edit</button>
                            <button type="button" onClick={() => handleDelete(item.id, item.cardName)} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <AdminPaginationBar
              totalItems={activeFilteredCount}
              page={safePage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </main>
  );
}