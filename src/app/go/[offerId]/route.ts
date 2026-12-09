import { NextResponse } from 'next/server';
import {
  convertTravelpayoutsLinks,
  isTravelpayoutsLinkApiConfigured,
} from '@/lib/sync/travelpayouts';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveSupabaseConfig(): { url: string; key: string } | null {
  const explicit =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  let url = '';
  if (explicit) {
    url = explicit.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  } else {
    const dbUrl = process.env.DATABASE_URL || '';
    const match = dbUrl.match(/postgres\.([a-z0-9]+)/i);
    if (match?.[1]) {
      url = `https://${match[1]}.supabase.co`;
    }
  }

  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';

  if (!url || !key) {
    return null;
  }

  return { url, key };
}

function buildFallbackUrl(request: Request): URL {
  const reqUrl = new URL(request.url);
  const attractionSlug = (reqUrl.searchParams.get('attraction') || '').trim();
  const target = new URL('/#compare-feed', reqUrl.origin);
  if (attractionSlug && /^[a-z0-9-]+$/i.test(attractionSlug)) {
    target.searchParams.set('attraction', attractionSlug);
  }
  return target;
}

async function resolveExactKlookProductUrl(
  query: string,
  baseDestinationUrl: URL
): Promise<URL> {
  const fallbackSearch = new URL('https://www.klook.com/en-IN/search/result/');
  fallbackSearch.searchParams.set('query', query);
  for (const key of [
    'aid',
    'aff_adid',
    'aff_pid',
    'aff_sid',
    'utm_source',
    'utm_medium',
    'utm_campaign',
  ]) {
    const val = baseDestinationUrl.searchParams.get(key);
    if (val) fallbackSearch.searchParams.set(key, val);
  }

  try {
    const searchEndpoint = `https://www.klook.com/v1/experiences/search?query=${encodeURIComponent(query)}&page=1&size=5`;
    const res = await fetch(searchEndpoint, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0',
      },
      signal: AbortSignal.timeout(4000),
      cache: 'no-store',
    });

    if (res.ok) {
      const json = (await res.json()) as {
        result?: {
          items?: Array<{
            id?: number | string;
            url?: string;
            title?: string;
          }>;
        };
      };
      const firstItem = json.result?.items?.[0];
      if (firstItem?.url) {
        const activityUrl = firstItem.url.startsWith('http')
          ? new URL(firstItem.url)
          : new URL(
              firstItem.url.startsWith('/')
                ? `https://www.klook.com${firstItem.url}`
                : `https://www.klook.com/en-IN/activity/${firstItem.id || ''}`
            );
        for (const key of [
          'aid',
          'aff_adid',
          'aff_pid',
          'aff_sid',
          'utm_source',
          'utm_medium',
          'utm_campaign',
        ]) {
          const val = baseDestinationUrl.searchParams.get(key);
          if (val) activityUrl.searchParams.set(key, val);
        }
        return activityUrl;
      }
      if (firstItem?.id) {
        const slugPart = String(firstItem.title || query)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 70);
        const directUrl = new URL(
          `https://www.klook.com/en-IN/activity/${firstItem.id}-${slugPart || 'experience'}/`
        );
        for (const key of [
          'aid',
          'aff_adid',
          'aff_pid',
          'aff_sid',
          'utm_source',
          'utm_medium',
          'utm_campaign',
        ]) {
          const val = baseDestinationUrl.searchParams.get(key);
          if (val) directUrl.searchParams.set(key, val);
        }
        return directUrl;
      }
    }
  } catch {
    // Fall back to Klook search URL if lookup times out
  }

  return fallbackSearch;
}

