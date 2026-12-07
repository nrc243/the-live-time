import { NextResponse } from 'next/server';
import { isValidUuid } from '@/lib/security';
import { resolveBankingSupabaseConfig } from '@/lib/data/banking';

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

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const fallbackUrl = new URL('/en/banking', request.url);

  if (!isValidUuid(id)) {
    return NextResponse.redirect(fallbackUrl, 302);
  }

  try {
    const { url, key } = resolveBankingSupabaseConfig();
    const res = await fetch(
      `${url}/rest/v1/banking_institutions?id=eq.${id}&select=id,affiliate_url,website_url,click_count&limit=1`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
        cache: 'no-store',
      }
    );

    if (!res.ok) {
      return NextResponse.redirect(fallbackUrl, 302);
    }

    const rows = (await res.json()) as Array<{
      id: string;
      affiliate_url?: string | null;
      website_url?: string | null;
      click_count?: number | null;
    }>;

    const row = rows[0];
    if (!row) {
      return NextResponse.redirect(fallbackUrl, 302);
    }

    const destination =
      safeHttpsDestination(row.affiliate_url) ||
      safeHttpsDestination(row.website_url);

    if (!destination) {
      return NextResponse.redirect(fallbackUrl, 302);
    }

    const nextCount = Number(row.click_count || 0) + 1;
    await fetch(`${url}/rest/v1/banking_institutions?id=eq.${id}`, {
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
    }).catch(() => {});

    return NextResponse.redirect(destination, 302);
  } catch {
    return NextResponse.redirect(fallbackUrl, 302);
  }
}