'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AviationSubNav({ locale }: { locale: string }) {
  const pathname = usePathname() || '';

  const items = [
    { href: `/${locale}/aviation`, label: 'Aviation Hub', exact: true },
    { href: `/${locale}/aviation/articles`, label: 'Articles', exact: false },
    { href: `/${locale}/aviation/aircrafts`, label: 'Aircrafts', exact: false },
    { href: `/${locale}/aviation/lounges`, label: 'Airport Lounges', exact: false },
    { href: `/${locale}/aviation/airlines`, label: 'Country-wise Airlines', exact: false },
    { href: `/${locale}/aviation/credit-cards`, label: 'Airline Credit Cards', exact: false },
  ];

  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2.5 no-scrollbar sm:px-6 lg:px-8">
        {items.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}