async function buildOtaAttractionUrl(
  brandSlug: string,
  baseDestinationUrl: URL,
  attractionName: string,
  attractionCity: string
): Promise<URL> {
  const slug = brandSlug.toLowerCase();
  const query = `${attractionName} ${attractionCity}`.trim();

  if (slug.includes('klook')) {
    return resolveExactKlookProductUrl(query, baseDestinationUrl);
  }

  if (slug.includes('viator')) {
    const target = new URL('https://www.viator.com/searchResults/all');
    target.searchParams.set('text', query);
    for (const key of ['pid', 'mcid', 'medium', 'campaign']) {
      const val = baseDestinationUrl.searchParams.get(key);
      if (val) target.searchParams.set(key, val);
    }
    return target;
  }

  if (slug.includes('tiqets')) {
    const target = new URL('https://www.tiqets.com/en/search/');
    target.searchParams.set('q', query);
    return target;
  }

  if (slug.includes('kkday')) {
    const target = new URL('https://www.kkday.com/en/product/productlist');
    target.searchParams.set('keyword', query);
    for (const key of ['cid', 'ud1', 'ud2']) {
      const val = baseDestinationUrl.searchParams.get(key);
      if (val) target.searchParams.set(key, val);
    }
    return target;
  }

  if (slug.includes('booking')) {
    const target = new URL(
      'https://www.booking.com/attractions/searchresults/in.html'
    );
    target.searchParams.set('ss', query);
    for (const key of ['aid', 'label']) {
      const val = baseDestinationUrl.searchParams.get(key);
      if (val) target.searchParams.set(key, val);
    }
    return target;
  }

  if (slug.includes('makemytrip') || slug.includes('mmt')) {
    return new URL('https://www.makemytrip.com/activities/');
  }

  if (slug.includes('yatra')) {
    return new URL('https://www.yatra.com/activities');
  }

  if (slug.includes('agoda')) {
    const target = new URL('https://www.agoda.com/activities/search');
    target.searchParams.set('searchText', query);
    return target;
  }

  if (slug.includes('headout')) {
    const target = new URL('https://www.headout.com/search/');
    target.searchParams.set('q', query);
    return target;
  }

  if (slug.includes('getyourguide')) {
    const target = new URL('https://www.getyourguide.com/s/');
    target.searchParams.set('q', query);
    return target;
  }

  return baseDestinationUrl;
}

