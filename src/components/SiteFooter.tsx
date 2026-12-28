'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { TheLiveTimeLogo } from './SiteHeader';

export function SiteFooter({ currentLocale }: { currentLocale: string }) {
  const [clickCount, setClickCount] = useState<number | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<number>;
      if (typeof custom.detail === 'number') setClickCount(custom.detail);
    };
    window.addEventListener('tlt:total-clicks', handler);
    return () => window.removeEventListener('tlt:total-clicks', handler);
  }, []);

  const pathname = usePathname();
  if (pathname?.includes('/admin') || pathname?.includes('/login')) {
    return null;
  }

  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200/90 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 transition-colors dark:border-slate-800/90 dark:bg-[#090D16] dark:text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <TheLiveTimeLogo href={`/${currentLocale}`} />
            <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-300 sm:text-sm dark:text-slate-300">
              Independent credit card insights, airport lounge access guides,
              aviation fleet analysis, and attraction price comparison across
              trusted partner platforms.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <a
                href="https://x.com/the_live_time"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-200/80 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                X (@the_live_time)
              </a>
              <a
                href="https://instagram.com/the_live_time"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-200/80 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Instagram
              </a>
              <a
                href="https://www.facebook.com/thelivetimenews/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-200/80 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Facebook
              </a>
              <a
                href="https://www.youtube.com/@the_live_time1"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-200/80 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                YouTube
              </a>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold tracking-wider text-slate-900 dark:text-[#F8FAFC] uppercase dark:text-slate-200">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href={`/${currentLocale}/credit-cards`}
                  className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                >
                  Credit Cards
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLocale}/banking`}
                  className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                >
                  Banking
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLocale}/articles`}
                  className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                >
                  Articles
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLocale}/lounges`}
                  className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                >
                  Lounges
                </Link>
              </li>
              {/* <li>
                <Link
                  href={`/${currentLocale}/attractions`}
                  className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                >
                  Attractions &amp; Deals
                </Link>
              </li> */}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-bold tracking-wider text-slate-900 dark:text-[#F8FAFC] uppercase dark:text-slate-200">
              Legal &amp; Disclosures
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href={`/${currentLocale}/about`}
                  className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLocale}/contact`}
                  className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLocale}/privacy-policy`}
                  className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLocale}/terms`}
                  className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                >
                  Terms of Service
                </Link>
              </li>
              {/* <li>
                <Link
                  href={`/${currentLocale}/affiliate-disclosure`}
                  className="transition hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]"
                >
                  Affiliate &amp; Advertising Disclosure
                </Link>
              </li> */}
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200/70 pt-6 text-xs leading-relaxed text-slate-500 dark:text-slate-300 dark:border-slate-800/80 dark:text-slate-500">
          <p>
            Disclosure: The Live Time does not sell tickets or process bookings
            directly. Outbound Compare &amp; Go links redirect to official
            partner platforms and may earn an affiliate commission at no extra
            cost to you. Prices and availability are subject to change on the
            destination booking site.
          </p>
          <p className="mt-2 font-medium text-slate-500 dark:text-[#94A3B8] dark:text-slate-300">
            &copy; {year} The Live Time (thelivetime.com). All rights reserved.{typeof clickCount === 'number' ? ` - 🔗 ${clickCount.toLocaleString()} ${clickCount === 1 ? 'Click' : 'Clicks'}` : ''}
          </p>
        </div>
      </div>
    </footer>
  );
}