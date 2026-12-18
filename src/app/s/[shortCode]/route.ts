import { NextRequest, NextResponse } from 'next/server';
import { resolveShortCode } from '@/lib/short-urls';

const SHORT_CODE_REGEX = /^[A-Za-z0-9_-]{1,64}$/;

const SOCIAL_BOT_UA_REGEX =
  /facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|linkedinbot|slackbot|discordbot|pinterest|googlebot|bingbot|applebot/i;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isPrefetchRequest(request: NextRequest): boolean {
  const purpose = (request.headers.get('purpose') || '').toLowerCase();
  const secPurpose = (request.headers.get('sec-purpose') || '').toLowerCase();
  return (
    purpose.includes('prefetch') ||
    secPurpose.includes('prefetch') ||
    request.headers.get('x-middleware-prefetch') === '1' ||
    request.headers.get('next-router-prefetch') === '1'
  );
}

async function handleRequest(
  request: NextRequest,
  context: { params: Promise<{ shortCode: string }> },
  isHead: boolean
) {
  const { shortCode } = await context.params;
  const cleanCode = (shortCode || '').trim();

  if (!SHORT_CODE_REGEX.test(cleanCode)) {
    return NextResponse.redirect(new URL('/en', request.url), {
      status: 307,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      },
    });
  }

  const info = await resolveShortCode(cleanCode, 'en');

  if (!info) {
    return NextResponse.redirect(new URL('/en', request.url), {
      status: 307,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'public, max-age=300, s-maxage=600',
      },
    });
  }

  const targetUrl = new URL(info.canonicalPath, request.url).toString();
  const ua = request.headers.get('user-agent') || '';

  if (SOCIAL_BOT_UA_REGEX.test(ua)) {
    const title = escapeHtml(info.title);
    const description = escapeHtml(info.description.slice(0, 220));
    const shortHref = escapeHtml(`https://${info.shortUrl}`);
    const canonicalHref = escapeHtml(targetUrl);
    const ogImageTag = info.imageUrl
      ? `<meta property="og:image" content="${escapeHtml(info.imageUrl)}" />\n  <meta name="twitter:image" content="${escapeHtml(info.imageUrl)}" />`
      : '';

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <link rel="canonical" href="${canonicalHref}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="The Live Time" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:url" content="${shortHref}" />
  ${ogImageTag}
  <meta name="twitter:card" content="${info.imageUrl ? 'summary_large_image' : 'summary'}" />
  <meta name="twitter:site" content="@the_live_time" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta http-equiv="refresh" content="0;url=${canonicalHref}" />
</head>
<body>
  <p>Redirecting to <a href="${canonicalHref}">${title}</a>...</p>
</body>
</html>`;

    return new NextResponse(isHead ? null : html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  }

  const headers: Record<string, string> = {
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Cache-Control': isPrefetchRequest(request)
      ? 'private, no-store'
      : 'public, s-maxage=3600, stale-while-revalidate=86400',
  };

  return NextResponse.redirect(targetUrl, {
    status: 307,
    headers,
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ shortCode: string }> }
) {
  return handleRequest(request, context, false);
}

export async function HEAD(
  request: NextRequest,
  context: { params: Promise<{ shortCode: string }> }
) {
  return handleRequest(request, context, true);
}