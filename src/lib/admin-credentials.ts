import crypto from 'node:crypto';

export interface AdminAccountRecord {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  updatedAt: string;
}

interface ResetTokenPayload {
  sub: string;
  email: string;
  hashDigest: string;
  exp: number;
}

function getSupabaseRestConfig(): { url: string; key: string } | null {
  const rawUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!rawUrl || !key) return null;
  const url = rawUrl.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  return { url, key };
}

function getAuthSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.CRON_SECRET ||
    crypto.createHash('sha256').update('the-live-time-admin-credential-secret').digest('hex')
  );
}

export function hashAdminPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password.trim(), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordAgainstHash(password: string, storedHash: string): boolean {
  const cleanPass = password.trim();
  const cleanHash = storedHash.trim();
  if (!cleanPass || !cleanHash) return false;

  if (cleanHash.includes(':')) {
    const [salt, keyHex] = cleanHash.split(':');
    if (!salt || !keyHex) return false;
    const derived = crypto.scryptSync(cleanPass, salt, 64);
    const expected = Buffer.from(keyHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }

  const shaHex = crypto.createHash('sha256').update(cleanPass).digest('hex');
  const a = Buffer.from(shaHex.toLowerCase(), 'utf8');
  const b = Buffer.from(cleanHash.toLowerCase(), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function buildEnvSeedAccount(): AdminAccountRecord {
  const username = (process.env.ADMIN_USERNAME || 'admin').trim();
  const email = (process.env.ADMIN_EMAIL || 'admin@thelivetime.com').trim();
  const envHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
  const envPlain = (process.env.ADMIN_PASSWORD || '').trim();

  let passwordHash = envHash;
  if (!passwordHash) {
    const seedPass = envPlain || process.env.CRON_SECRET || 'ChangeMe@12345';
    passwordHash = hashAdminPassword(seedPass);
  }

  return {
    id: 'primary',
    username,
    email,
    passwordHash,
    updatedAt: new Date().toISOString(),
  };
}

export async function getAdminAccount(): Promise<AdminAccountRecord> {
  const cfg = getSupabaseRestConfig();
  const fallback = buildEnvSeedAccount();

  if (!cfg) {
    return fallback;
  }

  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/admin_accounts?id=eq.primary&select=id,username,email,password_hash,updated_at`,
      {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      }
    );

    if (res.ok) {
      const rows = (await res.json()) as Array<{
        id: string;
        username?: string;
        email?: string;
        password_hash?: string;
        updated_at?: string;
      }>;
      if (Array.isArray(rows) && rows.length > 0 && rows[0].password_hash) {
        return {
          id: 'primary',
          username: (rows[0].username || fallback.username).trim(),
          email: (rows[0].email || fallback.email).trim(),
          passwordHash: rows[0].password_hash.trim(),
          updatedAt: rows[0].updated_at || new Date().toISOString(),
        };
      }
    }
  } catch {
    // Fall back if table does not exist yet or network request fails
  }

  return fallback;
}

export async function saveAdminAccount(next: {
  username: string;
  email: string;
  passwordHash: string;
}): Promise<{ ok: boolean; persistedInDb: boolean; account: AdminAccountRecord; error?: string }> {
  const account: AdminAccountRecord = {
    id: 'primary',
    username: next.username.trim(),
    email: next.email.trim().toLowerCase(),
    passwordHash: next.passwordHash.trim(),
    updatedAt: new Date().toISOString(),
  };

  const cfg = getSupabaseRestConfig();
  if (!cfg) {
    return {
      ok: false,
      persistedInDb: false,
      account,
      error:
        'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not configured. Set ADMIN_USERNAME / ADMIN_PASSWORD_HASH in environment variables or configure Supabase.',
    };
  }

  try {
    const res = await fetch(`${cfg.url}/rest/v1/admin_accounts?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify([
        {
          id: account.id,
          username: account.username,
          email: account.email,
          password_hash: account.passwordHash,
          updated_at: account.updatedAt,
        },
      ]),
      cache: 'no-store',
    });

    if (!res.ok) {
      const text = await res.text();
      return {
        ok: false,
        persistedInDb: false,
        account,
        error: `Could not save to admin_accounts (${res.status}): ${text.slice(0, 200)}`,
      };
    }

    return { ok: true, persistedInDb: true, account };
  } catch (err) {
    return {
      ok: false,
      persistedInDb: false,
      account,
      error: err instanceof Error ? err.message : 'Failed to save admin account.',
    };
  }
}

export function createPasswordResetToken(account: AdminAccountRecord): string {
  const payload: ResetTokenPayload = {
    sub: account.username,
    email: account.email,
    hashDigest: crypto.createHash('sha256').update(account.passwordHash).digest('hex').slice(0, 16),
    exp: Date.now() + 15 * 60 * 1000, // 15 minutes
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyPasswordResetToken(
  token: string,
  account: AdminAccountRecord
): ResetTokenPayload | null {
  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as ResetTokenPayload;
    if (!parsed?.sub || !parsed?.email || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;

    const currentDigest = crypto.createHash('sha256').update(account.passwordHash).digest('hex').slice(0, 16);
    if (parsed.hashDigest !== currentDigest) return null;
    return parsed;
  } catch {
    return null;
  }
}
