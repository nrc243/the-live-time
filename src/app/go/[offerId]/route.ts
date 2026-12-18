import { NextResponse } from 'next/server';
import {
  convertTravelpayoutsLinks,
  isTravelpayoutsLinkApiConfigured,
} from '@/lib/sync/travelpayouts';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BOT_UA_RE =
  /bot|crawler|spider|slurp|curl|wget|python-requests|axios|go-http-client|headlesschrome|phantomjs|facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|linkedinbot|slackbot|discordbot|pinterest|googlebot|bingbot|applebot|ahrefsbot|semrushbot|mj12bot|dotbot|bytespider|petalbot|claudebot|gptbot/i;

const NOINDEX_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cache-Control': 'no-store, private',
};

const ALLOWED_DOMAINS_TTL_MS = 15 * 60 * 1000;
const BRAND_SLUG_TTL_MS = 15 * 60 * 1000;
const ATTRACTION_TTL_MS = 15 * 60 * 1000;

let allowedDomainsCache: { expiresAt: number; domains: string[] } | null = null;
const brandSlugCache = new Map<string, { expiresAt: number; slug: string }>();
const attractionCache = new Map<
  string,
  { expiresAt: number; value: { name: string; city: string } | null }
>();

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

function isPrefetchOrBot(request: Request): {
  isPrefetch: boolean;
  isBot: boolean;
} {
  const purpose = (request.headers.get('purpose') || '').toLowerCase();
  const secPurpose = (request.headers.get('sec-purpose') || '').toLowerCase();
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('x-middleware-prefetch') === '1' ||
    request.headers.get('next-router-prefetch') === 'true' ||
    purpose.includes('prefetch') ||
    secPurpose.includes('prefetch');

  const ua = request.headers.get('user-agent') || '';
  const isBot = !ua || BOT_UA_RE.test(ua);

  return { isPrefetch, isBot };
}

function redirectWithGuards(url: URL | string, status = 302): NextResponse {
  const res = NextResponse.redirect(url, status);
  for (const [k, v] of Object.entries(NOINDEX_HEADERS)) {
    res.headers.set(k, v);
  }
  return res;
}

async function getAllowedDomainsCached(
  url: string,
  headers: Record<string, string>
): Promise<string[]> {
  const now = Date.now();
  if (allowedDomainsCache && allowedDomainsCache.expiresAt > now) {
    return allowedDomainsCache.domains;
  }

  const res = await fetch(
    `${url}/rest/v1/allowed_domains?is_active=eq.true&select=domain`,
    { headers, cache: 'no-store', signal: AbortSignal.timeout(3000) }
  );
  if (!res.ok) {
    return allowedDomainsCache?.domains ?? [];
  }

  const rows = (await res.json()) as Array<{ domain: string | null }>;
  const domains = rows
    .map((r) =>
      String(r.domain || '')
        .trim()
        .toLowerCase()
        .replace(/^\*\./, '')
        .replace(/\.$/, '')
    )
    .filter(Boolean);

  allowedDomainsCache = { expiresAt: now + ALLOWED_DOMAINS_TTL_MS, domains };
  return domains;
}

async function getBrandSlugCached(
  url: string,
  headers: Record<string, string>,
  brandId: string
): Promise<string> {
  const now = Date.now();
  const cached = brandSlugCache.get(brandId);
  if (cached && cached.expiresAt > now) {
    return cached.slug;
  }

  const res = await fetch(
    `${url}/rest/v1/brands?id=eq.${encodeURIComponent(brandId)}&select=slug&limit=1`,
    { headers, cache: 'no-store', signal: AbortSignal.timeout(3000) }
  );
  if (!res.ok) return cached?.slug ?? '';

  const rows = (await res.json()) as Array<{ slug: string }>;
  const slug = rows[0]?.slug || '';
  brandSlugCache.set(brandId, { expiresAt: now + BRAND_SLUG_TTL_MS, slug });
  return slug;
}

