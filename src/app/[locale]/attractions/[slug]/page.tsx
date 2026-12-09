import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
    AlertTriangle,
    ArrowLeft,
    BookOpen,
    Clock,
    MapPin,
    Sparkles,
    Star,
    Ticket,
    Train,
} from 'lucide-react';
import { getAttractionBySlug } from '@/lib/data/attractions';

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

    const rawExtended = attraction as unknown as {
        aboutHistory?: string | null;
        trivia?: string[] | null;
        opened?: string | null;
        area?: string | null;
        locatedIn?: string | null;
        platformRatings?: Array<{
            source: string;
            score: string;
            scale?: string;
            reviewsCount?: string;
            summary?: string;
        }>;
    };

    const triviaList = Array.isArray(rawExtended.trivia)
        ? rawExtended.trivia.filter(Boolean)
        : [];

    return (
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
            <div className="mb-4">
                <Link
                    href={`/${locale}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-orange-600"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to attractions comparison</span>
                </Link>
            </div>

            {/* Header & Multi-Platform Ratings */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                        <MapPin className="h-3.5 w-3.5 text-orange-600" />
                        {attraction.city}, {attraction.country}
                    </span>
                    <span className="rounded-md bg-orange-50 px-2.5 py-1 font-semibold text-orange-700 ring-1 ring-inset ring-orange-200/70">
                        {attraction.attractionType}
                    </span>
                    {attraction.rating && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 font-bold text-amber-800 ring-1 ring-inset ring-amber-200/80">
                            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                            {attraction.rating}
                        </span>
                    )}
                </div>

                <h1 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                    {attraction.name}
                </h1>

                {rawExtended.platformRatings && rawExtended.platformRatings.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-4">
                        <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                            Ratings (Google, TripAdvisor &amp; Partners)
                        </h2>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {rawExtended.platformRatings.map((item, idx) => (
                                <div
                                    key={`${item.source}-${idx}`}
                                    className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-slate-800">
                                            {item.source}
                                        </span>
                                        {item.reviewsCount && (
                                            <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                                                {item.reviewsCount} reviews
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                                        <span className="text-lg font-black text-slate-900">
                                            {item.score}
                                        </span>
                                        {item.scale && (
                                            <span className="text-xs text-slate-500">
                                                / {item.scale}
                                            </span>
                                        )}
                                    </div>
                                    {item.summary && (
                                        <p className="mt-1.5 text-xs leading-snug text-slate-600">
                                            {item.summary}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </section>

            {/* About, History & Interesting Trivia */}
            <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                    <BookOpen className="h-4 w-4 text-orange-600" />
                    <span>About, History &amp; Highlights</span>
                </h2>

                {attraction.description ? (
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                        {attraction.description}
                    </p>
                ) : (
                    <p className="mt-2.5 text-xs text-slate-500">
                        Overview details will appear here once added for this attraction.
                    </p>
                )}

                {rawExtended.aboutHistory && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                        {rawExtended.aboutHistory}
                    </p>
                )}

                {(rawExtended.locatedIn || rawExtended.opened || rawExtended.area) && (
                    <dl className="mt-3.5 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                        {rawExtended.locatedIn && (
                            <div>
                                <dt className="inline font-bold text-slate-900">Located in: </dt>
                                <dd className="inline text-slate-600">{rawExtended.locatedIn}</dd>
                            </div>
                        )}
                        {rawExtended.opened && (
                            <div>
                                <dt className="inline font-bold text-slate-900">Opened: </dt>
                                <dd className="inline text-slate-600">{rawExtended.opened}</dd>
                            </div>
                        )}
                        {rawExtended.area && (
                            <div>
                                <dt className="inline font-bold text-slate-900">Area: </dt>
                                <dd className="inline text-slate-600">{rawExtended.area}</dd>
                            </div>
                        )}
                    </dl>
                )}

                {triviaList.length > 0 && (
                    <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                            <Sparkles className="h-3.5 w-3.5 text-orange-600" />
                            <span>Good to Know &amp; Trivia</span>
                        </div>
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                            {triviaList.map((fact, idx) => (
                                <li key={idx}>{fact}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </section>

            {/* Working Days & Timings + Address & Public Transport */}
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                        <Clock className="h-4 w-4 text-orange-600" />
                        <span>Working Days, Timings &amp; Closures</span>
                    </h2>

                    {attraction.openingHours.length > 0 ? (
                        <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                            {attraction.openingHours.map((line, i) => (
                                <li
                                    key={i}
                                    className="rounded-lg bg-slate-50 px-3 py-2 font-medium"
                                >
                                    {line}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-2.5 text-xs text-slate-500">
                            Daily opening hours haven&apos;t been added yet for this attraction.
                        </p>
                    )}

                    {attraction.closures.length > 0 && (
                        <div className="mt-3.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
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

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                        <MapPin className="h-4 w-4 text-orange-600" />
                        <span>Address &amp; Nearest Public Transport</span>
                    </h2>

                    <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                        <span className="font-bold text-slate-900">Address: </span>
                        {attraction.address || `${attraction.city}, ${attraction.country}`}
                    </div>

                    {attraction.publicTransport.length > 0 ? (
                        <div className="mt-3 space-y-2">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                                <Train className="h-3.5 w-3.5 text-slate-600" />
                                <span>Nearby Public Transport Modes</span>
                            </div>
                            <ul className="space-y-1.5 text-xs">
                                {attraction.publicTransport.map((pt, idx) => (
                                    <li
                                        key={idx}
                                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2"
                                    >
                                        <div className="min-w-0">
                                            <span className="font-bold text-slate-900">{pt.mode}: </span>
                                            <span className="text-slate-700">{pt.stationOrStop}</span>
                                        </div>
                                        {pt.walkOrRideTime && (
                                            <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                                {pt.walkOrRideTime}
                                            </span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : (
                        <p className="mt-2.5 text-xs text-slate-500">
                            Nearby metro, bus, or rail options will appear here as you add transit stops.
                        </p>
                    )}
                </section>
            </div>

            {/* Ticket Requirements */}
            <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                    <Ticket className="h-4 w-4 text-orange-600" />
                    <span>Ticket Requirements</span>
                </h2>

                {attraction.ticketRequirements.length > 0 ? (
                    <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2">
                        {attraction.ticketRequirements.map((req, idx) => (
                            <li
                                key={idx}
                                className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 font-medium"
                            >
                                {req}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-2.5 text-xs text-slate-500">
                        Ticket and entry details haven&apos;t been added yet for this attraction.
                    </p>
                )}
            </section>
        </main>
    );
}