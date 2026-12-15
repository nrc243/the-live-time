import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Lightbulb,
  MapPin,
  Percent,
  Sparkles,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import { getPublicBankBySlug, getPublicBanks } from '@/lib/data/banking';
import { BankBrandBanner } from '@/components/BankingExplorer';
import { ShareShortUrlBar } from '@/components/ShareShortUrlBar';
import { formatShortUrl, getShortInfoBySlug } from '@/lib/short-urls';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bank = await getPublicBankBySlug(slug);
  if (!bank) {
    return { title: 'Bank Not Found | The Live Time' };
  }
  return {
    title: `${bank.name} — Savings Interest Rate, Hero Product, Products & Trivia | The Live Time`,
    description: `${bank.name} (${bank.bankCategory}): ${bank.interestRateLabel}, ${bank.minBalanceLabel}, Head Office in ${bank.headOffice}. Explore ${bank.heroProductName} and full product suite.`,
  };
}

export default async function BankDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const [bank, allBanks, shortInfo] = await Promise.all([
    getPublicBankBySlug(slug),
    getPublicBanks(),
    getShortInfoBySlug('bank', slug, locale),
  ]);

  if (!bank) notFound();

  const relatedBanks = allBanks
    .filter((b) => b.id !== bank.id)
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.sortOrder - b.sortOrder)
    .slice(0, 3);

  const sampleInterestOn1L = Math.round((100000 * bank.interestRateMax) / 100);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] dark:bg-[#0b1120] dark:text-slate-100">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb & Share Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/${locale}/banking`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to All Banks &amp; Savings Comparison</span>
          </Link>

          <ShareShortUrlBar
            title={bank.name}
            shortUrl={shortInfo?.shortUrl || `https://thelivetime.com/${locale}/banking/${encodeURIComponent(slug)}`}
            entityType="bank"
          slug={slug}
          canonicalPath={`/${locale}/banking/${encodeURIComponent(slug)}`}
          />
        </div>

{/* Institutional Header Card */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 shadow-xs sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <BankBrandBanner bank={bank} compact />

              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md bg-slate-900 px-2.5 py-0.5 font-bold text-white">
                    {bank.bankCategory}
                  </span>
                  {bank.isScheduled ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>RBI Scheduled Bank</span>
                    </span>
                  ) : (
                    <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700">
                      Fintech Neo-Banking Platform
                    </span>
                  )}
                  {bank.isDigitalOnly && (
                    <span className="rounded-md bg-sky-50 px-2.5 py-0.5 font-bold text-sky-700">
                      100% Digital / Video KYC
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-extrabold text-amber-800">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    <span>{bank.rating.toFixed(1)} / 5</span>
                  </span>
                </div>

                <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-3xl">
                  {bank.name}
                </h1>

                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-sm">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-orange-500" />
                    <span>Head Office: {bank.headOffice}</span>
                  </span>
                  {bank.foundedYear && (
                    <span>&bull; Founded in {bank.foundedYear}</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:flex-col">
              <a
                href={`/go/bank/${bank.id}`}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700"
              >
                <span>Apply / Open Account</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <span className="text-center text-[11px] text-slate-400">
                Redirects to official partner portal
              </span>
            </div>
          </div>

          {/* 4 Institutional & Account Stats */}
          <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-6 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] p-3.5">
              <dt className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-300">
                <Percent className="h-3.5 w-3.5 text-emerald-600" />
                <span>Savings Interest</span>
              </dt>
              <dd className="mt-1 text-base font-extrabold text-emerald-700">
                {bank.interestRateLabel}
              </dd>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] p-3.5">
              <dt className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-300">
                <Wallet className="h-3.5 w-3.5 text-indigo-600" />
                <span>Minimum Balance</span>
              </dt>
              <dd className="mt-1 text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                {bank.minBalanceLabel}
              </dd>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] p-3.5">
              <dt className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-300">
                <Users className="h-3.5 w-3.5 text-sky-600" />
                <span>Approx. Customers</span>
              </dt>
              <dd className="mt-1 text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                {bank.approxCustomers || '—'}
              </dd>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120] p-3.5">
              <dt className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-300">
                <Building2 className="h-3.5 w-3.5 text-orange-500" />
                <span>Branches / Network</span>
              </dt>
              <dd className="mt-1 text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                {bank.branchesDisplay ||
                  (bank.branchesCount > 0
                    ? `${bank.branchesCount.toLocaleString('en-IN')}+ Branches`
                    : '100% Digital')}
              </dd>
            </div>
          </dl>
        </section>

        {/* Hero Product Spotlight */}
        <section className="rounded-2xl border border-emerald-300 bg-gradient-to-br from-emerald-50/80 via-white to-slate-50 dark:from-[#0d1528] dark:via-[#111c38] dark:to-[#0b1120] p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Hero Product Spotlight</span>
            </span>
            <span className="rounded-lg bg-white dark:bg-[#111827] dark:bg-[#0d1528] px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-inset ring-emerald-200">
              Est. ₹{sampleInterestOn1L.toLocaleString('en-IN')}/yr on ₹1,00,000
              balance
            </span>
          </div>

          <h2 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-2xl">
            {bank.heroProductName}
          </h2>

          {bank.heroProductSummary && (
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {bank.heroProductSummary}
            </p>
          )}

          {bank.heroProductPerks.length > 0 && (
            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {bank.heroProductPerks.map((perk) => (
                <li
                  key={perk}
                  className="flex items-start gap-2 rounded-xl border border-emerald-200/80 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-3 text-xs font-semibold text-slate-800 dark:text-[#F8FAFC]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5">
            <a
              href={`/go/bank/${bank.id}`}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 sm:text-sm"
            >
              <span>Open {bank.heroProductName}</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </section>

        {/* Detailed List of Products Offered */}
        {bank.productsOffered.length > 0 && (
          <section className="rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 shadow-xs sm:p-8">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-xl">
              Products Offered by {bank.name}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
              Explore savings accounts, credit cards, deposits, and lending
              products available from {bank.name}.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {bank.productsOffered.map((prod, idx) => (
                <div
                  key={`${prod.name}-${idx}`}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-white/10 dark:border-slate-800/90 bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120]/70 p-4"
                >
                  <div>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                      {prod.category}
                    </span>
                    <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                      {prod.name}
                    </h3>
                    {prod.highlight && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300">
                        {prod.highlight}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 pt-2">
                    <a
                      href={prod.applyUrl || `/go/bank/${bank.id}`}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                    >
                      <span>Check Eligibility &amp; Apply</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Key Highlights & Bank Trivia */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {bank.keyHighlights.length > 0 && (
            <section className="rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 shadow-xs md:col-span-7">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                Key Highlights
              </h2>
              <ul className="mt-4 space-y-3">
                {bank.keyHighlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {bank.bankTrivia && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6 shadow-xs md:col-span-5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-900">
                <Lightbulb className="h-3.5 w-3.5" />
                <span>Bank Trivia &amp; Story</span>
              </div>
              <h2 className="mt-3 text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                Did You Know?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                {bank.bankTrivia}
              </p>
            </section>
          )}
        </div>

        {/* Related Banks in Same Category */}
        {relatedBanks.length > 0 && (
          <section className="border-t border-slate-200 dark:border-white/10 dark:border-slate-800 pt-6">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-lg">
              Other {bank.bankCategory}s to Compare
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {relatedBanks.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/${locale}/banking/${rel.slug}`}
                  className="rounded-xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-4 shadow-2xs transition hover:border-emerald-400"
                >
                  <div className="text-xs font-bold text-emerald-700">
                    {rel.interestRateLabel}
                  </div>
                  <div className="mt-1 text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                    {rel.name}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-300">
                    {rel.heroProductName}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}