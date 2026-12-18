import { NextResponse } from 'next/server';
import { isValidUuid } from '@/lib/security';
import { resolveBankingSupabaseConfig } from '@/lib/data/banking';

const BOT_UA_RE =
  /bot|crawler|spider|slurp|curl|wget|python-requests|axios|go-http-client|headlesschrome|phantomjs|facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|linkedinbot|slackbot|discordbot|pinterest|googlebot|bingbot|applebot|ahrefsbot|semrushbot|mj12bot|dotbot|bytespider|petalbot|claudebot|gptbot/i;

const NOINDEX_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cache-Control': 'no-store, private',
};

const BANK_CACHE_TTL_MS = 15 * 60 * 1000;

interface CachedBankRow {
  id: string;
  affiliate_url?: string | null;
  website_url?: string | null;
  click_count?: number | null;
}

const bankRowCache = new Map<
  string,
  { expiresAt: number; row: CachedBankRow | null }
>();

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

async function getBankRowCached(
  id: string,
  url: string,
  key: string
): Promise<CachedBankRow | null> {
  const now = Date.now();
  const cached = bankRowCache.get(id);
  if (cached && cached.expiresAt > now) {
    return cached.row;
  }

  const res = await fetch(
    `${url}/rest/v1/banking_institutions?id=eq.${encodeURIComponent(id)}&select=id,affiliate_url,website_url,click_count&limit=1`,
    {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    }
  );

  if (!res.ok) {
    return cached?.row ?? null;
  }

  const rows = (await res.json()) as CachedBankRow[];
  const row = rows[0] ?? null;
  bankRowCache.set(id, { expiresAt: now + BANK_CACHE_TTL_MS, row });
  return row;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const fallbackUrl = new URL('/en/banking', request.url);
  const { isPrefetch, isBot } = isPrefetchOrBot(request);

  if (isPrefetch) {
    return new NextResponse(null, { status: 204, headers: NOINDEX_HEADERS });
  }

  if (!isValidUuid(id)) {
    return redirectWithGuards(fallbackUrl, 302);
  }

  try {
    const { url, key } = resolveBankingSupabaseConfig();
    const row = await getBankRowCached(id, url, key);
    if (!row) {
      return redirectWithGuards(fallbackUrl, 302);
    }

    const destination =
      safeHttpsDestination(row.affiliate_url) ||
      safeHttpsDestination(row.website_url);

    if (!destination) {
      return redirectWithGuards(fallbackUrl, 302);
    }

    if (!isBot) {
      const nextCount = Number(row.click_count || 0) + 1;
      row.click_count = nextCount;

      try {
        await fetch(
          `${url}/rest/v1/banking_institutions?id=eq.${encodeURIComponent(id)}`,
          {
            method: 'PATCH',
            headers: {
              apikey: key,
              Authorization: `Bearer ${key}`,
              'Content-Type': 'application/json',
              Prefer: 'return=minimal',
            },
            body: JSON.stringify({
              click_count: nextCount,
              updated_at: new Date().toISOString(),
            }),
            signal: AbortSignal.timeout(2500),
          }
        );
      } catch {
        // Do not block outbound bank redirect if counter update fails
      }
    }

    return redirectWithGuards(destination, 302);
  } catch {
    return redirectWithGuards(fallbackUrl, 302);
  }
}