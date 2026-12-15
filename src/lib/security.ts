import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE, verifySessionToken } from '@/lib/admin-auth';
﻿import { createHash, timingSafeEqual } from 'node:crypto';
import sanitizeHtml from 'sanitize-html';

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
    return UUID_REGEX.test(value);
}

/**
 * Rule 5: Strip all HTML tags from third-party feed fields to block XSS.
 */
export function sanitizePlainText(input: string | null | undefined): string {
    if (!input) return '';
    return sanitizeHtml(input, {
        allowedTags: [],
        allowedAttributes: {},
    })
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Rule 3: Constant-time Bearer token check for /api/sync-deals.
 */
export function isValidCronSecret(authHeader: string | null): boolean {
    const secret = process.env.CRON_SECRET;
    if (!secret || !authHeader) return false;

    const expected = `Bearer ${secret}`;
    const providedBuf = Buffer.from(authHeader, 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');

    if (providedBuf.length !== expectedBuf.length) return false;
    return timingSafeEqual(providedBuf, expectedBuf);
}

let cachedAllowedDomains: { domains: string[]; expiresAt: number } | null = null;

function resolveSupabaseRestConfig(): { url: string; key: string } | null {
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

    if (!url || !key) return null;
    return { url, key };
}

async function getActiveAllowedDomains(): Promise<string[]> {
    const now = Date.now();
    if (cachedAllowedDomains && cachedAllowedDomains.expiresAt > now) {
        return cachedAllowedDomains.domains;
    }

    const cfg = resolveSupabaseRestConfig();
    if (!cfg) return [];

    try {
        const res = await fetch(
            `${cfg.url}/rest/v1/allowed_domains?is_active=eq.true&select=domain`,
            {
                headers: {
                    apikey: cfg.key,
                    Authorization: `Bearer ${cfg.key}`,
                },
                cache: 'no-store',
            }
        );

        if (!res.ok) return cachedAllowedDomains?.domains ?? [];

        const rows = (await res.json()) as Array<{ domain?: string | null }>;
        const domains = rows
            .map((r) =>
                String(r.domain || '')
                    .toLowerCase()
                    .trim()
                    .replace(/^\*\./, '')
                    .replace(/\.$/, '')
            )
            .filter(Boolean);

        cachedAllowedDomains = {
            domains,
            expiresAt: now + 60_000,
        };
        return domains;
    } catch {
        return cachedAllowedDomains?.domains ?? [];
    }
}

/**
 * Rule 1: Parse destination URL, require HTTPS, and verify hostname against
 * active entries in the `allowed_domains` Supabase table.
 */
export async function validateOutboundUrl(rawUrl: string): Promise<URL | null> {
    let parsed: URL;
    try {
        parsed = new URL(rawUrl.trim());
    } catch {
        return null;
    }

    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
        return null;
    }

    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
    const activeDomains = await getActiveAllowedDomains();

    const isAllowed = activeDomains.some(
        (cleanDomain) =>
            hostname === cleanDomain || hostname.endsWith(`.${cleanDomain}`)
    );

    return isAllowed ? parsed : null;
}

/**
 * Rule 4: Server-side Cloudflare Turnstile verification.
 */
export async function verifyTurnstileToken(
    token: string | null | undefined,
    remoteIp?: string | null
): Promise<boolean> {
    const secretKey = process.env.TURNSTILE_SECRET_KEY;
    if (!secretKey || !token) return false;

    try {
        const formData = new URLSearchParams();
        formData.append('secret', secretKey);
        formData.append('response', token);
        if (remoteIp) formData.append('remoteip', remoteIp);

        const res = await fetch(
            'https://challenges.cloudflare.com/turnstile/v0/siteverify',
            {
                method: 'POST',
                body: formData,
            }
        );

        const data = (await res.json()) as { success?: boolean };
        return Boolean(data.success);
    } catch {
        return false;
    }
}

/**
 * Privacy-safe salted hash for outbound click-fraud auditing.
 */
export function hashIpAddress(ip: string | null): string | null {
    if (!ip) return null;
    const salt = process.env.BETTER_AUTH_SECRET || 'tlt-default-salt';
    return createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}

export async function hasAdminSessionOrCron(request: Request): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (verifySessionToken(token)) return true;
  } catch {
    // ignore outside request cookie scope
  }
  return isValidCronSecret(request.headers.get('authorization'));
}
