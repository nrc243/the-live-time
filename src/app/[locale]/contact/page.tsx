import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

export const metadata: Metadata = {
  title: 'Contact Us | The Live Time',
  description:
    'Contact The Live Time for website feedback, outdated offer reports, or affiliate and brand partnership inquiries.',
};

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#0b1120] dark:text-slate-100">
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-6 shadow-xs sm:p-10">
        <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 ring-1 ring-inset ring-indigo-200">
          Contact &amp; Support
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-3xl">
          Contact The Live Time
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 sm:text-base">
          Have a question about an attraction listing, want to report an
          expired promo code, or interested in a brand partnership? Reach out
          using any of the channels below.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120]/70 p-5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">Email Support</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
              General inquiries, deal corrections &amp; partnerships
            </p>
            <a
              href="mailto:info@thelivetime.com"
              className="mt-3 inline-block text-sm font-bold text-indigo-600 hover:underline"
            >
              info@thelivetime.com
            </a>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120]/70 p-5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
              Official Social Channels
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
              Direct messages &amp; daily updates across our official profiles
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
              <a
                href="https://x.com/the_live_time"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-white dark:bg-[#111827] dark:bg-[#0d1528] px-2.5 py-1.5 text-slate-800 dark:text-[#F8FAFC] ring-1 ring-slate-200 hover:bg-slate-100"
              >
                X (@the_live_time)
              </a>
              <a
                href="https://instagram.com/the_live_time"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-white dark:bg-[#111827] dark:bg-[#0d1528] px-2.5 py-1.5 text-slate-800 dark:text-[#F8FAFC] ring-1 ring-slate-200 hover:bg-slate-100"
              >
                Instagram
              </a>
              <a
                href="https://www.facebook.com/thelivetimenews/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-white dark:bg-[#111827] dark:bg-[#0d1528] px-2.5 py-1.5 text-slate-800 dark:text-[#F8FAFC] ring-1 ring-slate-200 hover:bg-slate-100"
              >
                Facebook
              </a>
              <a
                href="https://www.youtube.com/@the_live_time1"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-white dark:bg-[#111827] dark:bg-[#0d1528] px-2.5 py-1.5 text-slate-800 dark:text-[#F8FAFC] ring-1 ring-slate-200 hover:bg-slate-100"
              >
                YouTube
              </a>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900">
          <strong>Existing Ticket or Refund Help:</strong> Because The Live Time
          redirects you to third-party platforms (such as Klook, Viator, or
          KKday) to complete bookings, we do not have access to your reservation
          records. For voucher delivery, date changes, or refunds, please
          contact the customer support team of the booking platform shown on
          your payment receipt.
        </div>
      </div>
    </main>
  );
}