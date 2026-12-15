'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AdminNavBar({ locale }: { locale: string }) {
  const pathname = usePathname() || '';

  const links = [
    { href: `/${locale}/admin`, label: 'Admin Hub', exact: true },
    { href: `/${locale}/admin/credit-cards`, label: 'Credit Cards', exact: false },
    { href: `/${locale}/admin/banking`, label: 'Banking', exact: false },
    { href: `/${locale}/admin/aviation`, label: 'Aviation CMS', exact: false },
    { href: `/${locale}/admin/picks`, label: 'Affiliate Picks', exact: false },
    { href: `/${locale}/admin/klook`, label: 'Klook Campaigns', exact: false },
    { href: `/${locale}/admin/attractions`, label: 'Attractions', exact: false },
  ];

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-900 px-4 py-3 text-white shadow-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-2 rounded-md bg-orange-500 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
          Backend
        </span>
        {links.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                isActive
                  ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-[#F8FAFC] shadow-2xs'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="flex items-center gap-3 text-xs">
        <Link
          href={`/${locale}/credit-cards`}
          target="_blank"
          className="font-semibold text-slate-300 hover:text-white"
        >
          Cards {'\u2197'}
        </Link>
        <Link
          href={`/${locale}/aviation`}
          target="_blank"
          className="font-semibold text-slate-300 hover:text-white"
        >
          Aviation {'\u2197'}
        </Link>
        <Link
          href={`/${locale}/picks`}
          target="_blank"
          className="font-semibold text-slate-300 hover:text-white"
        >
          Picks {'\u2197'}
        </Link>
        <Link
          href={`/${locale}`}
          target="_blank"
          className="font-semibold text-slate-300 hover:text-white"
        >
          Home {'\u2197'}
        </Link>
      </div>
    </div>
  );
}