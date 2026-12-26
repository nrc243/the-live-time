import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Info } from 'lucide-react';
import { getActiveAffiliatePicks } from '@/lib/data/affiliate-picks';
import type { AffiliatePickItem } from '@/lib/affiliate-categories';
import { AffiliatePicksExplorer } from '@/components/AffiliatePicksExplorer';

interface LocalePageProps {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = {
  title: 'Affiliate Picks & Travel Essentials | The Live Time',
  description:
    'Tested, vetted, and recommended gear, global eSIMs, and smart travel tools curated by The Live Time.',
  openGraph: {
    title: 'Affiliate Picks & Travel Essentials | The Live Time',
    description:
      'Tested, vetted, and recommended gear, global eSIMs, and smart travel tools curated by The Live Time.',
    url: 'https://thelivetime.com/en/picks',
    siteName: 'The Live Time',
    type: 'website',
    images: [{ url: '/og-preview.png?v3', width: 1200, height: 630, alt: 'The Live Time' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@the_live_time',
    title: 'Affiliate Picks & Travel Essentials | The Live Time',
    description:
      'Tested, vetted, and recommended gear, global eSIMs, and smart travel tools curated by The Live Time.',
    images: ['/og-preview.png?v3'],
  },
};

async function LivePicksContent({ locale }: { locale: string }) {
  const picks = await getActiveAffiliatePicks();
  return <AffiliatePicksExplorer initialPicks={picks.map((row) => toAffiliatePickItem(row as unknown as Record<string, unknown>))} locale={locale} />;
}


function toAffiliatePickItem(row: Record<string, unknown>): AffiliatePickItem {
  const tags = Array.isArray(row.tags) ? row.tags.map(String).filter(Boolean) : [];
  const priceNum =
    row.numeric_price !== null && row.numeric_price !== undefined
      ? Number(row.numeric_price)
      : row.numericPrice !== null && row.numericPrice !== undefined
        ? Number(row.numericPrice)
        : null;

  return {
    id: String(row.id || ''),
    title: String(row.title || ''),
    category: String(row.category || 'general'),
    merchantName: String(row.merchant_name ?? row.merchantName ?? ''),
    description: String(row.description ?? ''),
    badgeText: (row.badge_text ?? row.badgeText ?? null) as string | null,
    priceLabel: (row.price_label ?? row.priceLabel ?? null) as string | null,
    numericPrice: Number.isFinite(priceNum as number) ? (priceNum as number) : null,
    currency: String(row.currency || 'INR'),
    imageUrl: (row.image_url ?? row.imageUrl ?? null) as string | null,
    destinationUrl: String(row.destination_url ?? row.destinationUrl ?? row.affiliate_url ?? '#'),
    couponCode: (row.coupon_code ?? row.couponCode ?? null) as string | null,
    tags,
    isFeatured: Boolean(row.is_featured ?? row.isFeatured ?? false),
    isActive: (row.is_active ?? row.isActive ?? true) !== false,
    sortOrder: Number(row.sort_order ?? row.sortOrder ?? 0),
    clickCount: Number(row.click_count ?? row.clickCount ?? 0),
    createdAt: String(row.created_at ?? row.createdAt ?? '2026-12-20T00:00:00.000Z'),
    updatedAt: String(row.updated_at ?? row.updatedAt ?? '2026-12-20T00:00:00.000Z'),
  };
}

export default async function AffiliatePicksPage({ params }: LocalePageProps) {
  const { locale } = await params;

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
      <section className="border-b border-[#E2E8F0] bg-white dark:border-white/10 dark:bg-[#111827]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-2xl">
              Affiliate Picks &amp; Travel Essentials
            </h1>
            <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8] sm:text-sm">
              Tested, vetted, and recommended gear, global eSIMs, and smart travel tools.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-medium text-[#475569] dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8] md:inline-flex">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <span>May earn commission at no extra cost.</span>
            </span>
            <Link
              href={`/${locale}/affiliate-disclosure`}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] shadow-2xs transition hover:bg-slate-50 dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:bg-slate-700"
            >
              <span>Disclosure</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#475569] dark:text-[#94A3B8]" />
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="h-80 animate-pulse rounded-xl bg-slate-200/70 dark:bg-[#111827] lg:col-span-3" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-9 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-80 animate-pulse rounded-xl border border-[#E2E8F0] bg-slate-200/70 dark:border-white/10 dark:bg-[#111827]"
                  />
                ))}
              </div>
            </div>
          }
        >
          <LivePicksContent locale={locale} />
        </Suspense>
      </div>
    </main>
  );
}
