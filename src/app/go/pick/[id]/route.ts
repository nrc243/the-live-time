import { NextResponse } from 'next/server';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PickRouteContext {
  params: Promise<{ id: string }>;
}

interface PickRedirectRow {
  id: string;
  destination_url: string | null;
}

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

export async function GET(request: Request, context: PickRouteContext) {
  const { id } = await context.params;

  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch';

  if (isPrefetch) {
    return new NextResponse(null, { status: 204 });
  }

  if (!UUID_RE.test(id)) {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  const { url, key } = resolveSupabaseConfig();
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
  };

  const res = await fetch(
    `${url}/rest/v1/affiliate_picks?id=eq.${id}&is_active=eq.true&select=id,destination_url&limit=1`,
    { headers, cache: 'no-store' }
  );

  if (!res.ok) {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  const rows = (await res.json()) as PickRedirectRow[];
  const pick = rows[0];
  if (!pick?.destination_url) {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(pick.destination_url);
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

  try {
    await fetch(`${url}/rest/v1/rpc/increment_affiliate_pick_click_count`, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_pick_id: id }),
    });
  } catch {
    // Do not block outbound partner redirect if click counter update fails
  }

  return NextResponse.redirect(parsedUrl.toString(), 302);
}