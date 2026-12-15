import crypto from 'node:crypto';

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const TABLE_NAME = 'admin_login_attempts';
const RPC_NAME = 'consume_admin_login_attempt';

interface AttemptRow {
  ip_address: string;
  failed_count: number;
  window_started_at: string;
  blocked_until: string | null;
}

interface ConsumeRpcRow {
  allowed: boolean;
  blocked: boolean;
  failed_count: number;
  remaining_attempts: number;
  retry_after_seconds: number;
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim();
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ''), key };
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

function hashIpForStorage(ip: string): string {
  return crypto.createHash('sha256').update(ip).digest('hex');
}

async function fetchAttemptRow(ip: string): Promise<AttemptRow | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const keyId = hashIpForStorage(ip);
  const res = await fetch(
    cfg.url +
      '/rest/v1/' +
      TABLE_NAME +
      '?ip_address=eq.' +
      encodeURIComponent(keyId) +
      '&select=ip_address,failed_count,window_started_at,blocked_until',
    {
      headers: {
        apikey: cfg.key,
        Authorization: 'Bearer ' + cfg.key,
      },
      cache: 'no-store',
    }
  );

  if (!res.ok) return null;
  const rows = (await res.json()) as AttemptRow[];
  return rows[0] ?? null;
}

async function upsertAttemptRow(row: AttemptRow): Promise<void> {
  const cfg = getSupabaseConfig();
  if (!cfg) return;

  await fetch(cfg.url + '/rest/v1/' + TABLE_NAME + '?on_conflict=ip_address', {
    method: 'POST',
    headers: {
      apikey: cfg.key,
      Authorization: 'Bearer ' + cfg.key,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      ...row,
      updated_at: new Date().toISOString(),
    }),
    cache: 'no-store',
  });
}

export async function checkLoginRateLimit(ip: string): Promise<{
  allowed: boolean;
  retryAfterSeconds: number;
}> {
  const row = await fetchAttemptRow(ip);
  if (!row) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const now = Date.now();
  if (row.blocked_until) {
    const blockedMs = new Date(row.blocked_until).getTime();
    if (blockedMs > now) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((blockedMs - now) / 1000)),
      };
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export async function consumeLoginRateLimit(ip: string): Promise<{
  allowed: boolean;
  blocked: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
}> {
  const cfg = getSupabaseConfig();
  const keyId = hashIpForStorage(ip);

  if (cfg) {
    try {
      const res = await fetch(cfg.url + '/rest/v1/rpc/' + RPC_NAME, {
        method: 'POST',
        headers: {
          apikey: cfg.key,
          Authorization: 'Bearer ' + cfg.key,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          p_ip_hash: keyId,
          p_max_attempts: MAX_FAILED_ATTEMPTS,
          p_window_seconds: Math.floor(WINDOW_MS / 1000),
        }),
        cache: 'no-store',
      });

      if (res.ok) {
        const rows = (await res.json()) as ConsumeRpcRow[];
        const row = rows[0];
        if (row) {
          return {
            allowed: Boolean(row.allowed),
            blocked: Boolean(row.blocked),
            remainingAttempts: Math.max(0, Number(row.remaining_attempts ?? 0)),
            retryAfterSeconds: Math.max(0, Number(row.retry_after_seconds ?? 0)),
          };
        }
      }
    } catch {
      // Fallback to non-RPC upsert path if RPC is not yet deployed
    }
  }

  const fallback = await recordFailedLoginAttempt(ip);
  return { allowed: !fallback.blocked, ...fallback };
}

export async function recordFailedLoginAttempt(ip: string): Promise<{
  blocked: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
}> {
  const now = Date.now();
  const keyId = hashIpForStorage(ip);
  const existing = await fetchAttemptRow(ip);

  const windowExpired =
    !existing ||
    !Number.isFinite(new Date(existing.window_started_at).getTime()) ||
    now - new Date(existing.window_started_at).getTime() > WINDOW_MS;

  const nextCount = windowExpired ? 1 : (existing?.failed_count ?? 0) + 1;
  const windowStartedAt = windowExpired
    ? new Date(now).toISOString()
    : existing!.window_started_at;

  const shouldBlock = nextCount >= MAX_FAILED_ATTEMPTS;
  const blockedUntil = shouldBlock ? new Date(now + WINDOW_MS).toISOString() : null;

  await upsertAttemptRow({
    ip_address: keyId,
    failed_count: nextCount,
    window_started_at: windowStartedAt,
    blocked_until: blockedUntil,
  });

  return {
    blocked: shouldBlock,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - nextCount),
    retryAfterSeconds: shouldBlock ? Math.ceil(WINDOW_MS / 1000) : 0,
  };
}

export async function clearFailedLoginAttempts(ip: string): Promise<void> {
  const cfg = getSupabaseConfig();
  if (!cfg) return;

  const keyId = hashIpForStorage(ip);
  await fetch(cfg.url + '/rest/v1/' + TABLE_NAME + '?ip_address=eq.' + encodeURIComponent(keyId), {
    method: 'DELETE',
    headers: {
      apikey: cfg.key,
      Authorization: 'Bearer ' + cfg.key,
      Prefer: 'return=minimal',
    },
    cache: 'no-store',
  });
}
