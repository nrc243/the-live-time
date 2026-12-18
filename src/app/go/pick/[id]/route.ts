import { NextResponse } from 'next/server';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BOT_UA_RE =
  /bot|crawler|spider|slurp|curl|wget|python-requests|axios|go-http-client|headlesschrome|phantomjs|facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|linkedinbot|slackbot|discordbot|pinterest|googlebot|bingbot|applebot|ahrefsbot|semrushbot|mj12bot|dotbot|bytespider|petalbot|claudebot|gptbot/i;

const NOINDEX_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cache-Control': 'no-store, private',
};

const PICK_CACHE_TTL_MS = 15 * 60 * 1000;

interface PickRouteContext {
  params: Promise<{ id: string }>;
}

interface PickRedirectRow {
  id: string;
  destination_url: string | null;
}

const pickRowCache = new Map<
  string,
  { expiresAt: number; destinationUrl: string | null }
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

function safeHttpsDestination(raw: unknown): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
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

async function getPickDestinationCached(
  id: string,
  url: string,
  headers: Record<string, string>
): Promise<string | null> {
  const now = Date.now();
  const cached = pickRowCache.get(id);
  if (cached && cached.expiresAt > now) {
    return cached.destinationUrl;
  }

  const res = await fetch(
    `${url}/rest/v1/affiliate_picks?id=eq.${encodeURIComponent(id)}&is_active=eq.true&select=id,destination_url&limit=1`,
    { headers, cache: 'no-store', signal: AbortSignal.timeout(3000) }
  );

  if (!res.ok) {
    return cached?.destinationUrl ?? null;
  }

  const rows = (await res.json()) as PickRedirectRow[];
  const destinationUrl = safeHttpsDestination(rows[0]?.destination_url);
  pickRowCache.set(id, { expiresAt: now + PICK_CACHE_TTL_MS, destinationUrl });
  return destinationUrl;
}

export async function GET(request: Request, context: PickRouteContext) {
  const { id } = await context.params;
  const fallbackUrl = new URL('/', request.url);
  const { isPrefetch, isBot } = isPrefetchOrBot(request);

  if (isPrefetch) {
    return new NextResponse(null, { status: 204, headers: NOINDEX_HEADERS });
  }

  if (!UUID_RE.test(id)) {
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
    const destination = await getPickDestinationCached(id, url, headers);
    if (!destination) {
      return redirectWithGuards(fallbackUrl, 302);
    }

    if (!isBot) {
      try {
        await fetch(
          `${url}/rest/v1/rpc/increment_affiliate_pick_click_count`,
          {
            method: 'POST',
            headers: {
              ...headers,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ p_pick_id: id }),
            signal: AbortSignal.timeout(2500),
          }
        );
      } catch {
        // Do not block outbound partner redirect if click counter update fails
      }
    }

    return redirectWithGuards(destination, 302);
  } catch {
    return redirectWithGuards(fallbackUrl, 302);
  }
}