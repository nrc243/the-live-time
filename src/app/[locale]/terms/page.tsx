import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

export const metadata: Metadata = {
  title: 'Terms of Service | The Live Time',
  description:
    'Terms of Service governing the use of The Live Time comparison and redirection platform.',
};

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#0b1120] dark:text-slate-100">
      <article className="space-y-6 rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 text-sm leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 shadow-xs sm:p-10">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
            Last Updated: December 2026
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-3xl">
            Terms of Service
          </h1>
          <p className="mt-3">
            By accessing or using <strong>The Live Time</strong> (
            <code>thelivetime.com</code>), you agree to these Terms of Service.
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            1. Comparison &amp; Redirection Service Only
          </h2>
          <p>
            The Live Time operates exclusively as an informational price
            comparison and redirection tool. We do not issue attraction tickets,
            process reservations, collect customer payments, or act as a
            travel agent or tour operator.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            2. Pricing Accuracy &amp; Currency Estimates
          </h2>
          <p>
            Displayed ticket prices, promotional codes, and bank card offers are
            sourced periodically from partner feeds and public promotions.
            Converted currency figures are indicative estimates only. Final
            checkout pricing, taxes, availability, and eligibility are confirmed
            solely on the destination booking platform before you pay.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            3. Third-Party Bookings, Cancellations &amp; Refunds
          </h2>
          <p>
            Any booking you complete after clicking through to a partner website
            (such as Klook, Viator, or KKday) forms a direct contract between
            you and that platform or activity operator. All customer support,
            date changes, cancellations, and refund requests must be directed to
            the booking platform where your purchase was completed.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            4. Limitation of Liability
          </h2>
          <p>
            The Live Time is provided on an &ldquo;as is&rdquo; and &ldquo;as
            available&rdquo; basis without warranties of any kind. To the fullest
            extent permitted by law, The Live Time shall not be liable for any
            indirect, incidental, or consequential damages arising from price
            changes, third-party outages, or external bookings.
          </p>
        </section>
      </article>
    </main>
  );
}