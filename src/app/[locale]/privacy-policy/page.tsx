import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

export const metadata: Metadata = {
  title: 'Privacy Policy | The Live Time',
  description:
    'Privacy Policy for The Live Time (thelivetime.com), detailing analytics, advertising cookies, and third-party partner redirects.',
};

export default async function PrivacyPolicyPage({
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
            Privacy Policy
          </h1>
          <p className="mt-3">
            This Privacy Policy explains how <strong>The Live Time</strong> (
            <code>https://thelivetime.com</code>) collects, uses, and protects
            information when you browse our comparison website.
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            1. Information We Collect
          </h2>
          <p>
            You can browse attraction comparisons on The Live Time without
            creating an account or submitting personal identification details. We
            store basic functional preferences in your browser (such as your
            selected display currency and language) and record aggregate,
            non-personal outbound redirect counts when visitors click{' '}
            <strong>Compare &amp; Go</strong> links.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            2. Analytics &amp; Performance Measurement
          </h2>
          <p>
            We use <strong>Google Analytics 4</strong> to understand aggregate
            traffic trends, popular destinations, device types, and page load
            performance. Google Analytics may set cookies or use anonymized
            identifiers to measure site usage. You can opt out using the{' '}
            <a
              href="https://tools.google.com/dlpage/gaoptout"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-indigo-600 underline"
            >
              Google Analytics Opt-out Browser Add-on
            </a>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            3. Advertising &amp; Google AdSense Cookies
          </h2>
          <p>
            We display advertisements served by <strong>Google AdSense</strong>{' '}
            and authorized third-party ad networks. Google uses cookies to
            serve ads based on your prior visits to this website or other
            websites on the internet. You may opt out of personalized
            advertising by visiting{' '}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-indigo-600 underline"
            >
              Google Ads Settings
            </a>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            4. Third-Party Partner Redirects
          </h2>
          <p>
            The Live Time does not process ticket payments or collect credit
            card numbers. When you click an outbound partner link, you are
            redirected to an external booking provider (such as Klook, Viator, or
            KKday) governed by that provider&apos;s own privacy policy and terms.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">5. Contact</h2>
          <p>
            For privacy questions or data inquiries, email us at{' '}
            <a
              href="mailto:info@thelivetime.com"
              className="font-semibold text-indigo-600 underline"
            >
              info@thelivetime.com
            </a>
            .
          </p>
        </section>
      </article>
    </main>
  );
}