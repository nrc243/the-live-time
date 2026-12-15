import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Clock,
  Compass,
  History,
  MapPin,
  Train,
} from 'lucide-react';
import { AttractionBookingSection } from '@/components/AttractionBookingSection';
import { ShareShortUrlBar } from '@/components/ShareShortUrlBar';
import { formatShortUrl, getShortInfoBySlug } from '@/lib/short-urls';
import { AttractionPriceBadge } from '@/components/AttractionPriceBadge';
import { getAttractionBySlug, getLiveComparisonData } from '@/lib/data/attractions';

const ATTRACTION_TYPE_LABELS: Record<string, string> = {
  theme_park: 'Theme Park',
  landmark: 'Landmark',
  museum: 'Museum & Culture',
  nature_mountain: 'Nature & Outdoors',
  pass_transport: 'Pass & Transport',
  tour: 'Guided Tour',
  show: 'Show & Entertainment',
};

function formatAttractionType(rawType: string): string {
  const normalized = rawType.trim().toLowerCase();
  if (ATTRACTION_TYPE_LABELS[normalized]) {
    return ATTRACTION_TYPE_LABELS[normalized];
  }
  return normalized
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

async function fetchStateAttractionImageUrl(slug: string): Promise<string | null> {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    '';
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    '';

  if (!supabaseUrl || !supabaseKey || !slug) {
    return null;
  }

  try {
    const endpoint =
      `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/state_attractions` +
      `?slug=eq.${encodeURIComponent(slug)}&is_active=eq.true&select=image_url&limit=1`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ image_url?: string | null }>;
    const raw = rows[0]?.image_url?.trim() || '';
    if (!raw) return null;
    if (raw.startsWith('https://') || raw.startsWith('http://') || raw.startsWith('/')) {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const [comparison, dbImageUrl] = await Promise.all([
    getLiveComparisonData(),
    fetchStateAttractionImageUrl(decodedSlug),
  ]);
  const matched = comparison.items.find((item) => item.slug === decodedSlug);

  if (matched) {
    const cleanName = matched.name.trim();
    const locationLabel = [matched.city, matched.country].filter(Boolean).join(', ');
    const shortDesc = (matched.description || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
    const previewDesc =
      shortDesc ||
      `Explore ${cleanName}${locationLabel ? ` in ${locationLabel}` : ''} - attraction details, location guide, and travel info.`;
    const previewTitle = `${cleanName}${matched.city ? ` - ${matched.city}` : ''} | The Live Time`;
    const canonicalUrl = `https://thelivetime.com/${locale}/attractions/${encodeURIComponent(matched.slug)}`;
    const previewImageUrl = dbImageUrl || '/og-preview.png?v3';

    return {
      title: previewTitle,
      description: previewDesc,
      openGraph: {
        title: previewTitle,
        description: previewDesc,
        url: canonicalUrl,
        siteName: 'The Live Time',
        type: 'website',
        images: [{ url: previewImageUrl, width: 1200, height: 630, alt: cleanName }],
      },
      twitter: {
        card: 'summary_large_image',
        site: '@the_live_time',
        title: previewTitle,
        description: previewDesc,
        images: [previewImageUrl],
      },
    };
  }

  return {
    title: 'Attraction Details | The Live Time',
    description: 'Explore attraction details, location info, and travel comparisons on The Live Time.',
  };
}

export default async function AttractionDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const [attraction, shortInfo] = await Promise.all([getAttractionBySlug(slug), getShortInfoBySlug('attraction', slug, locale)]);

  if (!attraction) {
    notFound();
  }

  const { aboutDetails } = attraction;
  const primaryRating =
    attraction.rating || attraction.platformRatings[0]?.score || null;
  const primaryRatingSource =
    aboutDetails.ratingSource ||
    attraction.platformRatings[0]?.source ||
    'Google';

  const hoursSummary =
    attraction.openingHours.length > 0
      ? attraction.openingHours.join(' • ')
      : null;

  const formattedType = formatAttractionType(attraction.attractionType);

  const pricedDeals = attraction.partnerDeals.filter(
    (d) => typeof d.dealPrice === 'number' && d.dealPrice > 0
  );
  const viatorDeal = pricedDeals.find((d) => d.isViatorBenchmark);
  const lowestDeal = [...pricedDeals].sort(
    (a, b) => (a.dealPrice ?? Number.POSITIVE_INFINITY) - (b.dealPrice ?? Number.POSITIVE_INFINITY)
  )[0];
  const benchmarkDeal = viatorDeal || lowestDeal || null;
  const benchmarkPrice = benchmarkDeal?.dealPrice ?? null;
  const benchmarkCurrency = (benchmarkDeal?.currency || 'INR').toUpperCase();
  const showViatorCaption = Boolean(
    benchmarkDeal?.isViatorBenchmark && !benchmarkDeal?.isManualOverride
  );

  const latestTimestamp = attraction.partnerDeals
    .map((d) => d.lastVerifiedAt || d.firstSeenAt)
    .filter((v): v is string => Boolean(v))
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];

  const updatedAtLabel = latestTimestamp
    ? new Date(latestTimestamp).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })
    : null;

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 dark:bg-[#0b1120] dark:text-slate-100">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${locale}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 transition hover:text-orange-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to attractions comparison</span>
        </Link>

        <ShareShortUrlBar
          title={attraction.name}
          shortUrl={shortInfo?.shortUrl || `https://thelivetime.com/${locale}/attractions/${encodeURIComponent(slug)}`}
          entityType="attraction"
          slug={slug}
          canonicalPath={`/${locale}/attractions/${encodeURIComponent(slug)}`}
        />
      </div>

      {/* Top Header Card */}
      <section className="rounded-3xl border border-slate-200 dark:border-white/10 dark:border-slate-800/90 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-[#F8FAFC] dark:text-white sm:text-3xl">
              {attraction.name}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                <Compass className="h-3.5 w-3.5 text-orange-500" />
                <span>{formattedType}</span>
              </span>

              <span className="inline-flex items-center rounded-full border border-slate-200 dark:border-white/10 dark:border-slate-800 bg-slate-100/80 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-[#94A3B8] dark:text-slate-300">
                {attraction.city}, {attraction.country}
              </span>

              {primaryRating && (
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-200/80 bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700 dark:text-[#60A5FA] tabular-nums">
                  <span>{primaryRating}</span>
                  <span className="font-medium text-blue-600/80">
                    in {primaryRatingSource}
                  </span>
                </span>
              )}
            </div>
          </div>

          <AttractionPriceBadge
            price={benchmarkPrice}
            currency={benchmarkCurrency}
            showViatorCaption={showViatorCaption}
            updatedAtLabel={updatedAtLabel}
          />
        </div>

        {/* Location & Hours Summary Box */}
        <div className="mt-4 divide-y divide-slate-200/80 rounded-2xl border border-slate-200 dark:border-white/10 dark:border-slate-800/90 bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120]/40">
          <div className="flex items-center gap-2.5 px-4 py-3 text-sm text-slate-800 dark:text-[#F8FAFC]">
            <MapPin className="h-4 w-4 shrink-0 text-slate-600 dark:text-[#94A3B8] dark:text-slate-300" />
            <span className="font-medium">
              {attraction.address || `${attraction.city}, ${attraction.country}`}
            </span>
          </div>

          {hoursSummary && (
            <div className="flex items-start gap-2.5 px-4 py-3 text-sm text-slate-800 dark:text-[#F8FAFC]">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-600 dark:text-[#94A3B8] dark:text-slate-300" />
              <span className="font-medium">{hoursSummary}</span>
            </div>
          )}
        </div>
      </section>

{/* Coupon Codes & Compare & Book Across OTAs */}
      <AttractionBookingSection
        attractionName={attraction.name}
        partnerDeals={attraction.partnerDeals}
        bankOffers={attraction.bankOffers}
      />

      {/* Main Overview Card: Summary, Suggested Duration, What to Expect, Tips */}
      <section className="mt-4 rounded-3xl border border-slate-200 dark:border-white/10 dark:border-slate-800/90 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-5 shadow-xs sm:p-6">
        {attraction.description && (
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 sm:text-[15px]">
            {attraction.description}
          </p>
        )}

        {aboutDetails.suggestedDuration && (
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-800 dark:text-[#F8FAFC]">
            <Clock className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-300" />
            <span className="text-slate-600 dark:text-slate-300">Suggested Duration</span>
            <span className="font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
              {aboutDetails.suggestedDuration}
            </span>
          </div>
        )}

        {aboutDetails.whatToExpect && (
          <div className="mt-4">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
              What to Expect
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {aboutDetails.whatToExpect}
            </p>
          </div>
        )}

        {aboutDetails.tips.length > 0 && (
          <div className="mt-4">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">Tips</h2>
            <ol className="mt-1.5 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {aboutDetails.tips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {/* History, Trivia & Closures */}
      {(aboutDetails.history ||
        aboutDetails.trivia.length > 0 ||
        attraction.closures.length > 0) && (
        <section className="mt-4 rounded-3xl border border-slate-200 dark:border-white/10 dark:border-slate-800/90 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-5 shadow-xs sm:p-6">
          {aboutDetails.history && (
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                <History className="h-4 w-4 text-orange-600" />
                <span>History &amp; Background</span>
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {aboutDetails.history}
              </p>
            </div>
          )}

          {aboutDetails.trivia.length > 0 && (
            <div className={aboutDetails.history ? 'mt-4' : ''}>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
                Good to Know
              </h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                {aboutDetails.trivia.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {attraction.closures.length > 0 && (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                <span>Closure Days &amp; Times</span>
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-amber-900/90">
                {attraction.closures.map((closure, idx) => (
                  <li key={idx}>{closure}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Nearest Public Transport */}
      {attraction.publicTransport.length > 0 && (
        <section className="mt-4 rounded-3xl border border-slate-200 dark:border-white/10 dark:border-slate-800/90 bg-white dark:bg-[#111827] dark:bg-[#0d1528] p-5 shadow-xs sm:p-6">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] dark:text-white">
            <Train className="h-4 w-4 text-orange-600" />
            <span>Nearby Public Transport</span>
          </h2>
          <ul className="mt-3 space-y-1.5 text-xs">
            {attraction.publicTransport.map((pt, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-white/10 dark:border-slate-800/80 bg-slate-50 dark:bg-[#090D16] dark:bg-[#0b1120]/60 px-3 py-2"
              >
                <div className="min-w-0">
                  <span className="font-bold text-slate-900 dark:text-[#F8FAFC] dark:text-white">{pt.mode}: </span>
                  <span className="text-slate-700">{pt.stationOrStop}</span>
                </div>
                {pt.walkOrRideTime && (
                  <span className="shrink-0 rounded bg-white dark:bg-[#111827] dark:bg-[#0d1528] px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-[#94A3B8] dark:text-slate-300 ring-1 ring-slate-200/80">
                    {pt.walkOrRideTime}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}