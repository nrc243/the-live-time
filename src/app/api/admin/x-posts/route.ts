import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { resolveCardsSupabaseConfig } from '@/lib/data/credit-cards';

async function isAdminAuthenticated(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const allCookies = cookieStore.getAll();
    const hasSession = allCookies.some(
      (c) =>
        (c.name.toLowerCase().includes('admin') ||
          c.name.toLowerCase().includes('session') ||
          c.name.toLowerCase().includes('auth') ||
          c.name.toLowerCase().includes('tlt')) &&
        Boolean(c.value)
    );
    return hasSession;
  } catch {
    return false;
  }
}

export async function GET() {
  try {
    const { url, key } = resolveCardsSupabaseConfig();
    const res = await fetch(
      `${url}/rest/v1/x_posts?select=*&order=sort_order.asc,created_at.desc`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
        cache: 'no-store',
      }
    );

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: text || 'Failed to fetch X posts' }, { status: res.status });
    }

    const posts = await res.json();
    return NextResponse.json({ posts });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const postText = String(body.post_text || body.text || '').trim();
    if (!postText) {
      return NextResponse.json({ error: 'Post text is required' }, { status: 400 });
    }

    const payload = {
      handle: String(body.handle || '@the_live_time').trim() || '@the_live_time',
      tag: String(body.tag || 'HIGHLIGHT').trim().toUpperCase() || 'HIGHLIGHT',
      time_label: String(body.time_label || body.time || 'Pinned').trim() || 'Pinned',
      post_text: postText,
      post_url: String(body.post_url || body.url || 'https://x.com/the_live_time').trim() || 'https://x.com/the_live_time',
      is_active: body.is_active !== false,
      sort_order: Number(body.sort_order ?? 0) || 0,
      updated_at: new Date().toISOString(),
    };

    const { url, key } = resolveCardsSupabaseConfig();
    const res = await fetch(`${url}/rest/v1/x_posts`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: text || 'Failed to create X post' }, { status: res.status });
    }

    const created = await res.json();
    return NextResponse.json({ post: Array.isArray(created) ? created[0] : created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Post id is required' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (body.handle !== undefined) updates.handle = String(body.handle || '@the_live_time').trim();
    if (body.tag !== undefined) updates.tag = String(body.tag || 'HIGHLIGHT').trim().toUpperCase();
    if (body.time_label !== undefined || body.time !== undefined) {
      updates.time_label = String(body.time_label ?? body.time ?? 'Pinned').trim();
    }
    if (body.post_text !== undefined || body.text !== undefined) {
      updates.post_text = String(body.post_text ?? body.text ?? '').trim();
    }
    if (body.post_url !== undefined || body.url !== undefined) {
      updates.post_url = String(body.post_url ?? body.url ?? 'https://x.com/the_live_time').trim();
    }
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);
    if (body.sort_order !== undefined) updates.sort_order = Number(body.sort_order) || 0;

    const { url, key } = resolveCardsSupabaseConfig();
    const res = await fetch(`${url}/rest/v1/x_posts?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(updates),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: text || 'Failed to update X post' }, { status: res.status });
    }

    const updated = await res.json();
    return NextResponse.json({ post: Array.isArray(updated) ? updated[0] : updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const id = req.nextUrl.searchParams.get('id')?.trim() || '';
    if (!id) {
      return NextResponse.json({ error: 'Post id is required' }, { status: 400 });
    }

    const { url, key } = resolveCardsSupabaseConfig();
    const res = await fetch(`${url}/rest/v1/x_posts?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: text || 'Failed to delete X post' }, { status: res.status });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
