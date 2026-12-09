import { NextRequest, NextResponse } from 'next/server';
import { resolveShortCode } from '@/lib/short-urls';

const BOT_UA_REGEX =
  /facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|linkedinbot|slackbot|discordbot|pinterest|googlebot|bingbot|applebot/i;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ shortCode: string }> }
) {
  const { shortCode } = await context.params;
  const info = await resolveShortCode(shortCode, 'en');

  if (!info) {
    return NextResponse.redirect(new URL('/en', request.url), { status: 307 });
  }

  const targetUrl = new URL(info.canonicalPath, request.url).toString();
  const ua = request.headers.get('user-agent') || '';

  if (BOT_UA_REGEX.test(ua)) {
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

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  }

  return NextResponse.redirect(targetUrl, { status: 307 });
}