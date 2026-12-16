'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowUpRight, Building2, CreditCard, ExternalLink, Lock, Plane, RefreshCw, Search, Sparkles, Tag, Ticket } from 'lucide-react';

interface AdminSummary {
  articlesCount: number;
  aircraftsCount: number;
  loungesCount: number;
  airlinesCount: number;
  creditCardsCount: number;
  affiliatePicksCount: number;
  activeOffersCount: number;
}

type ManagerGroup = 'all' | 'finance' | 'aviation' | 'deals';
type QuickLinkItem = { label: string; href: string; external?: boolean };

export default function AdminDashboardHubPage() {
  const params = useParams();
  const locale = typeof params?.locale === 'string' ? params.locale : 'en';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForgotReset, setShowForgotReset] = useState(false);
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  const [resetSubmitting, setResetSubmitting] = useState(false);

  const [showAccountSettings, setShowAccountSettings] = useState(false);
  const [accountUsername, setAccountUsername] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [accountFeedback, setAccountFeedback] = useState<string | null>(null);
  const [accountSaving, setAccountSaving] = useState(false);
  const [syncingKkday, setSyncingKkday] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [activeGroup, setActiveGroup] = useState<ManagerGroup>('all');
  const [filterQuery, setFilterQuery] = useState('');

  const fetchSummary = async () => {
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/aviation', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setUnlocked(false);
        return false;
      }
      setSummary(data.summary || null);
      setUnlocked(true);
      return true;
    } catch {
      setIsError(true);
      setStatusMsg('Failed to connect to admin API.');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Invalid credentials.');
        setUnlocked(false);
        return;
      }
      setPassword('');
      await fetchSummary();
    } catch {
      setIsError(true);
      setStatusMsg('Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  const loadAccountProfile = async () => {
    try {
      const res = await fetch('/api/admin/auth/account', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data?.username === 'string') setAccountUsername(data.username);
      if (typeof data?.email === 'string') setAccountEmail(data.email);
    } catch {
      // ignore profile load failure
    }
  };

  useEffect(() => {
    if (unlocked) {
      void loadAccountProfile();
    }
  }, [unlocked]);

  const handleRequestResetToken = async () => {
    setResetSubmitting(true);
    setResetFeedback(null);
    try {
      const res = await fetch('/api/admin/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: resetIdentifier.trim() || username.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetFeedback(data?.error || 'Could not generate reset token.');
      } else {
        if (typeof data?.resetToken === 'string') setResetTokenInput(data.resetToken);
        setResetFeedback(data?.message || 'Reset token ready.');
      }
    } catch {
      setResetFeedback('Unable to send reset request right now.');
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setResetSubmitting(true);
    setResetFeedback(null);
    try {
      const res = await fetch('/api/admin/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetTokenInput.trim(), newPassword: resetNewPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetFeedback(data?.error || 'Password reset failed.');
      } else {
        setResetNewPassword('');
        setResetFeedback(data?.message || 'Password updated. Sign in with your new password.');
      }
    } catch {
      setResetFeedback('Unable to reset password right now.');
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleUpdateAccount = async (e: FormEvent) => {
    e.preventDefault();
    setAccountSaving(true);
    setAccountFeedback(null);
    try {
      const res = await fetch('/api/admin/auth/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: accountUsername.trim(),
          email: accountEmail.trim(),
          currentPassword: currentPasswordInput,
          newPassword: newPasswordInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAccountFeedback(data?.error || 'Could not update account credentials.');
      } else {
        if (typeof data?.username === 'string') {
          setAccountUsername(data.username);
          setUsername(data.username);
        }
        if (typeof data?.email === 'string') setAccountEmail(data.email);
        setCurrentPasswordInput('');
        setNewPasswordInput('');
        setAccountFeedback('Admin username, email, and/or password updated.');
      }
    } catch {
      setAccountFeedback('Error saving account credentials.');
    } finally {
      setAccountSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    setPassword('');
    setSummary(null);
    setUnlocked(false);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (active && d?.authenticated) {
          fetchSummary();
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleTriggerKkdaySync = async () => {
    setSyncingKkday(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/sync/kkday', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'KKday sync failed.');
      } else {
        setStatusMsg('KKday sync complete: ' + data.synced + ' attractions updated (' + data.newlyGeneratedLinks + ' new links generated).');
        fetchSummary();
      }
    } catch {
      setIsError(true);
      setStatusMsg('Network error triggering KKday sync.');
    } finally {
      setSyncingKkday(false);
    }
  };

  const managers = useMemo(
    () => [
      {
        id: 'credit-cards',
        group: 'finance' as const,
        badge: 'CREDIT CARDS',
        badgeClass: 'bg-blue-600 text-white dark:bg-[#3B82F6] dark:text-white',
        icon: CreditCard,
        title: 'Credit Cards & Hero Spotlight',
        description: 'Manage Indian credit cards, Home Hero Banner Spotlight (Card of the Week), featured list order, fees, and affiliate URLs.',
        href: '/' + locale + '/admin/credit-cards',
        cta: 'Manage Credit Cards',
        quickLinks: [{ label: 'Public Cards', href: '/' + locale + '/credit-cards', external: true }] as QuickLinkItem[],
      },
      {
        id: 'banking',
        group: 'finance' as const,
        badge: 'BANKING & SAVINGS',
        badgeClass: 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-white',
        icon: Building2,
        title: 'Savings Accounts & Banks',
        description: 'Update savings account referral links, interest rate slabs, hero products, and Indian bank directory details.',
        href: '/' + locale + '/admin/banking',
        cta: 'Manage Banks',
        quickLinks: [{ label: 'Public Banking', href: '/' + locale + '/banking', external: true }] as QuickLinkItem[],
      },
      {
        id: 'aviation',
        group: 'aviation' as const,
        badge: 'AVIATION CMS',
        badgeClass: 'bg-indigo-600 text-white dark:bg-indigo-500 dark:text-white',
        icon: Plane,
        title: 'Aviation Content & Directories',
        description: 'Publish Aviation Articles, edit Aircraft fleet specs, maintain Airport Lounges, Airlines, and Airline Loyalty cards.',
        href: '/' + locale + '/admin/aviation',
        cta: 'Manage Aviation',
        quickLinks: [
          { label: 'Articles', href: '/' + locale + '/admin/aviation?tab=articles', external: false },
          { label: 'Aircrafts', href: '/' + locale + '/admin/aviation?tab=aircrafts', external: false },
          { label: 'Lounges', href: '/' + locale + '/admin/aviation?tab=lounges', external: false },
          { label: 'Airlines', href: '/' + locale + '/admin/aviation?tab=airlines', external: false },
        ] as QuickLinkItem[],
      },
      {
        id: 'attractions',
        group: 'deals' as const,
        badge: 'ATTRACTIONS',
        badgeClass: 'bg-amber-600 text-white dark:bg-amber-500 dark:text-white',
        icon: Ticket,
        title: 'Attractions & Partner Offers',
        description: 'Control attraction listings, ticket pricing, availability status, and verified Viator, Klook & KKday booking rows.',
        href: '/' + locale + '/admin/attractions',
        cta: 'Manage Attractions',
        quickLinks: [{ label: 'Public Attractions', href: '/' + locale + '/attractions', external: true }] as QuickLinkItem[],
      },
      {
        id: 'klook',
        group: 'deals' as const,
        badge: 'PROMO CAMPAIGNS',
        badgeClass: 'bg-teal-600 text-white dark:bg-teal-500 dark:text-white',
        icon: Tag,
        title: 'Klook Promo Campaigns',
        description: 'Apply or revoke destination-specific Klook discount promo codes across eligible attraction comparison cards.',
        href: '/' + locale + '/admin/klook',
        cta: 'Manage Klook Promos',
        quickLinks: [] as QuickLinkItem[],
      },
      {
        id: 'picks',
        group: 'deals' as const,
        badge: 'AFFILIATE PICKS',
        badgeClass: 'bg-orange-600 text-white dark:bg-orange-500 dark:text-white',
        icon: Sparkles,
        title: 'Affiliate Picks Catalog',
        description: 'Curate category-wise travel gear, eSIMs, forex tools, and lifestyle recommendations for the Affiliate Picks page.',
        href: '/' + locale + '/admin/picks',
        cta: 'Manage Affiliate Picks',
        quickLinks: [{ label: 'Public Picks', href: '/' + locale + '/affiliate-picks', external: true }] as QuickLinkItem[],
      },
      {
        id: 'x-posts',
        group: 'deals' as const,
        badge: 'X HIGHLIGHTS',
        badgeClass: 'bg-sky-600 text-white dark:bg-sky-500 dark:text-white',
        icon: Sparkles,
        title: 'Highlighted X Posts (@the_live_time)',
        description: 'Pick and order specific X posts to feature in the Live on X section on the landing page.',
        href: '/' + locale + '/admin/x-posts',
        cta: 'Manage X Posts',
        quickLinks: [{ label: 'View on X', href: 'https://x.com/the_live_time', external: true }] as QuickLinkItem[],
      },
    ],
    [locale]
  );

  const visibleManagers = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return managers.filter((m) => {
      if (activeGroup !== 'all' && m.group !== activeGroup) return false;
      if (!q) return true;
      return (m.badge + ' ' + m.title + ' ' + m.description).toLowerCase().includes(q);
    });
  }, [managers, activeGroup, filterQuery]);

  const statCards = useMemo(() => {
    if (!summary) return [];
    return [
      { label: 'Articles', val: summary.articlesCount, href: '/' + locale + '/admin/aviation?tab=articles' },
      { label: 'Aircrafts', val: summary.aircraftsCount, href: '/' + locale + '/admin/aviation?tab=aircrafts' },
      { label: 'Lounges', val: summary.loungesCount, href: '/' + locale + '/admin/aviation?tab=lounges' },
      { label: 'Airlines', val: summary.airlinesCount, href: '/' + locale + '/admin/aviation?tab=airlines' },
      { label: 'Airline Cards', val: summary.creditCardsCount, href: '/' + locale + '/admin/aviation?tab=credit_cards' },
      { label: 'Affiliate Picks', val: summary.affiliatePicksCount, href: '/' + locale + '/admin/picks' },
      { label: 'Attraction Offers', val: summary.activeOffersCount, href: '/' + locale + '/admin/attractions' },
    ];
  }, [summary, locale]);

  return (
    <main className='min-h-screen bg-[#F8FAFC] px-4 py-8 text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC] sm:px-6 lg:px-8'>
      <div className='mx-auto max-w-6xl space-y-6'>
        <div className='rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#111827] sm:p-8'>
          <div className='flex flex-wrap items-start justify-between gap-4'>
            <div>
              <span className='inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-bold tracking-wider text-[#1D4ED8] uppercase dark:border-sky-400/25 dark:bg-[#090D16] dark:text-[#60A5FA]'>
                The Live Time &bull; Control Center
              </span>
              <h1 className='mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl'>
                Backend Management Hub
              </h1>
              <p className='mt-1.5 max-w-2xl text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8] sm:text-sm'>
                Manage credit cards, hero spotlights, banking offers, aviation directories, attractions, and partner sync jobs from one workspace.
              </p>
            </div>

            {unlocked ? (
              <div className='flex items-center gap-2'>
                <button
                  type='button'
                  onClick={() => fetchSummary()}
                  disabled={loading}
                  className='inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F172A] transition hover:bg-slate-100 dark:hover:bg-[#1E293B] disabled:opacity-60 dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:bg-slate-700'
                >
                  <RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
                  <span>Refresh</span>
                </button>
                <button
                  type='button'
                  onClick={() => setShowAccountSettings((v) => !v)}
                  className='inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F172A] transition hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:bg-slate-700'
                >
                  <span>{showAccountSettings ? 'Close Account' : 'Username & Password'}</span>
                </button>
                <button
                  type='button'
                  onClick={handleLogout}
                  className='inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950'
                >
                  <Lock className='h-3.5 w-3.5' />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : null}
          </div>

          {!unlocked ? (
            <form onSubmit={handleLogin} className='mt-6 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end'>
              <div>
                <label className='block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]'>
                  Admin Username or Email
                </label>
                <input
                  type='text'
                  autoComplete='username'
                  required
                  placeholder='admin or you@domain.com'
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className='mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:focus:border-[#60A5FA]'
                />
              </div>
              <div>
                <label className='block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]'>
                  Password
                </label>
                <input
                  type='password'
                  autoComplete='current-password'
                  required
                  placeholder='Enter admin password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className='mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:focus:border-[#60A5FA]'
                />
              </div>
              <button
                type='submit'
                disabled={loading}
                className='rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#1E40AF] disabled:opacity-60 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]'
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <div className='space-y-6'>
              {statCards.length > 0 ? (
                <div className='mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7'>
                  {statCards.map((stat) => (
                    <Link
                      key={stat.label}
                      href={stat.href}
                      className='group rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center transition hover:-translate-y-0.5 hover:border-[#1D4ED8]/40 hover:bg-white dark:border-white/10 dark:bg-[#090D16] dark:hover:border-sky-400/40 dark:hover:bg-[#1E293B]'
                    >
                      <div className='text-xl font-black text-[#0F172A] tabular-nums group-hover:text-[#1D4ED8] dark:text-[#F8FAFC] dark:group-hover:text-[#60A5FA]'>
                        {stat.val}
                      </div>
                      <div className='mt-0.5 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]'>
                        {stat.label}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : null}

              <div className='flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5 dark:border-white/10'>
                <div className='flex flex-wrap items-center gap-1.5'>
                  {[
                    { id: 'all' as const, label: 'All Managers (6)' },
                    { id: 'finance' as const, label: 'Cards & Banking' },
                    { id: 'aviation' as const, label: 'Aviation CMS' },
                    { id: 'deals' as const, label: 'Attractions & Picks' },
                  ].map((tab) => {
                    const active = activeGroup === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type='button'
                        onClick={() => setActiveGroup(tab.id)}
                        className={active ? 'rounded-full bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-bold text-white transition dark:bg-[#3B82F6] dark:text-white' : 'rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-bold text-[#475569] transition hover:text-[#0F172A] dark:border-white/10 dark:bg-[#1E293B] dark:text-slate-300 dark:hover:text-white'}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className='relative w-full sm:w-64'>
                  <Search className='pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]' />
                  <input
                    type='search'
                    value={filterQuery}
                    onChange={(e) => setFilterQuery(e.target.value)}
                    placeholder='Filter workspace tools...'
                    className='w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pr-3 pl-8 text-xs font-medium text-[#0F172A] placeholder:text-[#475569] focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8] dark:focus:border-[#60A5FA]'
                  />
                </div>
              </div>

              <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
                {visibleManagers.map((mgr) => {
                  const Icon = mgr.icon;
                  return (
                    <div
                      key={mgr.id}
                      className='flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-5 transition hover:-translate-y-0.5 hover:border-[#1D4ED8]/40 hover:bg-white hover:shadow-md dark:border-white/10 dark:bg-[#090D16]/80 dark:hover:border-sky-400/35 dark:hover:bg-[#162032]'
                    >
                      <div>
                        <div className='flex items-center justify-between gap-2'>
                          <span className={'rounded-md px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase ' + mgr.badgeClass}>
                            {mgr.badge}
                          </span>
                          <Icon className='h-4 w-4 text-[#475569] dark:text-[#94A3B8]' />
                        </div>

                        <h2 className='mt-3 text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]'>
                          {mgr.title}
                        </h2>
                        <p className='mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]'>
                          {mgr.description}
                        </p>

                        {mgr.quickLinks.length > 0 ? (
                          <div className='mt-3 flex flex-wrap gap-1.5'>
                            {mgr.quickLinks.map((ql) =>
                              ql.external ? (
                                <a
                                  key={ql.label}
                                  href={ql.href}
                                  target='_blank'
                                  rel='noopener noreferrer'
                                  className='inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#475569] transition hover:text-[#1D4ED8] dark:border-white/10 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:text-[#60A5FA]'
                                >
                                  <span>{ql.label}</span>
                                  <ExternalLink className='h-2.5 w-2.5' />
                                </a>
                              ) : (
                                <Link
                                  key={ql.label}
                                  href={ql.href}
                                  className='rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#475569] transition hover:text-[#1D4ED8] dark:border-white/10 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:text-[#60A5FA]'
                                >
                                  {ql.label}
                                </Link>
                              )
                            )}
                          </div>
                        ) : null}
                      </div>

                      <Link
                        href={mgr.href}
                        className='mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]'
                      >
                        <span>{mgr.cta}</span>
                        <ArrowUpRight className='h-3.5 w-3.5' />
                      </Link>
                    </div>
                  );
                })}
              </div>

              <div className='rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-white/10 dark:bg-[#090D16]'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div>
                    <h3 className='text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]'>
                      Partner Feed Sync &amp; Quick Tools
                    </h3>
                    <p className='mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]'>
                      Run on-demand partner link generation and inspect your live XML sitemap.
                    </p>
                  </div>
                  <div className='flex flex-wrap items-center gap-2'>
                    <button
                      type='button'
                      disabled={syncingKkday}
                      onClick={handleTriggerKkdaySync}
                      className='inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:ring-1 dark:ring-white/15 dark:hover:bg-slate-700'
                    >
                      <RefreshCw className={syncingKkday ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
                      <span>{syncingKkday ? 'Syncing KKday Links...' : 'Sync KKday Attraction Links'}</span>
                    </button>
                    <a
                      href='/sitemap.xml'
                      target='_blank'
                      rel='noopener noreferrer'
                      className='inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] transition hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC] dark:hover:bg-[#1E293B]'
                    >
                      <span>Sitemap.xml</span>
                      <ExternalLink className='h-3 w-3' />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {unlocked && showAccountSettings ? (
            <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-white/10 dark:bg-[#090D16]">
              <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">Admin Username, Email &amp; Password</h2>
              <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                Enter your current password to update your admin username, recovery email, or password.
              </p>
              <form onSubmit={handleUpdateAccount} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  value={accountUsername}
                  onChange={(e) => setAccountUsername(e.target.value)}
                  placeholder="Admin username"
                  required
                  className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                />
                <input
                  type="email"
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                  placeholder="Recovery email"
                  className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                />
                <input
                  type="password"
                  value={currentPasswordInput}
                  onChange={(e) => setCurrentPasswordInput(e.target.value)}
                  placeholder="Current password *"
                  required
                  className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                />
                <input
                  type="password"
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="New password (optional)"
                  className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
                />
                <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={accountSaving}
                    className="rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E40AF] disabled:opacity-60 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
                  >
                    {accountSaving ? 'Saving...' : 'Save Credentials'}
                  </button>
                  {accountFeedback ? (
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{accountFeedback}</span>
                  ) : null}
                </div>
              </form>
            </div>
          ) : null}

          {statusMsg ? (
            <div
              className={isError ? 'mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/60 dark:text-rose-200' : 'mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-200'}
            >
              {statusMsg}
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}