async function getAttractionCached(
  url: string,
  headers: Record<string, string>,
  slug: string
): Promise<{ name: string; city: string } | null> {
  const now = Date.now();
  const cached = attractionCache.get(slug);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const res = await fetch(
    `${url}/rest/v1/attractions?slug=eq.${encodeURIComponent(slug)}&select=name,city&limit=1`,
    { headers, cache: 'no-store', signal: AbortSignal.timeout(3000) }
  );
  if (!res.ok) return cached?.value ?? null;

  const rows = (await res.json()) as Array<{ name: string; city: string }>;
  const value = rows[0] ? { name: rows[0].name, city: rows[0].city } : null;
  attractionCache.set(slug, { expiresAt: now + ATTRACTION_TTL_MS, value });
  return value;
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
      signal: AbortSignal.timeout(3000),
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
      // Fall through to Cuelinks / direct URL
    }
  }

  const apiKey = process.env.CUELINKS_API_KEY?.trim();
  if (!apiKey || host.includes('feedico.io')) return targetUrl;

  const isViatorDirect = host === 'viator.com' || host.endsWith('.viator.com');
  if (isViatorDirect && !wasCuelinksWrapper) return targetUrl;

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
        body: JSON.stringify({ url: targetUrl.toString(), subid: subId }),
        signal: AbortSignal.timeout(3000),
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
      if (converted) return new URL(converted);
    }
  } catch {
    // Fall back to direct OTA URL
  }

  return targetUrl;
}

function isHostAllowed(parsedUrl: URL, allowedDomains: string[]): boolean {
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

  return allowedDomains.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`)
  );
}

export async function GET(
  request: Request,
  context: { params: Promise<{ offerId: string }> }
) {
  const { offerId } = await context.params;
  const reqUrl = new URL(request.url);
  const attractionSlug = (reqUrl.searchParams.get('attraction') || '').trim();
  const fallbackUrl = buildFallbackUrl(request);
  const { isPrefetch, isBot } = isPrefetchOrBot(request);

  if (isPrefetch) {
    return new NextResponse(null, { status: 204, headers: NOINDEX_HEADERS });
  }

  if (!UUID_RE.test(offerId)) {
    return redirectWithGuards(fallbackUrl, 302);
  }

  const config = resolveSupabaseConfig();
  if (!config) {
    return redirectWithGuards(fallbackUrl, 302);
  }

  const { url, key } = config;
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
  };

  try {
    const [offerRes, allowedDomains] = await Promise.all([
      fetch(
        `${url}/rest/v1/offers?id=eq.${offerId}&is_active=eq.true&select=id,brand_id,destination_url&limit=1`,
        { headers, cache: 'no-store', signal: AbortSignal.timeout(3000) }
      ),
      getAllowedDomainsCached(url, headers),
    ]);

    if (!offerRes.ok) {
      return redirectWithGuards(fallbackUrl, 302);
    }

    const offers = (await offerRes.json()) as Array<{
      id: string;
      brand_id?: string | null;
      destination_url: string | null;
    }>;

    const offer = offers[0];
    if (!offer?.destination_url) {
      return redirectWithGuards(fallbackUrl, 302);
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(offer.destination_url);
    } catch {
      return redirectWithGuards(fallbackUrl, 302);
    }

    if (!isHostAllowed(parsedUrl, allowedDomains)) {
      return redirectWithGuards(fallbackUrl, 302);
    }

    let finalUrl = parsedUrl;

    if (!isBot && attractionSlug && /^[a-z0-9-]+$/i.test(attractionSlug)) {
      const attraction = await getAttractionCached(url, headers, attractionSlug);
      if (attraction?.name) {
        const brandSlug = offer.brand_id
          ? (await getBrandSlugCached(url, headers, offer.brand_id)) ||
          parsedUrl.hostname.toLowerCase()
          : parsedUrl.hostname.toLowerCase();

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

    if (!isBot) {
      try {
        await fetch(`${url}/rest/v1/rpc/increment_offer_click_count`, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_offer_id: offerId }),
          signal: AbortSignal.timeout(2500),
        });
      } catch {
        // Do not block outbound partner redirect if click counter update fails
      }
    }

    return redirectWithGuards(finalUrl.toString(), 302);
  } catch {
    return redirectWithGuards(fallbackUrl, 302);
  }
}