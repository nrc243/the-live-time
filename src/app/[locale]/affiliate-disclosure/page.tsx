import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

export const metadata: Metadata = {
  title: 'Affiliate & Advertising Disclosure | The Live Time',
  description:
    'Learn how The Live Time is funded through affiliate partner referrals and display advertising at zero extra cost to travelers.',
};

export default async function AffiliateDisclosurePage({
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
            Transparency Statement
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-3xl">
            Affiliate &amp; Advertising Disclosure
          </h1>
          <p className="mt-3">
            <strong>The Live Time</strong> (<code>thelivetime.com</code>) is
            free for travelers to use. To keep our live comparison tools and
            offer tracking running, we participate in affiliate marketing and
            display advertising programs.
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            How Affiliate Links Work
          </h2>
          <p>
            When you click a <strong>Compare &amp; Go</strong> button (routed
            via <code>/go/...</code>) and complete a qualifying ticket or tour
            purchase on a partner platform such as Klook, Viator, or KKday
            (including links facilitated through affiliate networks like
            Travelpayouts), The Live Time may earn a referral commission.
          </p>
          <p>
            <strong>Zero Extra Cost to You:</strong> Using our comparison links
            never increases the price you pay on the partner site—and in many
            cases, applying the promo codes or bank card offers listed on our
            cards lowers your checkout total.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            Editorial &amp; Ranking Independence
          </h2>
          <p>
            Commission rates do not alter the ticket prices displayed on our
            comparison cards. When sorting by <strong>Lowest Price</strong>,
            attractions and partner rows are ordered strictly by their verified
            numerical ticket price.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            Display Advertising
          </h2>
          <p>
            Pages on <code>thelivetime.com</code> also display contextual and
            automated advertisements served via <strong>Google AdSense</strong>.
            Ad placements are clearly separated from attraction pricing rows.
          </p>
        </section>
      </article>
    </main>
  );
}