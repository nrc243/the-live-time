'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

export function TheLiveTimeLogo({
  showTagline = true,
  className = '',
  href = '/',
}: {
  showTagline?: boolean;
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={`group inline-flex select-none items-center gap-3 ${className}`}
    >
      <svg
        viewBox="0 0 112 76"
        className="h-9 w-auto shrink-0 transition-transform duration-200 group-hover:scale-105"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M4 14C4 7.37258 9.37258 2 16 2H96C101.5 2 106.2 5.7 107.6 10.8L86 44H4V14Z"
          fill="#2563EB"
        />
        <path
          d="M4 50H108V62C108 68.6274 102.627 74 96 74H16C9.37258 74 4 68.6274 4 62V50Z"
          fill="#2563EB"
        />
        <rect x="15" y="16" width="18" height="14" rx="2.5" fill="#FFFFFF" />
        <path
          d="M21 16V30M27 16V30M15 21H21M27 21H33M15 25H21M27 25H33"
          stroke="#2563EB"
          strokeWidth="1.3"
        />
        <path d="M84 44L103 14H110L104 44H84Z" fill="#10B981" />
        <rect x="16" y="60" width="14" height="3.5" rx="1.75" fill="#FFFFFF" />
        <rect x="38" y="60" width="14" height="3.5" rx="1.75" fill="#FFFFFF" />
        <rect x="60" y="60" width="14" height="3.5" rx="1.75" fill="#FFFFFF" />
        <rect x="82" y="60" width="14" height="3.5" rx="1.75" fill="#FFFFFF" />
      </svg>

      <div className="flex flex-col leading-none">
        <span className="text-[22px] font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white">
          The<span className="text-[#1D4ED8] dark:text-blue-400">Live</span>Time
        </span>
        {showTagline && (
          <span className="mt-1 text-[9.5px] font-bold tracking-[0.14em] text-slate-500 dark:text-slate-300 uppercase dark:text-slate-500 dark:text-slate-300">
            CARDS - POINTS - TRAVEL
          </span>
        )}
      </div>
    </Link>
  );
}

interface NavItem {
  id: string;
  labelKey?:
    | 'navAttractions'
    | 'navCreditCards'
    | 'navBanking'
    | 'navAviation'
    | 'navPicks';
  label?: string;
  href: string;
  enabled: boolean;
  children?: Array<{ label: string; href: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'credit-cards', label: 'Credit Cards', href: '/credit-cards', enabled: true },
  {
    id: 'points-miles',
    label: 'Points & Miles',
    href: '/airlines-loyalty',
    enabled: true,
    children: [
      { label: 'Airline Loyalty Programmes', href: '/airlines-loyalty' },
      { label: 'Hotel Chain Programmes', href: '/hotels' },
    ],
  },
  {
    id: 'aviation',
    label: 'Aviation Hub',
    href: '/aviation',
    enabled: true,
    children: [
      { label: 'Airport Lounge List', href: '/aviation/lounges' },
      { label: 'Airlines List', href: '/aviation/airlines' },
      { label: 'Aircraft Type List', href: '/aviation/aircrafts' },
    ],
  },
  { id: 'attractions', label: 'Attractions & Places', href: '/attractions', enabled: true },
  { id: 'affiliate-picks', label: 'Affiliate Picks', href: '/affiliate-picks', enabled: true },
];

const LOCALES = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'zh', label: '中文' },
  { code: 'es', label: 'ES' },
  { code: 'ar', label: 'AR' },
  { code: 'ru', label: 'RU' },
  { code: 'vi', label: 'VI' },
  { code: 'ja', label: 'JA' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'mr', label: 'मराठी' },
];

