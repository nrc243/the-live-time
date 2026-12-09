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
import { getAttractionBySlug } from '@/lib/data/attractions';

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

export default async function AttractionDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const attraction = await getAttractionBySlug(slug);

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

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <div className="mb-4">
        <Link
          href={`/${locale}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-orange-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to attractions comparison</span>
        </Link>
      </div>

      {/* Top Header Card */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              {attraction.name}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                <Compass className="h-3.5 w-3.5 text-orange-500" />
                <span>{formattedType}</span>
              </span>

              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100/80 px-3 py-1 text-xs font-semibold text-slate-600">
                {attraction.city}, {attraction.country}
              </span>
            </div>
          </div>

          {primaryRating && (
            <div className="shrink-0 text-right">
              <div className="inline-flex items-center rounded-lg bg-blue-600 px-2.5 py-1 text-sm font-extrabold text-white tabular-nums">
                {primaryRating}
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-500">
                in {primaryRatingSource}
              </div>
            </div>
          )}
        </div>

        {/* Location & Hours Summary Box */}
        <div className="mt-4 divide-y divide-slate-200/80 rounded-2xl border border-slate-200/90 bg-slate-50/40">
          <div className="flex items-center gap-2.5 px-4 py-3 text-sm text-slate-800">
            <MapPin className="h-4 w-4 shrink-0 text-slate-600" />
            <span className="font-medium">
              {attraction.address || `${attraction.city}, ${attraction.country}`}
            </span>
          </div>

          {hoursSummary && (
            <div className="flex items-start gap-2.5 px-4 py-3 text-sm text-slate-800">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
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
      <section className="mt-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        {attraction.description && (
          <p className="text-sm leading-relaxed text-slate-700 sm:text-[15px]">
            {attraction.description}
          </p>
        )}

        {aboutDetails.suggestedDuration && (
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-800">
            <Clock className="h-4 w-4 shrink-0 text-slate-500" />
            <span className="text-slate-600">Suggested Duration</span>
            <span className="font-bold text-slate-900">
              {aboutDetails.suggestedDuration}
            </span>
          </div>
        )}

        {aboutDetails.whatToExpect && (
          <div className="mt-4">
            <h2 className="text-sm font-extrabold text-slate-900">
              What to Expect
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">
              {aboutDetails.whatToExpect}
            </p>
          </div>
        )}

        {aboutDetails.tips.length > 0 && (
          <div className="mt-4">
            <h2 className="text-sm font-extrabold text-slate-900">Tips</h2>
            <ol className="mt-1.5 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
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
        <section className="mt-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          {aboutDetails.history && (
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <History className="h-4 w-4 text-orange-600" />
                <span>History &amp; Background</span>
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {aboutDetails.history}
              </p>
            </div>
          )}

          {aboutDetails.trivia.length > 0 && (
            <div className={aboutDetails.history ? 'mt-4' : ''}>
              <h2 className="text-sm font-extrabold text-slate-900">
                Good to Know
              </h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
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
        <section className="mt-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Train className="h-4 w-4 text-orange-600" />
            <span>Nearby Public Transport</span>
          </h2>
          <ul className="mt-3 space-y-1.5 text-xs">
            {attraction.publicTransport.map((pt, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2"
              >
                <div className="min-w-0">
                  <span className="font-bold text-slate-900">{pt.mode}: </span>
                  <span className="text-slate-700">{pt.stationOrStop}</span>
                </div>
                {pt.walkOrRideTime && (
                  <span className="shrink-0 rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200/80">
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