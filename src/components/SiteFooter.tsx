'use client';


import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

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
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              href={`/${currentLocale}`}
              className="inline-flex items-center gap-2 text-lg font-black tracking-tight text-slate-900"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500 text-xs font-black text-white">
                TLT
              </span>
              <span>The Live Time</span>
            </Link>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
              Independent travel attraction price comparison and bank card offer
              finder. We compare live ticket tiers across trusted partners and
              redirect you directly to your chosen platform to complete your
              booking.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs font-semibold text-slate-600">
              <a
                href="https://x.com/the_live_time"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-slate-100 px-2.5 py-1.5 transition hover:bg-slate-200 hover:text-slate-900"
              >
                X (@the_live_time)
              </a>
              <a
                href="https://instagram.com/the_live_time"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-slate-100 px-2.5 py-1.5 transition hover:bg-slate-200 hover:text-slate-900"
              >
                Instagram
              </a>
              <a
                href="https://www.facebook.com/thelivetimenews/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-slate-100 px-2.5 py-1.5 transition hover:bg-slate-200 hover:text-slate-900"
              >
                Facebook
              </a>
              <a
                href="https://www.youtube.com/@the_live_time1"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-slate-100 px-2.5 py-1.5 transition hover:bg-slate-200 hover:text-slate-900"
              >
                YouTube
              </a>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href={`/${currentLocale}`}
                  className="transition hover:text-orange-600"
                >
                  Compare Attractions
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLocale}/about`}
                  className="transition hover:text-orange-600"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLocale}/contact`}
                  className="transition hover:text-orange-600"
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Legal &amp; Disclosures
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href={`/${currentLocale}/privacy-policy`}
                  className="transition hover:text-orange-600"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLocale}/terms`}
                  className="transition hover:text-orange-600"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLocale}/affiliate-disclosure`}
                  className="transition hover:text-orange-600"
                >
                  Affiliate &amp; Advertising Disclosure
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 text-xs leading-relaxed text-slate-400">
          <p>
            Disclosure: The Live Time does not sell tickets or process bookings
            directly. Outbound Compare &amp; Go links redirect to official
            partner platforms and may earn an affiliate commission at no extra
            cost to you. Prices and availability are subject to change on the
            destination booking site.
          </p>
          <p className="mt-2 font-medium text-slate-500">
            &copy; {year} The Live Time (thelivetime.com). All rights reserved.{typeof clickCount === 'number' ? ` - \uD83D\uDD17 ${clickCount.toLocaleString()} ${clickCount === 1 ? 'Click' : 'Clicks'}` : ''}
          </p>
        </div>
      </div>
    </footer>
  );
}