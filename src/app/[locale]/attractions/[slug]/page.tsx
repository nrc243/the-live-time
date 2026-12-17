import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getShortInfoBySlug } from '@/lib/short-urls';
import { getAttractionBySlug, getLiveComparisonData } from '@/lib/data/attractions';



async function fetchStateAttractionImageUrl(slug: string): Promise<string | null> {
  const explicit =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    '';
  let baseUrl = '';
  if (explicit) {
    baseUrl = explicit.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  } else {
    const dbUrl = process.env.DATABASE_URL || '';
    const match = dbUrl.match(/postgres\.([a-z0-9]+)/i);
    if (match?.[1]) {
      baseUrl = `https://${match[1]}.supabase.co`;
    }
  }

  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    '';

  if (!baseUrl || !supabaseKey || !slug) {
    return null;
  }

  const headers = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
  };

  for (const table of ['state_attractions', 'attractions']) {
    try {
      const endpoint =
        `${baseUrl}/rest/v1/${table}` +
        `?slug=eq.${encodeURIComponent(slug)}&is_active=eq.true&select=image_url&limit=1`;
      const res = await fetch(endpoint, { headers, cache: 'no-store' });
      if (!res.ok) continue;
      const rows = (await res.json()) as Array<{ image_url?: string | null }>;
      const raw = rows[0]?.image_url?.trim() || '';
      if (raw && (raw.startsWith('https://') || raw.startsWith('http://') || raw.startsWith('/'))) {
        return raw;
      }
    } catch {
      // try next table
    }
  }

  return null;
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

import { AttractionDetailView } from '@/components/AttractionDetailView';

export default async function AttractionDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const [attraction, comparisonData, shortInfo, dbImageUrl] = await Promise.all([
    getAttractionBySlug(decodedSlug),
    getLiveComparisonData(),
    getShortInfoBySlug('attraction', decodedSlug, locale),
    fetchStateAttractionImageUrl(decodedSlug),
  ]);

  if (!attraction) {
    notFound();
  }

    const listMatched = comparisonData.items.find((item) => item.slug === decodedSlug);
  const canonicalDeals =
    listMatched && listMatched.partnerDeals.length >= attraction.partnerDeals.length
      ? listMatched.partnerDeals
      : attraction.partnerDeals;
  const initialCount = canonicalDeals.reduce(
    (sum, d) => sum + (Number(d.clickCount) || 0),
    0
  );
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
      imageUrl={dbImageUrl}
    />
  );
}
