'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  CURRENCY_OPTIONS,
  useCurrency,
  type SupportedCurrency,
} from '@/lib/currency';

interface NavItem {
  labelKey:
    | 'navAttractions'
    | 'navCreditCards'
    | 'navBanking'
    | 'navAviation'
    | 'navPicks';
  href: string;
  enabled: boolean;
  children?: Array<{ label: string; href: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { labelKey: 'navAttractions', href: '/', enabled: true },
  { labelKey: 'navCreditCards', href: '/credit-cards', enabled: false },
  { labelKey: 'navBanking', href: '/banking', enabled: false },
  {
    labelKey: 'navAviation',
    href: '/aviation',
    enabled: true,
    children: [
      { label: 'Aviation Hub', href: '/aviation' },
      { label: 'Articles', href: '/aviation/articles' },
      { label: 'Aircrafts', href: '/aviation/aircrafts' },
      { label: 'Airport Lounges', href: '/aviation/lounges' },
      { label: 'Country-wise Airlines', href: '/aviation/airlines' },
      { label: 'Airline Credit Cards', href: '/aviation/credit-cards' },
    ],
  },
  { labelKey: 'navPicks', href: '/picks', enabled: true },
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
  const { currency, setCurrency } = useCurrency();
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const handleLocaleChange = (nextLocale: string) => {
    const localeCodes = new Set(LOCALES.map((l) => l.code));
    const segments = pathname.split('/').filter(Boolean);

    while (segments.length > 0 && localeCodes.has(segments[0])) {
      segments.shift();
    }

    const suffix = segments.length > 0 ? `/${segments.join('/')}` : '';
    router.push(`/${nextLocale}${suffix}`);
  };

  return (
    <header className="relative z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href={`/${currentLocale}`}
          className="flex items-center gap-2 text-base font-extrabold tracking-tight text-slate-900"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500 text-xs font-black text-white">
            TLT
          </span>
          <span>{t('brandName')}</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const localizedHref =
              item.href === '/'
                ? `/${currentLocale}`
                : `/${currentLocale}${item.href}`;

            if (!item.enabled) {
              return (
                <span
                  key={item.labelKey}
                  className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-400"
                >
                  <span>{t(item.labelKey)}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                    {t('badgeSoon')}
                  </span>
                </span>
              );
            }

            const isActive =
              item.href === '/'
                ? pathname === localizedHref || pathname === '/'
                : pathname.startsWith(localizedHref);

            if (item.children && item.children.length > 0) {
              return (
                <div
                  key={item.labelKey}
                  className="relative"
                  onMouseEnter={() => setOpenMenu(item.labelKey)}
                  onMouseLeave={() => setOpenMenu(null)}
                >
                  <Link
                    href={localizedHref}
                    onClick={() => setOpenMenu(null)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-orange-50 text-orange-700'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span>{t(item.labelKey)}</span>
                    <span className="text-[10px] opacity-70">&#9662;</span>
                  </Link>

                  {openMenu === item.labelKey && (
                    <div className="absolute top-full left-0 z-40 w-56 pt-1">
                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
                        {item.children.map((sub) => (
                          <Link
                            key={sub.href}
                            href={`/${currentLocale}${sub.href}`}
                            onClick={() => setOpenMenu(null)}
                            className="block px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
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
                key={item.labelKey}
                href={localizedHref}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-orange-50 text-orange-700'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>

        {/* Currency (INR Default) + Language Switchers */}
        <div className="flex items-center gap-2">
          <select
            aria-label="Select currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-300 focus:outline-none"
          >
            {CURRENCY_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label={t('selectLanguage')}
            value={currentLocale}
            onChange={(e) => handleLocaleChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-300 focus:outline-none"
          >
            {LOCALES.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile Primary Navigation Strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2 no-scrollbar md:hidden"
      >
        {NAV_ITEMS.filter((item) => item.enabled).map((item) => {
          const localizedHref =
            item.href === '/'
              ? `/${currentLocale}`
              : `/${currentLocale}${item.href}`;
          const isActive =
            item.href === '/'
              ? pathname === localizedHref || pathname === '/'
              : pathname.startsWith(localizedHref);

          return (
            <Link
              key={item.labelKey}
              href={localizedHref}
              className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                isActive
                  ? 'bg-orange-50 text-orange-700'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}