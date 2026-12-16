'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  CreditCard,
  ExternalLink,
  LogOut,
  Plane,
  Sparkles,
  Tag,
  Ticket,
} from 'lucide-react';

interface AdminSubHeaderProps {
  locale: string;
  currentSection: string;
  publicHref?: string;
}

export function AdminSubHeader({
  locale,
  currentSection,
  publicHref,
}: AdminSubHeaderProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const navLinks = [
    { id: 'credit-cards', label: 'Credit Cards', href: '/' + locale + '/admin/credit-cards', icon: CreditCard },
    { id: 'banking', label: 'Banking', href: '/' + locale + '/admin/banking', icon: Building2 },
    { id: 'aviation', label: 'Aviation', href: '/' + locale + '/admin/aviation', icon: Plane },
    { id: 'attractions', label: 'Attractions', href: '/' + locale + '/admin/attractions', icon: Ticket },
    { id: 'klook', label: 'Klook', href: '/' + locale + '/admin/klook', icon: Tag },
    { id: 'picks', label: 'Affiliate Picks', href: '/' + locale + '/admin/picks', icon: Sparkles },
  ];

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
      });
    } finally {
      router.push('/' + locale + '/admin');
      router.refresh();
    }
  };

  return (
    <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
      <div className="flex flex-wrap items-center gap-1.5">
        <Link
          href={'/' + locale + '/admin'}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:ring-1 dark:ring-white/15 dark:hover:bg-slate-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Admin Hub</span>
        </Link>

        <div className="mx-1 hidden h-4 w-px bg-[#E2E8F0] dark:bg-white/10 sm:block" />

        {navLinks.map((item) => {
          const Icon = item.icon;
          const active = currentSection === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={
                active
                  ? 'inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3 py-1.5 text-xs font-bold text-white dark:bg-[#2563EB]'
                  : 'inline-flex items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-1.5 text-xs font-semibold text-[#475569] transition hover:border-[#E2E8F0] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-slate-300 dark:hover:border-white/10 dark:hover:bg-[#1E293B] dark:hover:text-white'
              }
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        {publicHref && (
          <a
            href={publicHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#1D4ED8] transition hover:bg-blue-50 dark:border-white/15 dark:bg-[#090D16] dark:text-[#60A5FA] dark:hover:bg-[#1E293B]"
          >
            <span>View Live</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}

        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );
}
