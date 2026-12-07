import { NextResponse } from 'next/server';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveSupabaseConfig(): { url: string; key: string } {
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
    throw new Error('Supabase URL or API key is missing in environment');
  }

  return { url, key };
}

export async function GET(
  request: Request,
  context: { params: Promise<{ offerId: string }> }
) {
  const { offerId } = await context.params;

  // Ignore Next.js link prefetch requests so counts reflect real user clicks
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch';

  if (isPrefetch) {
    return new NextResponse(null, { status: 204 });
  }

  if (!UUID_RE.test(offerId)) {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  const { url, key } = resolveSupabaseConfig();
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
  };

  const [offerRes, domainsRes] = await Promise.all([
    fetch(
      `${url}/rest/v1/offers?id=eq.${offerId}&is_active=eq.true&select=id,destination_url,click_count&limit=1`,
      { headers, cache: 'no-store' }
    ),
    fetch(
      `${url}/rest/v1/allowed_domains?is_active=eq.true&select=domain`,
      { headers, cache: 'no-store' }
    ),
  ]);

  if (!offerRes.ok || !domainsRes.ok) {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  const offers = (await offerRes.json()) as Array<{
    id: string;
    destination_url: string | null;
    click_count: number | null;
  }>;
  const allowedDomains = (await domainsRes.json()) as Array<{
    domain: string | null;
  }>;

  const offer = offers[0];
  if (!offer?.destination_url) {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(offer.destination_url);
  } catch {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  if (
    parsedUrl.protocol !== 'https:' ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  const host = parsedUrl.hostname.toLowerCase().replace(/\.$/, '');
  const isAllowed = allowedDomains.some((row) => {
    const allowed = String(row.domain || '')
      .trim()
      .toLowerCase()
      .replace(/^\*\./, '')
      .replace(/\.$/, '');
    return allowed.length > 0 && (host === allowed || host.endsWith(`.${allowed}`));
  });

  if (!isAllowed) {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  try {
    await fetch(`${url}/rest/v1/offers?id=eq.${offerId}`, {
      method: 'PATCH',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        click_count: Number(offer.click_count ?? 0) + 1,
        updated_at: new Date().toISOString(),
      }),
    });
  } catch {
    // Do not block outbound partner redirect if click counter update fails
  }

  return NextResponse.redirect(parsedUrl.toString(), 302);
}