async function wrapWithAffiliateNetwork(
  targetUrl: URL,
  wasCuelinksWrapper: boolean,
  attractionSlug: string
): Promise<URL> {
  const host = targetUrl.hostname.toLowerCase();
  const subId = attractionSlug
    ? `tlt_${attractionSlug.slice(0, 40)}`
    : 'tlt_compare';

  if (
    isTravelpayoutsLinkApiConfigured() &&
    !host.endsWith('tp.st') &&
    !host.endsWith('travelpayouts.com') &&
    !host.includes('linksredirect.com') &&
    !host.includes('feedico.io')
  ) {
    try {
      const converted = await convertTravelpayoutsLinks([
        { url: targetUrl.toString(), subId },
      ]);
      if (converted[0]?.ok && converted[0].partnerUrl) {
        return new URL(converted[0].partnerUrl);
      }
    } catch {
      // Fall through to Cuelinks / direct URL if brand is not subscribed in Travelpayouts
    }
  }

  const apiKey = process.env.CUELINKS_API_KEY?.trim();
  if (!apiKey || host.includes('feedico.io')) return targetUrl;

  const isViatorDirect = host === 'viator.com' || host.endsWith('.viator.com');
  if (isViatorDirect && !wasCuelinksWrapper) {
    return targetUrl;
  }

  if (
    !wasCuelinksWrapper &&
    host.includes('klook.com') &&
    targetUrl.searchParams.has('aid')
  ) {
    return targetUrl;
  }

  try {
    const res = await fetch(
      'https://developers.cuelinks.com/pub_api/v3/links/convert',
      {
        method: 'POST',
        headers: {
          Authorization: `Token token=${apiKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          url: targetUrl.toString(),
          subid: subId,
        }),
        cache: 'no-store',
      }
    );

    if (res.ok) {
      const data = (await res.json()) as {
        affiliate_url?: string;
        short_url?: string;
        url?: string;
      };
      const converted = data.affiliate_url || data.short_url || data.url;
      if (converted) {
        return new URL(converted);
      }
    }
  } catch {
    // Fall back to direct OTA attraction URL if Cuelinks convert times out
  }

  return targetUrl;
}

function isHostAllowed(
  parsedUrl: URL,
  allowedDomains: Array<{ domain: string | null }>
): boolean {
  if (
    parsedUrl.protocol !== 'https:' ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    return false;
  }

  const host = parsedUrl.hostname.toLowerCase().replace(/\.$/, '');

  if (
    host === 'tp.st' ||
    host.endsWith('.tp.st') ||
    host === 'travelpayouts.com' ||
    host.endsWith('.travelpayouts.com')
  ) {
    return true;
  }

  return allowedDomains.some((row) => {
    const allowed = String(row.domain || '')
      .trim()
      .toLowerCase()
      .replace(/^\*\./, '')
      .replace(/\.$/, '');
    return (
      allowed.length > 0 && (host === allowed || host.endsWith(`.${allowed}`))
    );
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ offerId: string }> }
) {
  const { offerId } = await context.params;
  const reqUrl = new URL(request.url);
  const attractionSlug = (reqUrl.searchParams.get('attraction') || '').trim();
  const fallbackUrl = buildFallbackUrl(request);

  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch';

  if (isPrefetch) {
    return new NextResponse(null, { status: 204 });
  }

  if (!UUID_RE.test(offerId)) {
    return NextResponse.redirect(fallbackUrl, 302);
  }

  const config = resolveSupabaseConfig();
  if (!config) {
    return NextResponse.redirect(fallbackUrl, 302);
  }

  const { url, key } = config;
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
  };

  try {
    const attractionPromise =
      attractionSlug && /^[a-z0-9-]+$/i.test(attractionSlug)
        ? fetch(
            `${url}/rest/v1/attractions?slug=eq.${encodeURIComponent(attractionSlug)}&select=name,city&limit=1`,
            { headers, cache: 'no-store' }
          )
        : Promise.resolve(null);

    const [offerRes, domainsRes, attrRes] = await Promise.all([
      fetch(
        `${url}/rest/v1/offers?id=eq.${offerId}&is_active=eq.true&select=id,brand_id,destination_url&limit=1`,
        { headers, cache: 'no-store' }
      ),
      fetch(
        `${url}/rest/v1/allowed_domains?is_active=eq.true&select=domain`,
        { headers, cache: 'no-store' }
      ),
      attractionPromise,
    ]);

    if (!offerRes.ok || !domainsRes.ok) {
      return NextResponse.redirect(fallbackUrl, 302);
    }

    const offers = (await offerRes.json()) as Array<{
      id: string;
      brand_id?: string | null;
      destination_url: string | null;
    }>;
    const allowedDomains = (await domainsRes.json()) as Array<{
      domain: string | null;
    }>;

    const offer = offers[0];
    if (!offer?.destination_url) {
      return NextResponse.redirect(fallbackUrl, 302);
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(offer.destination_url);
    } catch {
      return NextResponse.redirect(fallbackUrl, 302);
    }

    if (!isHostAllowed(parsedUrl, allowedDomains)) {
      return NextResponse.redirect(fallbackUrl, 302);
    }

    let finalUrl = parsedUrl;

    if (attrRes && attrRes.ok) {
      const attrs = (await attrRes.json()) as Array<{
        name: string;
        city: string;
      }>;
      const attraction = attrs[0];

      if (attraction?.name) {
        let brandSlug = '';
        if (offer.brand_id) {
          const brandRes = await fetch(
            `${url}/rest/v1/brands?id=eq.${encodeURIComponent(offer.brand_id)}&select=slug&limit=1`,
            { headers, cache: 'no-store' }
          );
          if (brandRes.ok) {
            const brands = (await brandRes.json()) as Array<{ slug: string }>;
            brandSlug = brands[0]?.slug || '';
          }
        }

        if (!brandSlug) {
          brandSlug = parsedUrl.hostname.toLowerCase();
        }

        const wasCuelinksWrapper = parsedUrl.hostname
          .toLowerCase()
          .includes('linksredirect.com');
        const wasFeedicoWrapper = parsedUrl.hostname
          .toLowerCase()
          .includes('feedico.io');
        const isGenericRoot =
          parsedUrl.pathname === '/' ||
          parsedUrl.pathname === '' ||
          wasCuelinksWrapper ||
          wasFeedicoWrapper ||
          /\/en(-[a-z]{2})?\/?$/i.test(parsedUrl.pathname);

        const targetBaseUrl = isGenericRoot
          ? await buildOtaAttractionUrl(
              brandSlug,
              parsedUrl,
              attraction.name,
              attraction.city || ''
            )
          : parsedUrl;

        const wrapped = await wrapWithAffiliateNetwork(
          targetBaseUrl,
          wasCuelinksWrapper,
          attractionSlug
        );
        if (isHostAllowed(wrapped, allowedDomains)) {
          finalUrl = wrapped;
        }
      }
    }

    try {
      await fetch(`${url}/rest/v1/rpc/increment_offer_click_count`, {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ p_offer_id: offerId }),
      });
    } catch {
      // Do not block outbound partner redirect if click counter update fails
    }

    return NextResponse.redirect(finalUrl.toString(), 302);
  } catch {
    return NextResponse.redirect(fallbackUrl, 302);
  }
}