export function SiteHeader({ currentLocale = 'en' }: { currentLocale?: string }) {
  const t = useTranslations('Header');
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [mobileSubOpen, setMobileSubOpen] = useState<string | null>('aviation');
  const [isDark, setIsDark] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('tlt_home_theme');
      const dark = saved === 'dark';
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
    } catch {
      // ignore storage issues
    }
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setOpenMenu(null);
  }, [pathname]);

  const setThemeMode = (next: 'light' | 'dark') => {
    const dark = next === 'dark';
    setIsDark(dark);
    try {
      localStorage.setItem('tlt_home_theme', next);
      document.documentElement.classList.toggle('dark', dark);
      window.dispatchEvent(new CustomEvent('tlt:theme-change', { detail: next }));
    } catch {
      // ignore
    }
  };

  const handleLocaleChange = (nextLocale: string) => {
    const localeCodes = new Set(LOCALES.map((l) => l.code));
    const segments = pathname.split('/').filter(Boolean);

    while (segments.length > 0 && localeCodes.has(segments[0])) {
      segments.shift();
    }

    const suffix = segments.length > 0 ? `/${segments.join('/')}` : '';
    router.push(`/${nextLocale}${suffix}`);
  };

  const isNavItemActive = (item: NavItem, localizedHref: string) => {
    if (item.href === '/') {
      return pathname === localizedHref || pathname === '/';
    }
    if (item.href === '/aviation') {
      return (
        pathname.startsWith(localizedHref) &&
        !pathname.startsWith(`/${currentLocale}/aviation/articles`)
      );
    }
    return pathname.startsWith(localizedHref);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] dark:border-slate-800 dark:bg-[#0d1528]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <TheLiveTimeLogo href={`/${currentLocale}`} />

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const localizedHref =
              item.href === '/'
                ? `/${currentLocale}`
                : `/${currentLocale}${item.href}`;

            if (!item.enabled) {
              return (
                <span
                  key={item.id}
                  className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-300"
                >
                  <span>{item.labelKey ? t(item.labelKey) : item.label}</span>
                  <span className="rounded bg-slate-100 dark:bg-[#1E293B] px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-300">
                    {t('badgeSoon')}
                  </span>
                </span>
              );
            }

            const isActive = isNavItemActive(item, localizedHref);

            if (item.children && item.children.length > 0) {
              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => setOpenMenu(item.id)}
                  onMouseLeave={() => setOpenMenu(null)}
                >
                  <Link
                    href={localizedHref}
                    onClick={() => setOpenMenu(null)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 dark:text-[#60A5FA] dark:bg-blue-950/80 dark:text-sky-300'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                  >
                    <span>{item.labelKey ? t(item.labelKey) : item.label}</span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-75" />
                  </Link>

                  {openMenu === item.id && (
                    <div className="absolute top-full left-0 z-40 w-56 pt-1">
                      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] py-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                        {item.children.map((sub) => (
                          <Link
                            key={sub.href}
                            href={`/${currentLocale}${sub.href}`}
                            onClick={() => setOpenMenu(null)}
                            className="block px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-sky-300"
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.id}
                href={localizedHref}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 dark:text-[#60A5FA] dark:bg-blue-950/80 dark:text-sky-300'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                {item.labelKey ? t(item.labelKey) : item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls: Theme Switch, Language Selector & Mobile Menu Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label="Theme mode switch"
            className="inline-flex items-center rounded-full border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#1E293B] p-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              aria-label="Light mode"
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 transition ${
                !isDark
                  ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-[#F8FAFC] shadow-2xs'
                  : 'text-slate-500 dark:text-slate-300 hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5 text-amber-500" />
              <span className="hidden sm:inline">Light</span>
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              aria-label="Dark mode"
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 transition ${
                isDark
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Dark</span>
            </button>
          </div>

          <select
            aria-label={t('selectLanguage')}
            value={currentLocale}
            onChange={(e) => handleLocaleChange(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-300 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {LOCALES.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] p-2 text-slate-700 dark:text-slate-200 transition hover:bg-slate-100 md:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Mobile Navigation Drawer (Replaces Horizontal Scrollbar) */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-4 py-3 shadow-lg md:hidden dark:border-slate-800 dark:bg-[#0d1528]"
        >
          <div className="flex flex-col space-y-1">
            {NAV_ITEMS.filter((item) => item.enabled).map((item) => {
              const localizedHref =
                item.href === '/'
                  ? `/${currentLocale}`
                  : `/${currentLocale}${item.href}`;
              const isActive = isNavItemActive(item, localizedHref);
              const title = item.labelKey ? t(item.labelKey) : item.label;

              if (item.children && item.children.length > 0) {
                const isExpanded = mobileSubOpen === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setMobileSubOpen(isExpanded ? null : item.id)
                      }
                      aria-expanded={isExpanded}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-bold transition ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 dark:text-[#60A5FA] dark:bg-blue-950/80 dark:text-sky-300'
                          : 'text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{title}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="space-y-1 border-t border-slate-200/70 px-3 py-2 dark:border-slate-800">
                        {item.children.map((sub) => {
                          const subHref = `/${currentLocale}${sub.href}`;
                          const isSubActive = pathname === subHref;
                          return (
                            <Link
                              key={sub.href}
                              href={subHref}
                              onClick={() => setMobileMenuOpen(false)}
                              className={`block rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                isSubActive
                                  ? 'bg-blue-600 text-white'
                                  : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-sky-300'
                              }`}
                            >
                              {sub.label}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.id}
                  href={localizedHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 dark:text-[#60A5FA] dark:bg-blue-950/80 dark:text-sky-300'
                      : 'text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {title}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}