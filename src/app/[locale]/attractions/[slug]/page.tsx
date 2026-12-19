import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getShortInfoBySlug } from '@/lib/short-urls';
import {
  getAttractionBySlug,
  getLiveComparisonData,
} from '@/lib/data/attractions';
import { AttractionDetailView } from '@/components/AttractionDetailView';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const attraction = await getAttractionBySlug(decodedSlug);
  const matched =
    attraction ??
    (await getLiveComparisonData()).items.find(
      (item) => item.slug === decodedSlug
    );

  if (matched) {
    const cleanName = matched.name.trim();
    const locationLabel = [matched.city, matched.country]
      .filter(Boolean)
      .join(', ');
    const shortDesc = (matched.description || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
    const previewDesc =
      shortDesc ||
      `Explore ${cleanName}${locationLabel ? ` in ${locationLabel}` : ''} - attraction details, location guide, and travel info.`;
    const previewTitle = `${cleanName}${matched.city ? ` - ${matched.city}` : ''} | The Live Time`;
    const canonicalUrl = `https://thelivetime.com/${locale}/attractions/${encodeURIComponent(matched.slug)}`;
    const previewImageUrl = matched.imageUrl || '/og-preview.png?v3';

    return {
      title: previewTitle,
      description: previewDesc,
      openGraph: {
        title: previewTitle,
        description: previewDesc,
        url: canonicalUrl,
        siteName: 'The Live Time',
        type: 'website',
        images: [
          { url: previewImageUrl, width: 1200, height: 630, alt: cleanName },
        ],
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
    description:
      'Explore attraction details, location info, and travel comparisons on The Live Time.',
  };
}

export default async function AttractionDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const [attraction, comparisonData, shortInfo] = await Promise.all([
    getAttractionBySlug(decodedSlug),
    getLiveComparisonData(),
    getShortInfoBySlug('attraction', decodedSlug, locale),
  ]);

  if (!attraction) {
    notFound();
  }

  const listMatched = comparisonData.items.find(
    (item) => item.slug === decodedSlug
  );
  const canonicalDeals =
    listMatched && listMatched.partnerDeals.length >= attraction.partnerDeals.length
      ? listMatched.partnerDeals
      : attraction.partnerDeals;
  const initialCount = canonicalDeals.reduce(
    (sum, d) => sum + (Number(d.clickCount) || 0),
    0
  );
  const resolvedImageUrl = attraction.imageUrl ?? listMatched?.imageUrl ?? null;

  return (
    <AttractionDetailView
      attraction={{ ...attraction, partnerDeals: canonicalDeals }}
      initialCount={initialCount}
      locale={locale}
      slug={decodedSlug}
      shortUrl={
        shortInfo?.shortUrl ||
        `https://thelivetime.com/${locale}/attractions/${encodeURIComponent(decodedSlug)}`
      }
      imageUrl={resolvedImageUrl}
    />
  );
}