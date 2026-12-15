'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Tag,
  Ticket,
  Landmark,
  Building,
  Mountain,
  Compass,
  Sparkles,
  Train,
  ChevronDown,
  Menu,
  X,
  Globe,
  Coins,
} from 'lucide-react';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { SUPPORTED_LANGUAGES, type AppLocale } from '@/i18n/routing';
import { SUPPORTED_COUNTRIES, useCurrency } from '@/lib/currency';

export const SUBCATEGORY_ITEMS = [
  { key: 'theme_park', icon: Ticket },
  { key: 'landmark', icon: Landmark },
  { key: 'museum', icon: Building },
  { key: 'nature_mountain', icon: Mountain },
  { key: 'tour', icon: Compass },
  { key: 'show', icon: Sparkles },
  { key: 'pass_transport', icon: Train },
] as const;

export function Navbar({
  selectedCategory,
  onSelectCategory,
  onSelectPromoOnly,
}: {
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
  onSelectPromoOnly?: (promoOnly: boolean) => void;
}) {
  const tNav = useTranslations('Navbar');
  const tFilters = useTranslations('Filters');
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const { country, setCountryCode } = useCurrency();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLocaleChange = (nextLocale: string) => {
    router.replace(pathname, { locale: nextLocale as AppLocale });
  };

  const handlePickSubcategory = (categoryKey: string, promoOnly = false) => {
    onSelectCategory?.(categoryKey);
    onSelectPromoOnly?.(promoOnly);
    setDropdownOpen(false);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 font-mono text-sm font-bold text-white shadow-xs">
            TLT
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
              The Live Time
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-300 sm:block">
              {tNav('tagline')}
            </span>
          </div>
        </Link>

        {/* Desktop Nav: Deals & Coupons Subcategory Dropdown + Promo Codes */}
        <nav className="hidden items-center gap-2 lg:flex">
          <div
            className="relative"
            onMouseEnter={() => setDropdownOpen(true)}
            onMouseLeave={() => setDropdownOpen(false)}
          >
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-100 hover:text-indigo-600"
            >
              <Tag className="h-4 w-4 text-indigo-600" />
              {tNav('dealsMenu')}
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute left-0 top-full w-72 pt-1.5">
                <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-2 shadow-xl shadow-slate-200/60">
                  <a
                    href="#deals"
                    onClick={() => handlePickSubcategory('all', false)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition ${
                      selectedCategory === 'all'
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <span>{tNav('allDeals')}</span>
                  </a>

                  <div className="my-1.5 border-t border-slate-100 px-3 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                    {tNav('browseByCategory')}
                  </div>

                  <div className="space-y-0.5">
                    {SUBCATEGORY_ITEMS.map(({ key, icon: Icon }) => {
                      const active = selectedCategory === key;
                      return (
                        <a
                          key={key}
                          href="#deals"
                          onClick={() => handlePickSubcategory(key, false)}
                          className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                            active
                              ? 'bg-indigo-50 font-semibold text-indigo-700'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0 text-indigo-600" />
                          <span>{tFilters(key)}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <a
            href="#deals"
            onClick={() => handlePickSubcategory('all', true)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 transition hover:bg-slate-100 hover:text-indigo-600"
          >
            <Ticket className="h-4 w-4 text-emerald-600" />
            {tNav('promoCodes')}
          </a>
        </nav>

        {/* Country/Currency & Language Switchers */}
        <div className="hidden items-center gap-2 md:flex">
          <div className="relative flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-300">
            <Coins className="mr-1.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <select
              aria-label={tNav('countryCurrency')}
              value={country.code}
              onChange={(e) => setCountryCode(e.target.value)}
              className="cursor-pointer bg-transparent pr-1 font-semibold text-slate-800 dark:text-[#F8FAFC] focus:outline-none"
            >
              {SUPPORTED_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.currency})
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-300">
            <Globe className="mr-1.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <select
              aria-label={tNav('language')}
              value={locale}
              onChange={(e) => handleLocaleChange(e.target.value)}
              className="cursor-pointer bg-transparent pr-1 font-semibold text-slate-800 dark:text-[#F8FAFC] focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="space-y-3 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-4 py-4 md:hidden">
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] p-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
              <span className="flex items-center gap-1 text-slate-700 dark:text-slate-200">
                <Coins className="h-3.5 w-3.5 text-indigo-600" />
                {tNav('countryCurrency')}
              </span>
              <select
                value={country.code}
                onChange={(e) => setCountryCode(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-900 dark:text-[#F8FAFC] focus:outline-none"
              >
                {SUPPORTED_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.currency})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] p-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
              <span className="flex items-center gap-1 text-slate-700 dark:text-slate-200">
                <Globe className="h-3.5 w-3.5 text-indigo-600" />
                {tNav('language')}
              </span>
              <select
                value={locale}
                onChange={(e) => {
                  handleLocaleChange(e.target.value);
                  setMobileOpen(false);
                }}
                className="bg-transparent text-xs font-bold text-slate-900 dark:text-[#F8FAFC] focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-1">
            <a
              href="#deals"
              onClick={() => handlePickSubcategory('all', false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 dark:text-[#F8FAFC] hover:bg-slate-50"
            >
              <Tag className="h-4 w-4 text-indigo-600" />
              {tNav('allDeals')}
            </a>
            <a
              href="#deals"
              onClick={() => handlePickSubcategory('all', true)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            >
              <Ticket className="h-4 w-4 text-emerald-600" />
              {tNav('promoCodes')}
            </a>
          </div>

          <div className="border-t border-slate-100 pt-2">
            <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              {tNav('browseByCategory')}
            </p>
            <div className="grid grid-cols-1 gap-1">
              {SUBCATEGORY_ITEMS.map(({ key, icon: Icon }) => (
                <a
                  key={key}
                  href="#deals"
                  onClick={() => handlePickSubcategory(key, false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 hover:text-indigo-600"
                >
                  <Icon className="h-4 w-4 text-indigo-600" />
                  {tFilters(key)}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}